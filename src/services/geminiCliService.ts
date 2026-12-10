/**
 * @file src/services/geminiCliService.ts
 * @author Shannon Joy Fletcher
 * @description Client-side streaming transport for the server-side Gemini CLI endpoint
 * and the real-time cross-chain on-chain investigation API.
 */

import {
  CliRecommendation,
  GroundingSource,
  OnChainInvestigationResult,
  WalletTelemetrySnapshot,
} from '../types';

export interface CliFixActionEvent {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface CliStreamCallbacks {
  onToken: (text: string) => void;
  onToolStatus: (status: { tool: string; status: string; message: string }) => void;
  onInvestigation: (result: OnChainInvestigationResult) => void;
  onRecommendation: (rec: CliRecommendation) => void;
  onFixAction: (action: CliFixActionEvent) => void;
  onGrounding: (sources: GroundingSource[]) => void;
  onError: (message: string) => void;
  onDone: () => void;
}

/**
 * Streams a Gemini CLI command over SSE and dispatches real-time tokens,
 * recommendations, tool statuses, investigation payloads, and executable fixes.
 */
export async function streamGeminiCliCommand(
  params: {
    command: string;
    history: Array<{ role: 'user' | 'model'; text: string }>;
    walletState: WalletTelemetrySnapshot;
    autoExecute: boolean;
  },
  callbacks: CliStreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch('/api/gemini/cli', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal,
  });

  if (!response.ok) {
    let errText = `Server returned HTTP ${response.status}`;
    try {
      const json = await response.json();
      if (json?.error) errText = json.error;
    } catch {
      // ignore non-json body
    }
    callbacks.onError(errText);
    callbacks.onDone();
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError('Streaming response body unavailable.');
    callbacks.onDone();
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  const dispatchEventBlock = (block: string) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');

    try {
      const parsed = JSON.parse(rawData);
      switch (eventName) {
        case 'token':
          if (typeof parsed.text === 'string') callbacks.onToken(parsed.text);
          break;
        case 'tool_status':
          callbacks.onToolStatus(parsed);
          break;
        case 'investigation':
          callbacks.onInvestigation(parsed as OnChainInvestigationResult);
          break;
        case 'recommendation':
          callbacks.onRecommendation({
            ...(parsed as CliRecommendation),
            status: 'pending',
          });
          break;
        case 'fix_action':
          callbacks.onFixAction(parsed as CliFixActionEvent);
          break;
        case 'grounding':
          if (Array.isArray(parsed.sources)) {
            callbacks.onGrounding(parsed.sources);
          }
          break;
        case 'error':
          callbacks.onError(parsed.error || 'Gemini CLI execution failed.');
          break;
        case 'done':
          callbacks.onDone();
          break;
      }
    } catch {
      // Ignore partial/malformed SSE chunk
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIndex = buffer.indexOf('\n\n');
    while (sepIndex !== -1) {
      const block = buffer.slice(0, sepIndex).trim();
      buffer = buffer.slice(sepIndex + 2);
      if (block) {
        dispatchEventBlock(block);
      }
      sepIndex = buffer.indexOf('\n\n');
    }
  }

  if (buffer.trim()) {
    dispatchEventBlock(buffer.trim());
  }
}

/**
 * Calls the dedicated on-chain investigator endpoint for structured forensic reports.
 */
export async function investigateAddressEntity(query: string): Promise<{
  onChain: OnChainInvestigationResult;
  analysis: string;
  sources: GroundingSource[];
}> {
  const res = await fetch('/api/investigate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Investigation failed (HTTP ${res.status})`);
  }
  return data;
}
