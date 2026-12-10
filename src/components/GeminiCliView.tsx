/**
 * @file src/components/GeminiCliView.tsx
 * @author Shannon Joy Fletcher
 * @description Interactive real-time Gemini CLI terminal embedded inside the Bitcoin Wallet.
 * Streams diagnostics, live on-chain investigations (EVM, .cb.id, EAS, Bitcoin),
 * actionable recommendations, and real-time fixes executed directly against WalletContext.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Terminal,
  Play,
  Zap,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Search,
  ExternalLink,
  Trash2,
  ArrowRight,
  Lock,
  Loader2,
  Cpu,
  Globe,
  Wrench,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import {
  ActiveTab,
  BtcUnit,
  CliFixExecution,
  CliRecommendation,
  GroundingSource,
  OnChainInvestigationResult,
  WalletTelemetrySnapshot,
} from '../types';
import {
  CliFixActionEvent,
  streamGeminiCliCommand,
} from '../services/geminiCliService';
import { formatBtcAmount, isValidBitcoinAddress } from '../utils/bitcoinUtils';

interface GeminiCliViewProps {
  setActiveTab: (tab: ActiveTab) => void;
  initialCommand?: string | null;
  onConsumeInitialCommand?: () => void;
}

interface CliTranscriptEntry {
  id: string;
  role: 'user' | 'assistant' | 'system';
  command?: string;
  text: string;
  timestamp: number;
  toolStatuses: string[];
  investigations: OnChainInvestigationResult[];
  recommendations: CliRecommendation[];
  executions: CliFixExecution[];
  groundingSources: GroundingSource[];
  error?: string;
  streaming?: boolean;
}

const QUICK_COMMANDS = [
  {
    label: '/audit',
    title: 'Run Live Wallet Audit',
    cmd: '/audit Run a full real-time security, fee, and privacy diagnostic on my current wallet state with actionable fixes.',
  },
  {
    label: '/fix',
    title: 'Auto-Fix Optimizations',
    cmd: '/fix Apply safe real-time optimizations to my wallet right now (sync rates, rotate receiving address if needed, optimize fee tier).',
  },
  {
    label: 'Investigate 0xd624... / Behonestim.cb.id',
    title: 'Investigate EVM & Coinbase ID',
    cmd: '/investigate 0xd624943e0dd7fcd204026f5e8e4d29773998c1aa Behonestim.cb.id',
  },
  {
    label: '/optimize-fees',
    title: 'Optimize Fee Policy',
    cmd: '/optimize-fees Analyze my current fee setting and switch to the most cost-effective policy.',
  },
  {
    label: '/rotate-address',
    title: 'Rotate SegWit Address',
    cmd: '/rotate-address Generate a fresh Native SegWit receiving address right now for address hygiene.',
  },
];

export const GeminiCliView: React.FC<GeminiCliViewProps> = ({
  setActiveTab,
  initialCommand,
  onConsumeInitialCommand,
}) => {
  const {
    walletAddress,
    allAddresses,
    unit,
    fiatCurrency,
    activeRate,
    transactions,
    addressBook,
    peers,
    blocks,
    isLocked,
    hasPin,
    feeRates,
    selectedFeeCategory,
    totalBalanceSatoshis,
    unconfirmedBalanceSatoshis,
    availableBalanceSatoshis,
    setUnit,
    setFiatCurrency,
    setSelectedFeeCategory,
    generateNewAddress,
    addContact,
    setWalletPin,
    lockWallet,
    refreshRates,
  } = useWallet();

  const [input, setInput] = useState('');
  const [autoExecute, setAutoExecute] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [pinDrafts, setPinDrafts] = useState<Record<string, string>>({});
  const [entries, setEntries] = useState<CliTranscriptEntry[]>(() => [
    {
      id: 'welcome-1',
      role: 'system',
      text:
        'Gemini CLI ready (`gemini-4-hydrogen`). Type any diagnostic command, `/audit`, `/fix`, or `/investigate <address|cb.id>`. Real-time fixes execute directly against your live wallet state.',
      timestamp: Date.now(),
      toolStatuses: [],
      investigations: [],
      recommendations: [],
      executions: [],
      groundingSources: [],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const buildWalletSnapshot = useCallback((): WalletTelemetrySnapshot => {
    return {
      totalBalanceSatoshis,
      availableBalanceSatoshis,
      unconfirmedBalanceSatoshis,
      unit,
      fiatCurrency,
      activeFiatRate: activeRate.rate,
      hasPin,
      isLocked,
      activeAddress: walletAddress,
      addressCount: allAddresses.length,
      selectedFeeCategory,
      feeRates,
      transactionCount: transactions.length,
      unconfirmedTxCount: transactions.filter((t) => t.confirmations === 0).length,
      addressBookCount: addressBook.length,
      peerCount: peers.length,
      latestBlockHeight: blocks[0]?.height ?? 884912,
    };
  }, [
    totalBalanceSatoshis,
    availableBalanceSatoshis,
    unconfirmedBalanceSatoshis,
    unit,
    fiatCurrency,
    activeRate.rate,
    hasPin,
    isLocked,
    walletAddress,
    allAddresses.length,
    selectedFeeCategory,
    feeRates,
    transactions,
    addressBook.length,
    peers.length,
    blocks,
  ]);

  /**
   * Executes a real-time fix/action directly against WalletContext and returns an execution log.
   */
  const executeFixNow = useCallback(
    async (
      actionName: string,
      args: Record<string, unknown>,
      overridePin?: string
    ): Promise<CliFixExecution> => {
      const id = `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const timestamp = Date.now();

      try {
        switch (actionName) {
          case 'set_fee_policy': {
            const cat = String(args.category || '').toLowerCase();
            if (cat === 'economic' || cat === 'standard' || cat === 'priority') {
              setSelectedFeeCategory(cat);
              return {
                id,
                name: actionName,
                args,
                status: 'applied',
                message: `Fee policy updated to ${cat} (${feeRates[cat]} sat/vB).`,
                timestamp,
              };
            }
            return {
              id,
              name: actionName,
              args,
              status: 'failed',
              message: `Unsupported fee tier "${cat}".`,
              timestamp,
            };
          }

          case 'generate_new_address': {
            const newAddr = generateNewAddress();
            return {
              id,
              name: actionName,
              args,
              status: 'applied',
              message: `Rotated receiving address to fresh Native SegWit ${newAddr}.`,
              timestamp,
            };
          }

          case 'refresh_exchange_rates': {
            await refreshRates();
            return {
              id,
              name: actionName,
              args,
              status: 'applied',
              message: `Synced live BTC/${fiatCurrency} market rates.`,
              timestamp,
            };
          }

          case 'set_wallet_pin': {
            const pinValue = (overridePin ?? String(args.pin || '')).trim();
            if (!/^\d{4,8}$/.test(pinValue)) {
              return {
                id,
                name: actionName,
                args,
                status: 'failed',
                message: 'PIN must be 4-8 numeric digits. Enter a PIN on the recommendation card and click Apply.',
                timestamp,
              };
            }
            setWalletPin(pinValue);
            return {
              id,
              name: actionName,
              args: { pinLength: pinValue.length },
              status: 'applied',
              message: `Spending key PIN encryption enabled (${pinValue.length}-digit PIN).`,
              timestamp,
            };
          }

          case 'lock_wallet': {
            if (!hasPin) {
              return {
                id,
                name: actionName,
                args,
                status: 'failed',
                message: 'Cannot lock wallet: no security PIN is currently configured.',
                timestamp,
              };
            }
            lockWallet();
            return {
              id,
              name: actionName,
              args,
              status: 'applied',
              message: 'Wallet spending keys locked immediately.',
              timestamp,
            };
          }

          case 'switch_btc_unit': {
            const u = String(args.unit || '') as BtcUnit;
            if (u === 'BTC' || u === 'mBTC' || u === 'µBTC') {
              setUnit(u);
              return {
                id,
                name: actionName,
                args,
                status: 'applied',
                message: `Display unit switched to ${u}.`,
                timestamp,
              };
            }
            return {
              id,
              name: actionName,
              args,
              status: 'failed',
              message: `Invalid BTC unit "${u}".`,
              timestamp,
            };
          }

          case 'set_fiat_currency': {
            const code = String(args.code || '').toUpperCase();
            setFiatCurrency(code);
            return {
              id,
              name: actionName,
              args,
              status: 'applied',
              message: `Active fiat currency switched to ${code}.`,
              timestamp,
            };
          }

          case 'add_address_book_contact': {
            const label = String(args.label || '').trim();
            const addr = String(args.address || '').trim();
            const notes = args.notes ? String(args.notes) : undefined;
            if (!label || !isValidBitcoinAddress(addr)) {
              return {
                id,
                name: actionName,
                args,
                status: 'failed',
                message: 'Contact requires a valid Bitcoin address (bc1q/1/3).',
                timestamp,
              };
            }
            addContact({ label, address: addr, notes });
            return {
              id,
              name: actionName,
              args,
              status: 'applied',
              message: `Added "${label}" (${addr.slice(0, 12)}...) to Address Book.`,
              timestamp,
            };
          }

          case 'navigate_tab': {
            const tab = String(args.tab || '') as ActiveTab;
            const validTabs: ActiveTab[] = [
              'overview',
              'send',
              'receive',
              'transactions',
              'rates',
              'addressbook',
              'network',
              'tools',
              'cli',
            ];
            if (validTabs.includes(tab)) {
              setActiveTab(tab);
              return {
                id,
                name: actionName,
                args,
                status: 'applied',
                message: `Navigated to ${tab} view.`,
                timestamp,
              };
            }
            return {
              id,
              name: actionName,
              args,
              status: 'failed',
              message: `Unknown tab "${tab}".`,
              timestamp,
            };
          }

          default:
            return {
              id,
              name: actionName,
              args,
              status: 'failed',
              message: `Unsupported action "${actionName}".`,
              timestamp,
            };
        }
      } catch (err) {
        return {
          id,
          name: actionName,
          args,
          status: 'failed',
          message: err instanceof Error ? err.message : 'Execution error.',
          timestamp,
        };
      }
    },
    [
      feeRates,
      fiatCurrency,
      hasPin,
      setSelectedFeeCategory,
      generateNewAddress,
      refreshRates,
      setWalletPin,
      lockWallet,
      setUnit,
      setFiatCurrency,
      addContact,
      setActiveTab,
    ]
  );

  const runCommand = useCallback(
    async (rawCommand: string) => {
      const cmd = rawCommand.trim();
      if (!cmd || isRunning) return;

      if (cmd === '/clear') {
        setEntries([]);
        setInput('');
        return;
      }

      const userEntryId = `user-${Date.now()}`;
      const assistantEntryId = `ast-${Date.now() + 1}`;

      const historyPayload = entries
        .filter((e) => e.role === 'user' || e.role === 'assistant')
        .slice(-8)
        .map((e) => ({
          role: e.role === 'user' ? ('user' as const) : ('model' as const),
          text: e.command || e.text,
        }));

      setEntries((prev) => [
        ...prev,
        {
          id: userEntryId,
          role: 'user',
          command: cmd,
          text: cmd,
          timestamp: Date.now(),
          toolStatuses: [],
          investigations: [],
          recommendations: [],
          executions: [],
          groundingSources: [],
        },
        {
          id: assistantEntryId,
          role: 'assistant',
          text: '',
          timestamp: Date.now(),
          toolStatuses: [],
          investigations: [],
          recommendations: [],
          executions: [],
          groundingSources: [],
          streaming: true,
        },
      ]);

      setInput('');
      setIsRunning(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const patchAssistant = (updater: (entry: CliTranscriptEntry) => CliTranscriptEntry) => {
        setEntries((prev) =>
          prev.map((e) => (e.id === assistantEntryId ? updater(e) : e))
        );
      };

      try {
        await streamGeminiCliCommand(
          {
            command: cmd,
            history: historyPayload,
            walletState: buildWalletSnapshot(),
            autoExecute,
          },
          {
            onToken: (text) => {
              patchAssistant((e) => ({ ...e, text: e.text + text }));
            },
            onToolStatus: (status) => {
              patchAssistant((e) => ({
                ...e,
                toolStatuses: [...e.toolStatuses, status.message],
              }));
            },
            onInvestigation: (result) => {
              patchAssistant((e) => ({
                ...e,
                investigations: [...e.investigations, result],
              }));
            },
            onRecommendation: (rec) => {
              patchAssistant((e) => ({
                ...e,
                recommendations: [...e.recommendations, rec],
              }));
            },
            onFixAction: async (action: CliFixActionEvent) => {
              const execResult = await executeFixNow(action.name, action.args);
              patchAssistant((e) => ({
                ...e,
                executions: [...e.executions, execResult],
              }));
            },
            onGrounding: (sources) => {
              patchAssistant((e) => ({
                ...e,
                groundingSources: sources,
              }));
            },
            onError: (message) => {
              patchAssistant((e) => ({
                ...e,
                error: message,
                streaming: false,
              }));
            },
            onDone: () => {
              patchAssistant((e) => ({
                ...e,
                streaming: false,
              }));
            },
          },
          controller.signal
        );
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          patchAssistant((e) => ({
            ...e,
            error: err instanceof Error ? err.message : 'Connection failed.',
            streaming: false,
          }));
        }
      } finally {
        setIsRunning(false);
        patchAssistant((e) => ({ ...e, streaming: false }));
      }
    },
    [isRunning, entries, buildWalletSnapshot, autoExecute, executeFixNow]
  );

  // Trigger initialCommand if routed from another view (e.g., SendCoinsModal cross-chain detector)
  useEffect(() => {
    if (initialCommand && !isRunning) {
      const cmd = initialCommand;
      onConsumeInitialCommand?.();
      void runCommand(cmd);
    }
  }, [initialCommand, isRunning, onConsumeInitialCommand, runCommand]);

  const handleApplyRecommendation = async (entryId: string, rec: CliRecommendation) => {
    let parsedArgs: Record<string, unknown> = {};
    try {
      parsedArgs = rec.fixParamsJson ? JSON.parse(rec.fixParamsJson) : {};
    } catch {
      parsedArgs = {};
    }

    const pinOverride = rec.fixAction === 'set_wallet_pin' ? pinDrafts[rec.id] : undefined;
    const result = await executeFixNow(rec.fixAction, parsedArgs, pinOverride);

    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.id !== entryId) return entry;
        return {
          ...entry,
          executions: [...entry.executions, result],
          recommendations: entry.recommendations.map((r) =>
            r.id === rec.id
              ? {
                  ...r,
                  status: result.status === 'applied' ? 'applied' : 'failed',
                  executionResult: result.message,
                }
              : r
          ),
        };
      })
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runCommand(input);
  };

  return (
    <div className="space-y-4">
      {/* Top CLI Control Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  Gemini CLI &amp; On-Chain Investigator
                </h2>
                <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                  gemini-4-hydrogen • live
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time wallet diagnostics, executable fixes, and live EVM / .cb.id / EAS / Bitcoin forensics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoExecute((v) => !v)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                autoExecute
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="When enabled, explicit CLI fix commands execute immediately against your wallet state"
            >
              <Zap className={`w-3.5 h-3.5 ${autoExecute ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>Auto-Execute Fixes: {autoExecute ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              disabled={isRunning}
              onClick={() =>
                void runCommand(
                  '/audit Run a full real-time security, fee, and privacy diagnostic on my current wallet state with actionable fixes.'
                )
              }
              className="flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold px-3.5 py-2 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Run Live Audit</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setEntries([
                  {
                    id: `reset-${Date.now()}`,
                    role: 'system',
                    text: 'Terminal cleared. Type `/audit`, `/fix`, or `/investigate <target>`.',
                    timestamp: Date.now(),
                    toolStatuses: [],
                    investigations: [],
                    recommendations: [],
                    executions: [],
                    groundingSources: [],
                  },
                ])
              }
              className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
              title="Clear Terminal"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80 text-xs">
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">Balance</span>
            <span className="font-mono font-bold text-white">
              {formatBtcAmount(totalBalanceSatoshis, unit)}
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">Key Encryption</span>
            <span className={`font-bold ${hasPin ? 'text-emerald-400' : 'text-rose-400'}`}>
              {hasPin ? (isLocked ? 'Locked' : 'PIN Active') : 'Unprotected'}
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">Fee Tier</span>
            <span className="font-mono font-bold text-amber-400 capitalize">
              {selectedFeeCategory} ({feeRates[selectedFeeCategory]} sat/vB)
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 flex items-center justify-between">
            <span className="text-slate-400">Addresses</span>
            <span className="font-mono font-bold text-slate-200">{allAddresses.length} SegWit</span>
          </div>
        </div>

        {/* Quick Command Pills */}
        <div className="flex flex-wrap gap-2">
          {QUICK_COMMANDS.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={isRunning}
              onClick={() => void runCommand(q.cmd)}
              title={q.title}
              className="text-[11px] font-mono bg-slate-950 hover:bg-slate-800 disabled:opacity-50 text-amber-300 border border-slate-800 hover:border-amber-500/40 px-2.5 py-1.5 rounded-lg transition-all flex items-center space-x-1.5"
            >
              <Play className="w-3 h-3 text-amber-400" />
              <span>{q.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Terminal Output Stream */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Terminal Titlebar */}
        <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between text-xs font-mono text-slate-400">
          <div className="flex items-center space-x-2">
            <Cpu className="w-3.5 h-3.5 text-amber-400" />
            <span>wallet-shell — gemini-cli v4</span>
          </div>
          <span>
            {isRunning ? (
              <span className="text-amber-400 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Streaming...
              </span>
            ) : (
              'Idle'
            )}
          </span>
        </div>

        {/* Scrollable Log */}
        <div
          ref={scrollRef}
          className="p-4 sm:p-6 space-y-5 max-h-[540px] min-h-[340px] overflow-y-auto font-mono text-xs"
        >
          {entries.map((entry) => (
            <div key={entry.id} className="space-y-3">
              {entry.role === 'user' && (
                <div className="flex items-start space-x-2 text-amber-300 bg-slate-900/70 border border-slate-800/80 rounded-xl px-3.5 py-2.5">
                  <span className="text-emerald-400 font-bold select-none">$</span>
                  <span className="break-all font-semibold">{entry.text}</span>
                </div>
              )}

              {entry.role === 'system' && (
                <div className="text-slate-400 bg-slate-900/40 border border-slate-800/60 rounded-xl px-3.5 py-2.5 font-sans text-xs">
                  {entry.text}
                </div>
              )}

              {entry.role === 'assistant' && (
                <div className="space-y-3 pl-1">
                  {/* Live Tool Statuses */}
                  {entry.toolStatuses.map((statusMsg, idx) => (
                    <div
                      key={idx}
                      className="flex items-center space-x-2 text-[11px] text-sky-300 bg-sky-500/5 border border-sky-500/20 rounded-lg px-3 py-1.5"
                    >
                      <Search className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>{statusMsg}</span>
                    </div>
                  ))}

                  {/* Real-Time Fix Execution Logs */}
                  {entry.executions.map((exec) => (
                    <div
                      key={exec.id}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 border text-xs ${
                        exec.status === 'applied'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        {exec.status === 'applied' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <span className="font-bold uppercase text-[10px] tracking-wider shrink-0">
                          [{exec.status === 'applied' ? 'EXECUTED' : 'FAILED'}]
                        </span>
                        <span className="font-sans text-xs truncate">{exec.message}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">{exec.name}</span>
                    </div>
                  ))}

                  {/* Live On-Chain Investigation Telemetry Cards */}
                  {entry.investigations.map((inv, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 font-sans"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 block">
                            Live On-Chain Telemetry
                          </span>
                          <h4 className="font-bold text-sm text-white break-all">
                            {inv.detectedCbId || inv.ensResolution?.name || inv.query}
                          </h4>
                          {inv.detectedEvmAddress && (
                            <p className="font-mono text-[11px] text-slate-400 break-all">
                              EVM: {inv.detectedEvmAddress}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 self-start ${
                            inv.isBitcoinCompatible
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                          }`}
                        >
                          {inv.isBitcoinCompatible ? 'Bitcoin Compatible' : 'Non-Bitcoin (EVM / Web3 ID)'}
                        </span>
                      </div>

                      <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                        {inv.compatibilityNote}
                      </p>

                      {inv.ensResolution && (
                        <div className="text-xs bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            ENS / Coinbase .cb.id Resolution ({inv.ensResolution.source})
                          </span>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px]">
                            <span className="text-slate-300">
                              Name: <strong className="text-amber-300">{inv.ensResolution.name || '—'}</strong>
                            </span>
                            <span className="text-slate-300">
                              Address: <strong className="text-emerald-300">{inv.ensResolution.address || '—'}</strong>
                            </span>
                          </div>
                        </div>
                      )}

                      {inv.evmChains.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {inv.evmChains.map((c) => (
                            <a
                              key={c.chain}
                              href={c.explorerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-slate-950 hover:bg-slate-800/70 border border-slate-800 rounded-xl p-3 space-y-1 transition-colors block"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-white">{c.chain}</span>
                                <ExternalLink className="w-3 h-3 text-slate-400" />
                              </div>
                              {c.reachable ? (
                                <>
                                  <p className="font-mono text-xs text-amber-300">{c.balanceEth} ETH</p>
                                  <p className="text-[10px] text-slate-400">
                                    {c.txCount ?? 0} txs •{' '}
                                    {c.eip7702Delegate
                                      ? 'EIP-7702 Smart Account'
                                      : c.isContract
                                      ? 'Contract'
                                      : 'EOA Wallet'}
                                  </p>
                                  {c.eip7702Delegate && (
                                    <p className="font-mono text-[9px] text-sky-300 truncate">
                                      Delegate: {c.eip7702Delegate}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <p className="text-[10px] text-slate-500">{c.error || 'Unavailable'}</p>
                              )}
                            </a>
                          ))}
                        </div>
                      )}

                      {inv.easAttestations.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Ethereum Attestation Service (EAS) Records ({inv.easAttestations.length})
                          </span>
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {inv.easAttestations.map((att) => (
                              <a
                                key={att.id}
                                href={att.explorerUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="block bg-slate-950 hover:bg-slate-800/70 border border-slate-800 rounded-xl p-2.5 transition-colors"
                              >
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-bold text-sky-300">
                                    {att.chain} EAS • {att.revoked ? 'Revoked' : 'Active'}
                                  </span>
                                  <span className="text-slate-500 font-mono">
                                    {new Date(att.timeCreated * 1000).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="font-mono text-[10px] text-slate-400 truncate mt-0.5">
                                  UID: {att.id}
                                </p>
                                {att.decodedSummary && (
                                  <p className="font-mono text-[10px] text-slate-300 truncate mt-0.5">
                                    {att.decodedSummary}
                                  </p>
                                )}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Streaming Text Body */}
                  {entry.text && (
                    <div className="text-slate-200 whitespace-pre-wrap leading-relaxed font-sans text-sm bg-slate-900/30 border border-slate-800/50 rounded-2xl p-4">
                      {entry.text}
                      {entry.streaming && (
                        <span className="inline-block w-2 h-4 bg-amber-400 animate-pulse ml-1 align-middle" />
                      )}
                    </div>
                  )}

                  {/* Interactive Recommendation & Fix Cards */}
                  {entry.recommendations.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-sans">
                      {entry.recommendations.map((rec) => {
                        const isApplied = rec.status === 'applied';
                        const isPinFix = rec.fixAction === 'set_wallet_pin';
                        return (
                          <div
                            key={rec.id}
                            className={`rounded-2xl p-4 border space-y-3 flex flex-col justify-between ${
                              isApplied
                                ? 'bg-emerald-500/5 border-emerald-500/30'
                                : rec.severity === 'critical'
                                ? 'bg-rose-500/10 border-rose-500/30'
                                : rec.severity === 'warning'
                                ? 'bg-amber-500/10 border-amber-500/30'
                                : 'bg-slate-900 border-slate-800'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-sm text-white flex items-center gap-1.5">
                                  {rec.severity === 'critical' ? (
                                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                                  ) : (
                                    <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                                  )}
                                  <span>{rec.title}</span>
                                </span>
                                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800 shrink-0">
                                  {isApplied ? 'applied' : rec.severity}
                                </span>
                              </div>
                              <p className="text-xs text-slate-300 leading-relaxed">{rec.rationale}</p>
                            </div>

                            <div className="space-y-2 pt-1">
                              {isPinFix && !isApplied && (
                                <div className="flex items-center space-x-2">
                                  <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  <input
                                    type="password"
                                    maxLength={8}
                                    value={pinDrafts[rec.id] || ''}
                                    onChange={(e) =>
                                      setPinDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                                    }
                                    placeholder="Enter 4-8 digit PIN to apply"
                                    className="w-full bg-slate-950 text-amber-300 font-mono text-xs px-3 py-1.5 rounded-lg border border-slate-800 focus:outline-none focus:border-amber-500"
                                  />
                                </div>
                              )}

                              {rec.executionResult && (
                                <p className="text-[11px] text-emerald-300 font-medium">
                                  {rec.executionResult}
                                </p>
                              )}

                              <button
                                type="button"
                                disabled={isApplied}
                                onClick={() => void handleApplyRecommendation(entry.id, rec)}
                                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all ${
                                  isApplied
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/15'
                                }`}
                              >
                                {isApplied ? (
                                  <>
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>Executed in Real-Time</span>
                                  </>
                                ) : (
                                  <>
                                    <Zap className="w-3.5 h-3.5" />
                                    <span>{rec.fixLabel || 'Execute Fix Now'}</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Grounding Citations */}
                  {entry.groundingSources.length > 0 && (
                    <div className="pt-1 font-sans">
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                        Verified Web &amp; Explorer Sources
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {entry.groundingSources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 text-[11px] bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-800 px-2.5 py-1 rounded-lg transition-colors max-w-xs truncate"
                          >
                            <Globe className="w-3 h-3 shrink-0" />
                            <span className="truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Error Message */}
                  {entry.error && (
                    <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl p-3 text-xs font-sans flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{entry.error}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Interactive Prompt Input */}
        <form
          onSubmit={handleFormSubmit}
          className="border-t border-slate-800 bg-slate-900/90 p-3 sm:p-4 flex items-center space-x-2"
        >
          <span className="text-amber-400 font-mono font-bold text-sm pl-1 select-none">&gt;</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Gemini CLI, run /audit, /fix, or /investigate 0xd624... Behonestim.cb.id"
            className="flex-1 bg-slate-950 text-white font-mono text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
          />
          {isRunning ? (
            <button
              type="button"
              onClick={() => abortControllerRef.current?.abort()}
              className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold px-4 py-2.5 rounded-xl text-xs transition-colors"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 transition-all"
            >
              <span>Run</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
