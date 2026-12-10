import React, { useState } from 'react';
import { QrCode, X, Camera, Check, Sparkles } from 'lucide-react';
import { parseBitcoinUri } from '../utils/bitcoinUtils';

interface ScanQrModalProps {
  onClose: () => void;
  onScanSuccess: (scannedAddress: string, amountSatoshis?: number, label?: string) => void;
}

export const ScanQrModal: React.FC<ScanQrModalProps> = ({ onClose, onScanSuccess }) => {
  const [manualInput, setManualInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sampleQrs = [
    {
      name: 'Merchant Invoice (0.005 BTC)',
      uri: 'bitcoin:bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh?amount=0.005&label=Satoshi%20Coffee%20Shop',
    },
    {
      name: 'Alice Personal (0.012 BTC)',
      uri: 'bitcoin:bc1qz8n704a2m90g9s7tknf652x7kpqe0p6q38w4y2?amount=0.012&label=Alice%20Miller',
    },
    {
      name: 'Genesis Legacy Address',
      uri: 'bitcoin:1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    },
  ];

  const handleProcessCode = (code: string) => {
    if (!code.trim()) {
      setErrorMsg('Please enter or scan a valid QR code payload.');
      return;
    }

    const parsed = parseBitcoinUri(code);
    if (parsed && parsed.address) {
      onScanSuccess(parsed.address, parsed.amountSatoshis, parsed.label);
      onClose();
    } else {
      setErrorMsg('Invalid Bitcoin address or QR code payload.');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
            <Camera className="w-6 h-6 animate-pulse" />
          </div>
          <h3 className="text-lg font-bold text-white">Scan Bitcoin QR Code</h3>
          <p className="text-xs text-slate-400">Scan payment invoice or recipient address QR</p>
        </div>

        {/* Viewfinder Graphic */}
        <div className="relative aspect-square max-w-[240px] mx-auto bg-slate-950 rounded-2xl border-2 border-emerald-500/50 flex flex-col items-center justify-center p-4 overflow-hidden shadow-inner">
          <div className="absolute inset-0 border-2 border-emerald-400/30 rounded-2xl animate-ping opacity-25 pointer-events-none" />
          <QrCode className="w-24 h-24 text-emerald-400/60 stroke-1" />
          <p className="text-[10px] text-emerald-400/80 font-mono mt-2 text-center font-bold">
            Align QR inside viewfinder
          </p>
        </div>

        {/* Quick Sample QRs for preview */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" /> Test Samples (Quick Scan Simulation)
          </span>
          <div className="space-y-1.5">
            {sampleQrs.map((sq, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleProcessCode(sq.uri)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs text-amber-300 font-medium flex items-center justify-between transition-colors"
              >
                <span>{sq.name}</span>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded">Scan →</span>
              </button>
            ))}
          </div>
        </div>

        {/* Manual Fallback Input */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Or paste bitcoin: URI / address..."
            className="w-full bg-slate-950 text-white font-mono text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
          />
          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
          <button
            type="button"
            onClick={() => handleProcessCode(manualInput)}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 rounded-xl text-xs"
          >
            Process Code
          </button>
        </div>
      </div>
    </div>
  );
};
