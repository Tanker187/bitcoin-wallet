/**
 * @file server.ts
 * @author Shannon Joy Fletcher
 * @description Express server entry point powering the Bitcoin Wallet web application,
 * resilient server-side Gemini CLI streaming engine (with exponential backoff and model/tool fallback),
 * real-time recommendation/fix dispatch, and live cross-chain investigation APIs
 * (Base JSON-RPC, Blockscout, EAS GraphQL, ENS/cb.id, and Mempool.space).
 */

import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionCall,
  type FunctionDeclaration,
  type GenerateContentConfig,
  type GenerateContentResponse,
  type Part,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

/**
 * Creates a configured GoogleGenAI instance using the server-side environment key.
 */
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const s = (err as { status?: unknown }).status;
    if (typeof s === 'number') return s;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  if (msg.includes('404') || msg.includes('NOT_FOUND')) return 404;
  return undefined;
}

/**
 * Formats upstream Gemini API errors into clear, user-actionable messages.
 */
function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const code = getErrorStatus(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (code === 403) {
    return {
      status: 403,
      message: 'Gemini API permission denied. Please verify your API key in Settings > Secrets.',
    };
  }
  if (code === 400) {
    return {
      status: 400,
      message: 'Invalid Gemini API key or request payload. Please check your key in Settings > Secrets.',
    };
  }
  if (code === 429) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Upgrading to a billing-enabled API key in Settings > Secrets increases quota.',
    };
  }
  if (code === 404) {
    return {
      status: 404,
      message: `Requested Gemini model was not found.`,
    };
  }
  if (code === 503) {
    return {
      status: 503,
      message: 'Gemini models are temporarily experiencing high demand. Please retry shortly.',
    };
  }
  return { status: 500, message: raw || 'Unexpected server error while querying Gemini.' };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Strips Google Search grounding from a tool array while preserving FunctionDeclarations.
 */
function withoutGoogleSearch(config: GenerateContentConfig): GenerateContentConfig {
  const nextTools = (config.tools || []).filter(
    (t) => !('googleSearch' in (t as Record<string, unknown>))
  );
  const nextToolConfig =
    nextTools.length > 0 && config.toolConfig
      ? { ...config.toolConfig, includeServerSideToolInvocations: undefined }
      : undefined;
  return {
    ...config,
    tools: nextTools.length > 0 ? nextTools : undefined,
    toolConfig: nextToolConfig,
  };
}

/**
 * Runs generateContent with exponential backoff and automatic fallback when search grounding
 * hits a free-tier 429 quota or primary model experiences transient 503 demand spikes.
 */
async function generateContentResilient(
  ai: GoogleGenAI,
  contents: string | Content[],
  config: GenerateContentConfig
): Promise<{ response: GenerateContentResponse; modelUsed: string; searchUsed: boolean }> {
  const attempts: Array<{ model: string; cfg: GenerateContentConfig; delayMs: number; searchUsed: boolean }> = [
    { model: PRIMARY_MODEL, cfg: config, delayMs: 0, searchUsed: true },
    { model: PRIMARY_MODEL, cfg: withoutGoogleSearch(config), delayMs: 400, searchUsed: false },
    { model: FALLBACK_MODEL, cfg: withoutGoogleSearch(config), delayMs: 500, searchUsed: false },
  ];

  let lastErr: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: attempt.cfg,
      });
      return { response, modelUsed: attempt.model, searchUsed: attempt.searchUsed };
    } catch (err) {
      lastErr = err;
      const status = getErrorStatus(err);
      if (status === 403 || status === 400) {
        throw err;
      }
      // If 429 came from googleSearch, immediately fall through to non-search attempt;
      // If 503 came from PRIMARY_MODEL, skip redundant non-search primary if search wasn't the issue
      if (status === 503 && i === 0) {
        // Skip attempt[1] (same overloaded PRIMARY_MODEL) and retry once after brief backoff or fallback
        await sleep(600);
        try {
          const retryPrimary = await ai.models.generateContent({
            model: PRIMARY_MODEL,
            contents,
            config: withoutGoogleSearch(config),
          });
          return { response: retryPrimary, modelUsed: PRIMARY_MODEL, searchUsed: false };
        } catch (retryErr) {
          lastErr = retryErr;
          continue;
        }
      }
    }
  }
  throw lastErr;
}

/**
 * Opens a resilient generateContentStream, falling back from googleSearch 429 or transient 503 overload.
 */
async function generateContentStreamResilient(
  ai: GoogleGenAI,
  contents: Content[],
  config: GenerateContentConfig,
  onStatus?: (msg: string) => void
): Promise<{ stream: AsyncIterable<GenerateContentResponse>; modelUsed: string }> {
  try {
    const stream = await ai.models.generateContentStream({
      model: PRIMARY_MODEL,
      contents,
      config,
    });
    return { stream, modelUsed: PRIMARY_MODEL };
  } catch (err) {
    const status = getErrorStatus(err);
    if (status === 403 || status === 400) throw err;

    if (status === 429) {
      onStatus?.('Search grounding quota reached on current key; streaming with live on-chain tools...');
      try {
        const stream = await ai.models.generateContentStream({
          model: PRIMARY_MODEL,
          contents,
          config: withoutGoogleSearch(config),
        });
        return { stream, modelUsed: PRIMARY_MODEL };
      } catch (err2) {
        const s2 = getErrorStatus(err2);
        if (s2 === 403 || s2 === 400) throw err2;
      }
    }

    if (status === 503) {
      onStatus?.(`${PRIMARY_MODEL} experiencing high demand; switching to ${FALLBACK_MODEL} for real-time execution...`);
      await sleep(300);
    }

    const fallbackStream = await ai.models.generateContentStream({
      model: FALLBACK_MODEL,
      contents,
      config: withoutGoogleSearch(config),
    });
    return { stream: fallbackStream, modelUsed: FALLBACK_MODEL };
  }
}

interface EvmChainSummary {
  chain: string;
  explorerUrl: string;
  reachable: boolean;
  balanceWei?: string;
  balanceEth?: string;
  txCount?: number;
  isContract?: boolean;
  eip7702Delegate?: string | null;
  ensName?: string | null;
  error?: string;
}

interface EasAttestationSummary {
  chain: string;
  id: string;
  schemaId: string;
  attester: string;
  recipient: string;
  timeCreated: number;
  revoked: boolean;
  decodedSummary?: string;
  explorerUrl: string;
}

interface OnChainInvestigationResult {
  query: string;
  detectedEvmAddress: string | null;
  detectedCbId: string | null;
  detectedBtcAddress: string | null;
  isBitcoinCompatible: boolean;
  compatibilityNote: string;
  ensResolution: {
    address?: string | null;
    name?: string | null;
    displayName?: string | null;
    avatar?: string | null;
    source?: string;
  } | null;
  evmChains: EvmChainSummary[];
  easAttestations: EasAttestationSummary[];
  btcMempool: {
    reachable: boolean;
    fundedTxCount?: number;
    spentTxCount?: number;
    balanceSatoshis?: number;
    error?: string;
  } | null;
  checkedAt: string;
}

/**
 * Fetches JSON with an explicit timeout and returns null on non-OK or network errors.
 */
async function fetchJsonSafe<T>(url: string, init?: RequestInit, timeoutMs = 4500): Promise<T | null> {
  try {
    const res = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Queries Base Mainnet JSON-RPC directly for live balance, transaction nonce, and EIP-7702 smart account code.
 */
async function queryBaseJsonRpc(address: string): Promise<EvmChainSummary> {
  const explorerUrl = `https://basescan.org/address/${address}`;
  const rpcRes = await fetchJsonSafe<Array<{ id: number; result?: string; error?: unknown }>>(
    'https://mainnet.base.org',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([
        { jsonrpc: '2.0', id: 1, method: 'eth_getBalance', params: [address, 'latest'] },
        { jsonrpc: '2.0', id: 2, method: 'eth_getTransactionCount', params: [address, 'latest'] },
        { jsonrpc: '2.0', id: 3, method: 'eth_getCode', params: [address, 'latest'] },
      ]),
    }
  );

  if (!Array.isArray(rpcRes) || rpcRes.length < 3) {
    return { chain: 'Base', explorerUrl, reachable: false, error: 'Base RPC timeout' };
  }

  const balHex = rpcRes.find((r) => r.id === 1)?.result || '0x0';
  const nonceHex = rpcRes.find((r) => r.id === 2)?.result || '0x0';
  const codeHex = rpcRes.find((r) => r.id === 3)?.result || '0x';

  const wei = BigInt(balHex);
  const ethNum = Number(wei) / 1e18;
  const txCount = Number(BigInt(nonceHex));
  const isEip7702 = codeHex.toLowerCase().startsWith('0xef0100') && codeHex.length >= 48;
  const eip7702Delegate = isEip7702 ? `0x${codeHex.slice(8, 48)}` : null;
  const isContract = codeHex !== '0x' && codeHex.length > 2 && !isEip7702;

  return {
    chain: 'Base',
    explorerUrl,
    reachable: true,
    balanceWei: wei.toString(),
    balanceEth: ethNum.toFixed(6),
    txCount,
    isContract,
    eip7702Delegate,
  };
}

/**
 * Executes parallel live on-chain queries across Base JSON-RPC, Ethereum/Optimism Blockscout,
 * EAS GraphQL indexers, ENS/cb.id resolvers, and Mempool.space for Bitcoin addresses.
 */
async function investigateOnChainTarget(query: string): Promise<OnChainInvestigationResult> {
  const trimmed = query.trim();
  const evmMatch = trimmed.match(/0x[a-fA-F0-9]{40}/);
  const cbIdMatch = trimmed.match(/[a-zA-Z0-9._-]+\.(?:cb\.id|eth|base\.eth)/i);
  const btcMatch = trimmed.match(/\b((?:bc1|tb1)[a-z0-9]{8,87}|[13mn2][a-km-zA-HJ-NP-Z1-9]{25,34})\b/i);

  let evmAddress = evmMatch ? evmMatch[0] : null;
  const cbId = cbIdMatch ? cbIdMatch[0] : null;
  const btcAddress = btcMatch ? btcMatch[1] : null;

  // Resolve ENS / cb.id identity via public ENS resolver endpoints (also yields exact EIP-55 checksum!)
  let ensResolution: OnChainInvestigationResult['ensResolution'] = null;
  const resolveTarget = cbId || evmAddress;
  if (resolveTarget) {
    const ensIdeas = await fetchJsonSafe<{
      address?: string;
      name?: string;
      displayName?: string;
      avatar?: string;
    }>(`https://api.ensideas.com/ens/resolve/${encodeURIComponent(resolveTarget)}`);
    if (ensIdeas && (ensIdeas.address || ensIdeas.name)) {
      ensResolution = {
        address: ensIdeas.address ?? evmAddress,
        name: ensIdeas.name ?? cbId,
        displayName: ensIdeas.displayName ?? ensIdeas.name ?? cbId,
        avatar: ensIdeas.avatar ?? null,
        source: 'ensideas',
      };
      if (ensIdeas.address && /^0x[a-fA-F0-9]{40}$/.test(ensIdeas.address)) {
        evmAddress = ensIdeas.address;
      }
    } else if (cbId) {
      ensResolution = {
        address: evmAddress,
        name: cbId,
        displayName: cbId,
        source: 'coinbase-cb-id-pattern',
      };
    }
  }

  const evmChains: EvmChainSummary[] = [];
  const easAttestations: EasAttestationSummary[] = [];

  if (evmAddress) {
    const blockscoutTargets = [
      {
        chain: 'Ethereum',
        apiBase: 'https://eth.blockscout.com/api/v2',
        explorer: `https://etherscan.io/address/${evmAddress}`,
      },
      {
        chain: 'Optimism',
        apiBase: 'https://optimism.blockscout.com/api/v2',
        explorer: `https://optimistic.etherscan.io/address/${evmAddress}`,
      },
    ];

    const [baseSummary, ...otherSummaries] = await Promise.all([
      queryBaseJsonRpc(evmAddress),
      ...blockscoutTargets.map(async (target) => {
        const [addrData, countersData] = await Promise.all([
          fetchJsonSafe<{
            hash?: string;
            coin_balance?: string;
            is_contract?: boolean;
            ens_domain_name?: string | null;
          }>(`${target.apiBase}/addresses/${evmAddress}`),
          fetchJsonSafe<{ transactions_count?: string }>(`${target.apiBase}/addresses/${evmAddress}/counters`),
        ]);

        if (!addrData) {
          return {
            chain: target.chain,
            explorerUrl: target.explorer,
            reachable: false,
            error: 'Explorer timeout or rate-limited',
          } satisfies EvmChainSummary;
        }

        const wei = BigInt(addrData.coin_balance || '0');
        const ethNum = Number(wei) / 1e18;
        return {
          chain: target.chain,
          explorerUrl: target.explorer,
          reachable: true,
          balanceWei: wei.toString(),
          balanceEth: ethNum.toFixed(6),
          txCount: countersData?.transactions_count ? Number(countersData.transactions_count) : undefined,
          isContract: Boolean(addrData.is_contract),
          ensName: addrData.ens_domain_name ?? null,
        } satisfies EvmChainSummary;
      }),
    ]);

    evmChains.push(baseSummary, ...otherSummaries);

    // Query EAS GraphQL across Base, Optimism, and Ethereum using both EIP-55 and lowercase variants
    const easEndpoints = [
      { chain: 'Base', graphql: 'https://base.easscan.org/graphql', scanBase: 'https://base.easscan.org' },
      { chain: 'Optimism', graphql: 'https://optimism.easscan.org/graphql', scanBase: 'https://optimism.easscan.org' },
      { chain: 'Ethereum', graphql: 'https://easscan.org/graphql', scanBase: 'https://easscan.org' },
    ];

    const addressVariants = Array.from(
      new Set(
        [evmAddress, evmAddress.toLowerCase(), ensResolution?.address].filter(
          (v): v is string => Boolean(v)
        )
      )
    );

    const easQuery = `
      query AddressAttestations($addrs: [String!]!) {
        attestations(
          where: {
            OR: [
              { attester: { in: $addrs } },
              { recipient: { in: $addrs } }
            ]
          }
          take: 6
          orderBy: [{ timeCreated: desc }]
        ) {
          id
          schemaId
          attester
          recipient
          timeCreated
          revoked
          decodedDataJson
        }
      }
    `;

    const easResults = await Promise.all(
      easEndpoints.map(async (ep) => {
        const res = await fetchJsonSafe<{
          data?: {
            attestations?: Array<{
              id: string;
              schemaId: string;
              attester: string;
              recipient: string;
              timeCreated: number;
              revoked: boolean;
              decodedDataJson?: string;
            }>;
          };
        }>(ep.graphql, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: easQuery,
            variables: { addrs: addressVariants },
          }),
        });

        const rows = res?.data?.attestations ?? [];
        return rows.map((row) => ({
          chain: ep.chain,
          id: row.id,
          schemaId: row.schemaId,
          attester: row.attester,
          recipient: row.recipient,
          timeCreated: row.timeCreated,
          revoked: row.revoked,
          decodedSummary: row.decodedDataJson ? row.decodedDataJson.slice(0, 260) : undefined,
          explorerUrl: `${ep.scanBase}/attestation/view/${row.id}`,
        }));
      })
    );

    for (const group of easResults) {
      easAttestations.push(...group);
    }
  }

  let btcMempool: OnChainInvestigationResult['btcMempool'] = null;
  if (btcAddress) {
    const btcData = await fetchJsonSafe<{
      chain_stats?: { funded_txo_count: number; funded_txo_sum: number; spent_txo_count: number; spent_txo_sum: number };
    }>(`https://mempool.space/api/address/${encodeURIComponent(btcAddress)}`);

    if (btcData?.chain_stats) {
      const balanceSatoshis = btcData.chain_stats.funded_txo_sum - btcData.chain_stats.spent_txo_sum;
      btcMempool = {
        reachable: true,
        fundedTxCount: btcData.chain_stats.funded_txo_count,
        spentTxCount: btcData.chain_stats.spent_txo_count,
        balanceSatoshis,
      };
    } else {
      btcMempool = { reachable: false, error: 'Mempool lookup unavailable' };
    }
  }

  const isBitcoinCompatible = Boolean(btcAddress && !evmAddress && !cbId);
  const compatibilityNote =
    evmAddress || cbId
      ? 'Incompatible with Bitcoin Mainnet: 0x EVM addresses and .cb.id Coinbase Web3 usernames operate on Ethereum/Base/Optimism EVM chains, NOT Bitcoin UTXO addresses (bc1q/1/3). Never send BTC directly to this address.'
      : btcAddress
      ? 'Valid Bitcoin address format detected.'
      : 'Unrecognized address or identifier format.';

  return {
    query: trimmed,
    detectedEvmAddress: evmAddress,
    detectedCbId: cbId,
    detectedBtcAddress: btcAddress,
    isBitcoinCompatible,
    compatibilityNote,
    ensResolution,
    evmChains,
    easAttestations,
    btcMempool,
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Declares all real-time tools Gemini CLI can invoke during a session.
 */
const cliToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'investigate_onchain_entity',
    description:
      'Perform a live on-chain investigation for an EVM address (0x...), Coinbase Web3 identity (.cb.id), ENS name (.eth), or Bitcoin address across Base RPC, Blockscout, EAS Attestations, ENS resolvers, and Mempool.space.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          description: 'The address, .cb.id / .eth name, or query string to investigate.',
        },
      },
      required: ['target'],
    },
  },
  {
    name: 'propose_recommendation',
    description:
      'Emit a structured, actionable wallet recommendation with a one-click real-time fix card in the CLI.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short recommendation title.' },
        severity: {
          type: Type.STRING,
          description: 'One of: critical, warning, optimization, info.',
        },
        rationale: {
          type: Type.STRING,
          description: 'Concise technical explanation grounded in current wallet state.',
        },
        fixAction: {
          type: Type.STRING,
          description:
            'Action identifier to execute when fixed: set_wallet_pin | set_fee_policy | generate_new_address | refresh_exchange_rates | lock_wallet | switch_btc_unit | navigate_tab.',
        },
        fixLabel: {
          type: Type.STRING,
          description: 'Button label for executing the fix, e.g. "Switch to Economic Fees (12 sat/vB)".',
        },
        fixParamsJson: {
          type: Type.STRING,
          description: 'JSON string of parameters for the fixAction, e.g. {"category":"economic"} or {"pin":"4829"} or {"tab":"tools"}.',
        },
      },
      required: ['title', 'severity', 'rationale', 'fixAction', 'fixLabel', 'fixParamsJson'],
    },
  },
  {
    name: 'set_fee_policy',
    description: 'Immediately update the active Bitcoin transaction fee policy in real time.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: 'Fee tier: economic, standard, or priority.',
        },
      },
      required: ['category'],
    },
  },
  {
    name: 'generate_new_address',
    description:
      'Immediately rotate the active receiving Bitcoin address to a fresh Native SegWit (bc1q...) address for privacy hygiene.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: 'Why the address is being rotated.' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'refresh_exchange_rates',
    description: 'Fetch live BTC fiat exchange rates immediately and update the wallet state.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: 'Reason for rate sync.' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'set_wallet_pin',
    description: 'Enable spending key PIN encryption immediately with a 4-8 digit PIN.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        pin: { type: Type.STRING, description: '4 to 8 digit PIN code to set.' },
      },
      required: ['pin'],
    },
  },
  {
    name: 'lock_wallet',
    description: 'Lock the wallet immediately if a PIN is configured.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: 'Reason for locking.' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'switch_btc_unit',
    description: 'Change the Bitcoin display denomination in real time.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        unit: { type: Type.STRING, description: 'One of: BTC, mBTC, µBTC.' },
      },
      required: ['unit'],
    },
  },
  {
    name: 'set_fiat_currency',
    description: 'Change the active fiat display currency in real time.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        code: { type: Type.STRING, description: '3-letter currency code such as USD, EUR, GBP, JPY.' },
      },
      required: ['code'],
    },
  },
  {
    name: 'add_address_book_contact',
    description: 'Add a validated Bitcoin contact to the wallet address book in real time.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        label: { type: Type.STRING, description: 'Display name for the contact.' },
        address: { type: Type.STRING, description: 'Valid Bitcoin address (bc1q/1/3).' },
        notes: { type: Type.STRING, description: 'Optional note.' },
      },
      required: ['label', 'address'],
    },
  },
  {
    name: 'navigate_tab',
    description: 'Switch the active wallet view tab immediately.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tab: {
          type: Type.STRING,
          description: 'One of: overview, send, receive, transactions, rates, addressbook, network, tools, cli.',
        },
      },
      required: ['tab'],
    },
  },
];

function sendSseEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function createServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: PRIMARY_MODEL, fallbackModel: FALLBACK_MODEL });
  });

  /**
   * Direct investigation endpoint combining live on-chain queries with resilient Gemini analysis.
   */
  app.post('/api/investigate', async (req: Request, res: Response) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query) {
      res.status(400).json({ error: 'Query is required.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const onChain = await investigateOnChainTarget(query);

      const prompt = [
        `Investigate the following blockchain identifier/query thoroughly: "${query}".`,
        `Here is live on-chain telemetry retrieved right now from Base JSON-RPC, Blockscout, EAS GraphQL, and ENS:`,
        JSON.stringify(onChain, null, 2),
        '',
        'Provide a crisp, structured forensic summary covering:',
        '1. Identity & Address Mapping (e.g., Coinbase .cb.id ENS subname <-> 0x EVM address relationship).',
        '2. Chain & Protocol Compatibility (explicitly note how this relates to a Bitcoin Mainnet wallet and cross-chain send risks).',
        '3. Live On-Chain Balances, Tx Counts, EIP-7702 Smart Account delegation if present, and EAS Attestations found.',
        '4. Actionable Security & Wallet Recommendations.',
      ].join('\n');

      const { response, modelUsed } = await generateContentResilient(ai, prompt, {
        tools: [{ googleSearch: {} }],
      });

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = groundingChunks
        .map((chunk) => chunk.web)
        .filter((web): web is { uri?: string; title?: string } => Boolean(web?.uri))
        .map((web) => ({ uri: web.uri as string, title: web.title || web.uri || 'Source' }));

      res.json({
        onChain,
        analysis: response.text ?? '',
        sources,
        modelUsed,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  /**
   * Real-time Gemini CLI SSE streaming endpoint.
   * Supports slash commands, natural-language diagnostics, live wallet fix tools, and on-chain investigation.
   */
  app.post('/api/gemini/cli', async (req: Request, res: Response) => {
    const command = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    const walletState = req.body?.walletState ?? {};
    const autoExecute = Boolean(req.body?.autoExecute);

    if (!command) {
      res.status(400).json({ error: 'Command cannot be empty.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const ai = getGeminiClient();

      const systemInstruction = [
        'You are Gemini CLI embedded inside a Bitcoin Wallet web application.',
        'You provide concise, high-signal terminal diagnostics, security/fee/privacy recommendations, and real-time fixes that execute directly in the user wallet.',
        `Auto-execute mode is currently: ${autoExecute ? 'ENABLED (call mutating fix tools directly when user asks to fix/apply/optimize)' : 'MANUAL (use propose_recommendation for state changes unless user explicitly commanded an immediate action like /fix, set, switch, refresh, lock, or rotate)'}.`,
        'Rules:',
        '- Ground every recommendation in the provided live walletState JSON.',
        '- If walletState.hasPin is false, flag missing spending key encryption as a critical/warning recommendation with a fix action (`set_wallet_pin` or `navigate_tab` to `tools`).',
        '- If walletState.addressCount === 1, recommend SegWit address rotation (`generate_new_address`) for privacy hygiene.',
        '- If the user mentions an EVM 0x address, .cb.id, .eth, or Bitcoin address (such as 0xd624943e0dd7fcd204026f5e8e4d29773998c1aa or Behonestim.cb.id), ALWAYS call `investigate_onchain_entity` to inspect real on-chain data, and clearly warn that 0x/.cb.id targets are EVM/Base/Optimism identities incompatible with Bitcoin Mainnet UTXO sends.',
        '- For `/audit` or diagnostics, emit 2-4 targeted `propose_recommendation` tool calls alongside a concise terminal summary.',
        '- For `/fix` or "fix everything" / "apply fixes", execute safe immediate fixes (e.g., `refresh_exchange_rates`, `generate_new_address`, `set_fee_policy`) directly via tool calls so they execute in real time, and emit `propose_recommendation` for PIN setup if `hasPin` is false.',
        '- Keep terminal prose crisp, formatted with clean Markdown headings, bullet points, and backticks.',
        '',
        `LIVE_WALLET_STATE: ${JSON.stringify(walletState)}`,
      ].join('\n');

      const contents: Content[] = [];
      for (const turn of history.slice(-8)) {
        if (turn && (turn.role === 'user' || turn.role === 'model') && typeof turn.text === 'string' && turn.text.trim()) {
          contents.push({
            role: turn.role,
            parts: [{ text: turn.text }],
          });
        }
      }
      contents.push({
        role: 'user',
        parts: [{ text: command }],
      });

      const baseConfig: GenerateContentConfig = {
        systemInstruction,
        tools: [{ googleSearch: {} }, { functionDeclarations: cliToolDeclarations }],
        toolConfig: { includeServerSideToolInvocations: true },
      };

      const { stream: stream1, modelUsed } = await generateContentStreamResilient(
        ai,
        contents,
        baseConfig,
        (statusMsg) => {
          sendSseEvent(res, 'tool_status', {
            tool: 'gemini-router',
            status: 'info',
            message: statusMsg,
          });
        }
      );

      const modelParts: Part[] = [];
      const collectedFunctionCalls: FunctionCall[] = [];
      const collectedGrounding: Array<{ uri: string; title: string }> = [];

      const consumeStream = async (stream: AsyncIterable<GenerateContentResponse>) => {
        for await (const chunk of stream) {
          if (chunk.text) {
            sendSseEvent(res, 'token', { text: chunk.text });
          }

          const candidateParts = chunk.candidates?.[0]?.content?.parts;
          if (candidateParts) {
            modelParts.push(...candidateParts);
          }

          if (chunk.functionCalls && chunk.functionCalls.length > 0) {
            collectedFunctionCalls.push(...chunk.functionCalls);
          }

          const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (chunks) {
            for (const gc of chunks) {
              if (gc.web?.uri) {
                collectedGrounding.push({
                  uri: gc.web.uri,
                  title: gc.web.title || gc.web.uri,
                });
              }
            }
          }
        }
      };

      try {
        await consumeStream(stream1);
      } catch (streamErr) {
        const s = getErrorStatus(streamErr);
        if (s === 429 || s === 503) {
          sendSseEvent(res, 'tool_status', {
            tool: 'gemini-router',
            status: 'info',
            message:
              s === 429
                ? 'Search grounding quota reached; continuing with live on-chain tools...'
                : `${modelUsed} busy; switching to ${FALLBACK_MODEL}...`,
          });
          modelParts.length = 0;
          collectedFunctionCalls.length = 0;
          const retryRes = await generateContentStreamResilient(
            ai,
            contents,
            withoutGoogleSearch(baseConfig)
          );
          await consumeStream(retryRes.stream);
        } else {
          throw streamErr;
        }
      }

      const serverCalls = collectedFunctionCalls.filter((fc) => fc.name === 'investigate_onchain_entity');
      const clientCalls = collectedFunctionCalls.filter((fc) => fc.name !== 'investigate_onchain_entity');

      for (const fc of clientCalls) {
        if (fc.name === 'propose_recommendation') {
          sendSseEvent(res, 'recommendation', {
            id: fc.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            ...(fc.args || {}),
          });
        } else {
          sendSseEvent(res, 'fix_action', {
            id: fc.id || `fix-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: fc.name,
            args: fc.args || {},
          });
        }
      }

      if (serverCalls.length > 0) {
        const functionResponseParts: Part[] = [];

        for (const call of serverCalls) {
          const target = String((call.args as Record<string, unknown> | undefined)?.target || command);
          sendSseEvent(res, 'tool_status', {
            tool: 'investigate_onchain_entity',
            status: 'running',
            message: `Querying Base RPC, Blockscout (ETH/Optimism), EAS GraphQL, ENS/cb.id & Mempool for "${target}"...`,
          });

          const result = await investigateOnChainTarget(target);
          sendSseEvent(res, 'investigation', result);

          functionResponseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name,
              response: { result },
            },
          });
        }

        const turn2Contents: Content[] = [
          ...contents,
          { role: 'model', parts: modelParts },
          { role: 'user', parts: functionResponseParts },
        ];

        const { stream: stream2 } = await generateContentStreamResilient(
          ai,
          turn2Contents,
          withoutGoogleSearch(baseConfig)
        );

        for await (const chunk of stream2) {
          if (chunk.text) {
            sendSseEvent(res, 'token', { text: chunk.text });
          }

          if (chunk.functionCalls && chunk.functionCalls.length > 0) {
            for (const fc of chunk.functionCalls) {
              if (fc.name === 'propose_recommendation') {
                sendSseEvent(res, 'recommendation', {
                  id: fc.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  ...(fc.args || {}),
                });
              } else if (fc.name !== 'investigate_onchain_entity') {
                sendSseEvent(res, 'fix_action', {
                  id: fc.id || `fix-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  name: fc.name,
                  args: fc.args || {},
                });
              }
            }
          }
        }
      }

      if (collectedGrounding.length > 0) {
        const deduped = Array.from(
          new Map(collectedGrounding.map((item) => [item.uri, item])).values()
        );
        sendSseEvent(res, 'grounding', { sources: deduped });
      }

      sendSseEvent(res, 'done', { ok: true });
      res.end();
    } catch (err) {
      const formatted = formatGeminiError(err);
      sendSseEvent(res, 'error', { status: formatted.status, error: formatted.message });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bitcoin Wallet + Gemini CLI server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
