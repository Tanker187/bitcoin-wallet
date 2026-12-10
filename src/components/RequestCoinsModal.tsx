import React, { useState } from 'react';
import {
  QrCode,
  Copy,
  Check,
  RefreshCw,
  Share2,
  DollarSign,
  FileText,
  Tag,
  Info
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import {
  formatBtcAmount,
  formatFiatAmount,
  createBitcoinUri,
  SATOSHIS_PER_BTC,
  satoshisToUnit,
  unitToSatoshis
} from '../utils/bitcoinUtils';
import { QRCodeSVG } from 'qrcode.react';

export const RequestCoinsModal: React.FC = () => {
  const {
    walletAddress,
    generateNewAddress,
    unit,
    activeRate,
    exchangeRates
  } = useWallet();

  const [requestedAmountInput, setRequestedAmountInput] = useState<string>('');
  const [inputIsFiat, setInputIsFiat] = useState(false);
  const [label, setLabel] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [copiedUri, setCopiedUri] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Calculate requested satoshis
  const numVal = parseFloat(requestedAmountInput) || 0;
  let requestedSatoshis = 0;
  if (numVal > 0) {
    if (inputIsFiat) {
      const btc = numVal / activeRate.rate;
      requestedSatoshis = Math.round(btc * SATOSHIS_PER_BTC);
    } else {
      requestedSatoshis = unitToSatoshis(numVal, unit);
    }
  }

  const generatedUri = createBitcoinUri(walletAddress, requestedSatoshis, label, message);

  const handleCopyUri = () => {
    navigator.clipboard.writeText(generatedUri);
    setCopiedUri(true);
    setTimeout(() => setCopiedUri(false), 2000);
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Left Column: QR Code & Address Display */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 flex flex-col justify-between shadow-2xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-amber-400" /> Receive Bitcoins
            </h2>
            <button
              onClick={generateNewAddress}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-2.5 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
              title="Generate a fresh address for privacy"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" /> New Address
            </button>
          </div>

          {/* QR Code */}
          <div className="bg-white p-6 rounded-2xl flex flex-col items-center justify-center shadow-2xl my-2">
            <QRCodeSVG value={generatedUri} size={220} level="M" includeMargin={false} />
            <span className="text-[10px] text-slate-500 font-mono mt-3 text-center">
              Scan with any Bitcoin wallet camera
            </span>
          </div>

          {/* Address Box */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active Bitcoin Receiving Address
            </label>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
              <span className="font-mono text-xs text-amber-300 break-all select-all font-medium">
                {walletAddress}
              </span>
              <button
                onClick={handleCopyAddress}
                className="ml-2 p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg shrink-0 transition-colors"
                title="Copy Address"
              >
                {copiedAddress ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Copy URI Button */}
        <div className="pt-2">
          <button
            onClick={handleCopyUri}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-3 px-4 rounded-xl border border-slate-700 flex items-center justify-center space-x-2 text-xs transition-colors"
          >
            {copiedUri ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-amber-400" />}
            <span>{copiedUri ? 'Payment URI Copied!' : 'Copy Payment Request URI'}</span>
          </button>
        </div>
      </div>

      {/* Right Column: Custom Payment Request Builder Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="border-b border-slate-800 pb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-amber-400" /> Payment Request Builder
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Specify an amount and note to encode directly into the QR code</p>
        </div>

        <div className="space-y-4">
          {/* Requested Amount */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Requested Amount</label>
              <button
                type="button"
                onClick={() => setInputIsFiat(!inputIsFiat)}
                className="text-xs text-amber-400 hover:text-amber-300 font-semibold"
              >
                Switch to {inputIsFiat ? unit : activeRate.code}
              </button>
            </div>

            <div className="relative flex items-center">
              <input
                type="number"
                step="any"
                value={requestedAmountInput}
                onChange={(e) => setRequestedAmountInput(e.target.value)}
                placeholder={inputIsFiat ? '0.00' : '0.00000000'}
                className="w-full bg-slate-950 text-white font-mono text-base pl-3.5 pr-20 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
              />
              <span className="absolute right-3 text-xs font-bold text-slate-400 bg-slate-900 border border-slate-800 px-2 py-1 rounded-md">
                {inputIsFiat ? activeRate.code : unit}
              </span>
            </div>

            {requestedSatoshis > 0 && (
              <p className="text-xs text-amber-400 font-medium">
                Encoded Value:{' '}
                {inputIsFiat
                  ? formatBtcAmount(requestedSatoshis, unit)
                  : formatFiatAmount(requestedSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)}
              </p>
            )}
          </div>

          {/* Label / Merchant Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Payer Label / Reference
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Freelance Web Design Invoice #104"
              className="w-full bg-slate-950 text-white text-xs px-3.5 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Message / Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Message / Description
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Thanks for doing business with us!"
              className="w-full bg-slate-950 text-white text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          {/* URI Preview Box */}
          <div className="space-y-1.5 pt-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Encoded BIP21 URI</label>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-slate-400 break-all">
              {generatedUri}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
