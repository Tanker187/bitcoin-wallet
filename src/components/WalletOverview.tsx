import React, { useState } from 'react';
import {
  Send,
  QrCode,
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Check,
  TrendingUp,
  ShieldAlert,
  Clock,
  ExternalLink,
  ChevronRight,
  Eye,
  EyeOff,
  Terminal,
  History as HistoryIcon
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatBtcAmount, formatFiatAmount } from '../utils/bitcoinUtils';
import { ActiveTab, Transaction } from '../types';
import { QRCodeSVG } from 'qrcode.react';

interface WalletOverviewProps {
  setActiveTab: (tab: ActiveTab) => void;
  onOpenScanModal: () => void;
}

export const WalletOverview: React.FC<WalletOverviewProps> = ({ setActiveTab, onOpenScanModal }) => {
  const {
    totalBalanceSatoshis,
    unconfirmedBalanceSatoshis,
    availableBalanceSatoshis,
    unit,
    activeRate,
    transactions,
    walletAddress,
    hasPin,
    isLocked
  } = useWallet();

  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);
  const [hideBalance, setHideBalance] = useState(false);

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCopyTxId = (txid: string) => {
    navigator.clipboard.writeText(txid);
    setCopiedTxId(txid);
    setTimeout(() => setCopiedTxId(null), 2000);
  };

  const recentTxs = transactions.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner Warning if PIN is not set */}
      {!hasPin && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-xs text-amber-200">
              <span className="font-semibold text-amber-400">Security Warning:</span> Your wallet is currently unprotected. Set a PIN in Tools to encrypt spending keys.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('cli')}
              className="text-xs bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Fix via Gemini CLI</span>
            </button>
            <button
              onClick={() => setActiveTab('tools')}
              className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg transition-colors"
            >
              Encrypt Now
            </button>
          </div>
        </div>
      )}

      {/* Main Balance Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 p-6 md:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Wallet Balance</span>
              <button
                onClick={() => setHideBalance(!hideBalance)}
                className="text-slate-500 hover:text-slate-300 transition-colors"
                title={hideBalance ? 'Show balance' : 'Hide balance'}
              >
                {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-baseline space-x-2">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight">
                {hideBalance ? '••••••••••' : formatBtcAmount(totalBalanceSatoshis, unit)}
              </h1>
            </div>

            <div className="flex items-center space-x-3">
              <span className="text-lg font-semibold text-amber-400">
                {hideBalance
                  ? '••••••'
                  : formatFiatAmount(totalBalanceSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)}
              </span>
              <span className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded-full border border-slate-700/80 font-medium flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-400" />1 BTC = {activeRate.symbol}
                {activeRate.rate.toLocaleString()} {activeRate.code}
              </span>
            </div>
          </div>

          {/* Balance breakdown pills */}
          <div className="flex flex-col sm:flex-row gap-3 md:self-end">
            <div className="bg-slate-950/60 backdrop-blur-sm border border-slate-800/80 rounded-2xl p-3.5 min-w-[150px]">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Available</span>
              <span className="text-sm font-bold text-slate-100 block mt-0.5">
                {hideBalance ? '••••' : formatBtcAmount(availableBalanceSatoshis, unit)}
              </span>
            </div>
            {unconfirmedBalanceSatoshis > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5 min-w-[150px]">
                <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider block flex items-center gap-1">
                  <Clock className="w-3 h-3 animate-spin" /> Pending
                </span>
                <span className="text-sm font-bold text-amber-300 block mt-0.5">
                  {hideBalance ? '••••' : formatBtcAmount(unconfirmedBalanceSatoshis, unit)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Quick Action Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 pt-6 border-t border-slate-800/80">
          <button
            onClick={() => setActiveTab('send')}
            className="flex items-center justify-center space-x-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-amber-500/20 transition-all transform active:scale-[0.98]"
          >
            <Send className="w-4 h-4" />
            <span>Send Coins</span>
          </button>

          <button
            onClick={() => setActiveTab('receive')}
            className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 px-4 rounded-xl border border-slate-700 transition-all transform active:scale-[0.98]"
          >
            <QrCode className="w-4 h-4 text-amber-400" />
            <span>Receive</span>
          </button>

          <button
            onClick={onOpenScanModal}
            className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 px-4 rounded-xl border border-slate-700 transition-all transform active:scale-[0.98]"
          >
            <QrCode className="w-4 h-4 text-emerald-400" />
            <span>Scan QR</span>
          </button>

          <button
            onClick={() => setActiveTab('rates')}
            className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3.5 px-4 rounded-xl border border-slate-700 transition-all transform active:scale-[0.98]"
          >
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <span>Exchange Rates</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Receiving Address & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Receive Address Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-white flex items-center gap-2 text-base">
                <QrCode className="w-5 h-5 text-amber-400" /> Your Bitcoin Address
              </h3>
              <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700">
                Native SegWit
              </span>
            </div>

            {/* QR Code display */}
            <div className="bg-white p-4 rounded-2xl flex items-center justify-center my-4 shadow-inner">
              <QRCodeSVG value={`bitcoin:${walletAddress}`} size={160} level="M" />
            </div>

            {/* Address String */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
              <span className="font-mono text-xs text-amber-300 break-all select-all font-medium">
                {walletAddress}
              </span>
              <button
                onClick={handleCopyAddress}
                className="ml-2 p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg shrink-0 transition-colors"
                title="Copy Bitcoin Address"
              >
                {copiedAddress ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => setActiveTab('receive')}
              className="w-full text-center text-xs font-semibold text-amber-400 hover:text-amber-300 py-2 border border-amber-500/20 hover:border-amber-500/40 rounded-xl bg-amber-500/5 transition-all"
            >
              Generate Payment Request / QR →
            </button>
          </div>
        </div>

        {/* Right 2 Columns: Recent Transactions */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-white text-base">Recent Transactions</h3>
                <p className="text-xs text-slate-400">Activity on your Bitcoin address</p>
              </div>
              <button
                onClick={() => setActiveTab('transactions')}
                className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
              >
                View All ({transactions.length}) <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentTxs.length === 0 ? (
              <div className="text-center py-12 text-slate-500 space-y-2">
                <HistoryIcon className="w-10 h-10 mx-auto text-slate-600 stroke-1" />
                <p className="text-sm">No transactions yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTxs.map((tx) => (
                  <div
                    key={tx.id}
                    className="bg-slate-950/60 hover:bg-slate-800/50 border border-slate-800/80 rounded-2xl p-4 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center space-x-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === 'received'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {tx.type === 'received' ? (
                          <ArrowDownLeft className="w-5 h-5" />
                        ) : (
                          <ArrowUpRight className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-sm text-white truncate">{tx.label || tx.address}</span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              tx.confirmations === 0
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {tx.confirmations === 0 ? 'Unconfirmed' : `${tx.confirmations} confs`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-mono truncate mt-0.5">
                          {tx.address.substring(0, 16)}...{tx.address.slice(-6)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`font-bold text-sm block ${
                          tx.type === 'received' ? 'text-emerald-400' : 'text-slate-100'
                        }`}
                      >
                        {tx.type === 'received' ? '+' : '-'}
                        {formatBtcAmount(tx.amountSatoshis, unit)}
                      </span>
                      <span className="text-xs text-slate-400 block font-medium">
                        {formatFiatAmount(tx.amountSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
