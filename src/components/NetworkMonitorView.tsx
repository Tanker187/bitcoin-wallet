import React, { useState } from 'react';
import {
  Activity,
  Layers,
  Server,
  Wifi,
  HardDrive,
  Clock,
  ExternalLink,
  X,
  Database,
  Box
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BlockHeader, NetworkPeer } from '../types';

export const NetworkMonitorView: React.FC = () => {
  const { peers, blocks } = useWallet();

  const [activeSubTab, setActiveSubTab] = useState<'peers' | 'blocks'>('peers');
  const [selectedBlock, setSelectedBlock] = useState<BlockHeader | null>(null);

  return (
    <div className="space-y-6">
      {/* Network Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-400" /> Bitcoin Peer & Block Monitor
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Real-time P2P node connections and block verification</p>
          </div>

          {/* Subtabs Toggle */}
          <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveSubTab('peers')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'peers'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>Connected Peers ({peers.length})</span>
            </button>
            <button
              onClick={() => setActiveSubTab('blocks')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'blocks'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Recent Blocks ({blocks.length})</span>
            </button>
          </div>
        </div>

        {/* Network Metrics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-3.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block flex items-center gap-1">
              <Wifi className="w-3 h-3 text-emerald-400" /> Peer Count
            </span>
            <span className="text-base font-extrabold text-white mt-1 block">{peers.length} Active Nodes</span>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-3.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block flex items-center gap-1">
              <Layers className="w-3 h-3 text-amber-400" /> Best Height
            </span>
            <span className="text-base font-extrabold text-white mt-1 block">#{blocks[0]?.height}</span>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-3.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block flex items-center gap-1">
              <HardDrive className="w-3 h-3 text-sky-400" /> Network Protocol
            </span>
            <span className="text-base font-extrabold text-white mt-1 block">70016 / SegWit</span>
          </div>

          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-3.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block flex items-center gap-1">
              <Clock className="w-3 h-3 text-purple-400" /> Avg Block Time
            </span>
            <span className="text-base font-extrabold text-white mt-1 block">9.4 mins</span>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeSubTab === 'peers' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="font-bold text-white text-base">Connected Peer Nodes</h3>
          <div className="space-y-3">
            {peers.map((peer) => (
              <div
                key={peer.id}
                className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center shrink-0">
                    <Server className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-amber-300">{peer.address}</span>
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                        {peer.userAgent}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Services: {peer.services.join(', ')} • Inbound: {peer.inbound ? 'Yes' : 'No'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-xs font-mono text-slate-300 justify-between sm:justify-end border-t sm:border-0 border-slate-800/60 pt-2 sm:pt-0">
                  <div className="text-right">
                    <span className="text-emerald-400 font-bold block">{peer.pingMs} ms</span>
                    <span className="text-[10px] text-slate-500 block">ping latency</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold block">#{peer.startingHeight}</span>
                    <span className="text-[10px] text-slate-500 block">height</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-300 block">
                      {(peer.bytesReceived / (1024 * 1024)).toFixed(1)} MB
                    </span>
                    <span className="text-[10px] text-slate-500 block">recv</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="font-bold text-white text-base">Recent Blocks</h3>
          <div className="space-y-3">
            {blocks.map((block) => (
              <div
                key={block.height}
                onClick={() => setSelectedBlock(block)}
                className="bg-slate-950/60 hover:bg-slate-800/60 border border-slate-800/80 rounded-2xl p-4 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                    <Box className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors">
                        Block #{block.height}
                      </span>
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                        {block.miner}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-400 truncate">
                      hash: {block.hash}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-xs text-slate-300 justify-between sm:justify-end border-t sm:border-0 border-slate-800/60 pt-2 sm:pt-0 shrink-0">
                  <div className="text-right">
                    <span className="font-bold text-amber-300 block">{block.txCount} txs</span>
                    <span className="text-[10px] text-slate-500 block font-mono">
                      {(block.sizeBytes / 1024).toFixed(0)} KB
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">{new Date(block.timestamp).toLocaleTimeString()}</span>
                    <span className="text-[10px] text-slate-500 block">time</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Block Inspector Modal */}
      {selectedBlock && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-xl w-full space-y-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedBlock(null)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">Block Explorer</span>
              <h3 className="text-xl font-extrabold text-white">Block #{selectedBlock.height}</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Block Height</span>
                <span className="font-bold text-amber-300 font-mono">#{selectedBlock.height}</span>
              </div>

              <div className="space-y-1 py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium block">Block Hash</span>
                <span className="font-mono text-slate-200 text-[11px] break-all block bg-slate-950 p-2 rounded-lg border border-slate-800">
                  {selectedBlock.hash}
                </span>
              </div>

              <div className="space-y-1 py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium block">Previous Block Hash</span>
                <span className="font-mono text-slate-400 text-[11px] break-all block bg-slate-950 p-2 rounded-lg border border-slate-800">
                  {selectedBlock.prevHash}
                </span>
              </div>

              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Mined By</span>
                <span className="font-bold text-white">{selectedBlock.miner}</span>
              </div>

              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Transactions Count</span>
                <span className="font-bold text-slate-200">{selectedBlock.txCount} transactions</span>
              </div>

              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Size</span>
                <span className="font-mono text-slate-200">
                  {selectedBlock.sizeBytes.toLocaleString()} bytes ({(selectedBlock.sizeBytes / (1024 * 1024)).toFixed(2)} MB)
                </span>
              </div>

              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Difficulty</span>
                <span className="font-mono text-slate-200">{selectedBlock.difficulty}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedBlock(null)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-xl transition-colors text-xs"
            >
              Close Block Inspector
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
