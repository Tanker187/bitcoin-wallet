import React, { useState } from 'react';
import {
  History,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Check,
  ExternalLink,
  Clock,
  ShieldCheck,
  FileText,
  X,
  ChevronRight
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { formatBtcAmount, formatFiatAmount } from '../utils/bitcoinUtils';
import { Transaction, TransactionType } from '../types';

export const TransactionsView: React.FC = () => {
  const { transactions, unit, activeRate } = useWallet();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'received' | 'sent' | 'pending'>('all');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);

  const filteredTxs = transactions.filter((tx) => {
    // Filter by type
    if (filterType === 'received' && tx.type !== 'received') return false;
    if (filterType === 'sent' && tx.type !== 'sent') return false;
    if (filterType === 'pending' && tx.confirmations > 0) return false;

    // Filter by search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchAddress = tx.address.toLowerCase().includes(q);
      const matchTxid = tx.txid.toLowerCase().includes(q);
      const matchLabel = tx.label ? tx.label.toLowerCase().includes(q) : false;
      const matchNote = tx.note ? tx.note.toLowerCase().includes(q) : false;
      return matchAddress || matchTxid || matchLabel || matchNote;
    }

    return true;
  });

  const handleCopyTxId = (txid: string) => {
    navigator.clipboard.writeText(txid);
    setCopiedTxId(txid);
    setTimeout(() => setCopiedTxId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Controls & Search */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <History className="w-5 h-5 text-amber-400" /> Transaction History
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing {filteredTxs.length} of {transactions.length} total transactions
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(['all', 'received', 'sent', 'pending'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all whitespace-nowrap ${
                  filterType === type
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by address, txid, contact label, or note..."
            className="w-full bg-slate-950 text-white text-xs pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-white"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        {filteredTxs.length === 0 ? (
          <div className="text-center py-16 text-slate-500 space-y-3">
            <Filter className="w-12 h-12 mx-auto stroke-1 text-slate-600" />
            <p className="text-sm font-medium">No transactions matching filter criteria.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTxs.map((tx) => (
              <div
                key={tx.id}
                onClick={() => setSelectedTx(tx)}
                className="bg-slate-950/60 hover:bg-slate-800/60 border border-slate-800/80 rounded-2xl p-4 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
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

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors truncate">
                        {tx.label || (tx.type === 'received' ? 'Received Payment' : 'Sent Payment')}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          tx.confirmations === 0
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {tx.confirmations === 0 ? '0 Confirmations' : `${tx.confirmations} Confs`}
                      </span>
                    </div>

                    <p className="font-mono text-xs text-slate-400 truncate">
                      {tx.address}
                    </p>

                    <div className="flex items-center space-x-3 text-[10px] text-slate-500">
                      <span>{new Date(tx.timestamp).toLocaleString()}</span>
                      <span>•</span>
                      <span className="font-mono">txid: {tx.txid.substring(0, 12)}...</span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-0 border-slate-800/60 pt-2 sm:pt-0 shrink-0">
                  <span
                    className={`font-bold text-base ${
                      tx.type === 'received' ? 'text-emerald-400' : 'text-slate-100'
                    }`}
                  >
                    {tx.type === 'received' ? '+' : '-'}
                    {formatBtcAmount(tx.amountSatoshis, unit)}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {formatFiatAmount(tx.amountSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transaction Details Inspector Modal */}
      {selectedTx && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-xl w-full space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedTx(null)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">Transaction Inspector</span>
              <h3 className="text-xl font-extrabold text-white">
                {selectedTx.type === 'received' ? 'Received Bitcoin' : 'Sent Bitcoin'}
              </h3>
            </div>

            {/* Main Amount Card */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-center space-y-1">
              <span
                className={`text-2xl font-black ${
                  selectedTx.type === 'received' ? 'text-emerald-400' : 'text-slate-100'
                }`}
              >
                {selectedTx.type === 'received' ? '+' : '-'}
                {formatBtcAmount(selectedTx.amountSatoshis, unit)}
              </span>
              <p className="text-sm font-semibold text-slate-400">
                {formatFiatAmount(selectedTx.amountSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)}
              </p>
            </div>

            {/* Meta Table */}
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Status</span>
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {selectedTx.confirmations > 0 ? `${selectedTx.confirmations} Confirmations (Confirmed)` : 'Unconfirmed / Pending'}
                </span>
              </div>

              {selectedTx.blockHeight && (
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400 font-medium">Block Height</span>
                  <span className="font-mono font-bold text-white">#{selectedTx.blockHeight}</span>
                </div>
              )}

              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Date & Time</span>
                <span className="text-slate-200">{new Date(selectedTx.timestamp).toLocaleString()}</span>
              </div>

              {selectedTx.feeSatoshis && (
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400 font-medium">Network Fee</span>
                  <span className="font-mono text-slate-200">
                    {selectedTx.feeSatoshis} satoshis ({formatFiatAmount(selectedTx.feeSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)})
                  </span>
                </div>
              )}

              <div className="space-y-1 py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium block">Counterparty Address</span>
                <span className="font-mono text-amber-300 text-[11px] break-all block bg-slate-950 p-2 rounded-lg border border-slate-800">
                  {selectedTx.address}
                </span>
              </div>

              <div className="space-y-1 py-2 border-b border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-medium">Transaction Hash (TxID)</span>
                  <button
                    onClick={() => handleCopyTxId(selectedTx.txid)}
                    className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1"
                  >
                    {copiedTxId === selectedTx.txid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedTxId === selectedTx.txid ? 'Copied' : 'Copy TxID'}</span>
                  </button>
                </div>
                <span className="font-mono text-slate-300 text-[11px] break-all block bg-slate-950 p-2 rounded-lg border border-slate-800">
                  {selectedTx.txid}
                </span>
              </div>

              {selectedTx.note && (
                <div className="space-y-1 py-2">
                  <span className="text-slate-400 font-medium block">Memo / Note</span>
                  <p className="text-slate-200 bg-slate-950 p-2.5 rounded-lg border border-slate-800 italic">
                    "{selectedTx.note}"
                  </p>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedTx(null)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-xl transition-colors text-xs"
            >
              Close Inspector
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
