import React, { useState, useEffect } from 'react';
import {
  Send,
  QrCode,
  Clipboard,
  Contact,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  Info,
  DollarSign,
  Zap,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import {
  formatBtcAmount,
  formatFiatAmount,
  isValidBitcoinAddress,
  detectExternalChainIdentifier,
  parseBitcoinUri,
  satoshisToUnit,
  unitToSatoshis,
  estimateTxSize,
  SATOSHIS_PER_BTC
} from '../utils/bitcoinUtils';
import { BtcUnit } from '../types';

interface SendCoinsModalProps {
  initialAddress?: string;
  initialAmountSatoshis?: number;
  initialLabel?: string;
  onOpenScanModal: () => void;
  onSuccess: (txid: string) => void;
  onInvestigateAddress?: (target: string) => void;
}

export const SendCoinsModal: React.FC<SendCoinsModalProps> = ({
  initialAddress = '',
  initialAmountSatoshis = 0,
  initialLabel = '',
  onOpenScanModal,
  onSuccess,
  onInvestigateAddress
}) => {
  const {
    availableBalanceSatoshis,
    unit,
    activeRate,
    addressBook,
    feeRates,
    selectedFeeCategory,
    setSelectedFeeCategory,
    sendCoins,
    hasPin,
    isLocked,
    unlockWallet
  } = useWallet();

  const [address, setAddress] = useState(initialAddress);
  const [amountInput, setAmountInput] = useState<string>('');
  const [inputIsFiat, setInputIsFiat] = useState(false);
  const [label, setLabel] = useState(initialLabel);
  const [note, setNote] = useState('');
  const [customSatPerVb, setCustomSatPerVb] = useState<number>(25);
  const [useCustomFee, setUseCustomFee] = useState(false);

  const [addressError, setAddressError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [contactPickerOpen, setContactPickerOpen] = useState(false);

  useEffect(() => {
    if (initialAddress) {
      setAddress(initialAddress);
    }
  }, [initialAddress]);

  useEffect(() => {
    if (initialAmountSatoshis > 0) {
      if (inputIsFiat) {
        const fiatVal = (initialAmountSatoshis / SATOSHIS_PER_BTC) * activeRate.rate;
        setAmountInput(fiatVal.toFixed(2));
      } else {
        const unitVal = satoshisToUnit(initialAmountSatoshis, unit);
        setAmountInput(unitVal.toString());
      }
    }
  }, [initialAmountSatoshis, unit, inputIsFiat, activeRate.rate]);

  // Calculate satoshis from current input
  const numVal = parseFloat(amountInput) || 0;
  let calculatedSatoshis = 0;
  if (numVal > 0) {
    if (inputIsFiat) {
      const btcAmount = numVal / activeRate.rate;
      calculatedSatoshis = Math.round(btcAmount * SATOSHIS_PER_BTC);
    } else {
      calculatedSatoshis = unitToSatoshis(numVal, unit);
    }
  }

  // Calculate transaction fee
  const currentSatPerVb = useCustomFee ? customSatPerVb : feeRates[selectedFeeCategory];
  const txSizeBytes = estimateTxSize(2, 2);
  const estimatedFeeSatoshis = Math.round(txSizeBytes * currentSatPerVb);

  const externalChainMatch = detectExternalChainIdentifier(address);

  const handleAddressChange = (val: string) => {
    setAddress(val);
    setAddressError(null);

    // Check if user pasted a bitcoin: URI
    if (val.toLowerCase().startsWith('bitcoin:')) {
      const parsed = parseBitcoinUri(val);
      if (parsed) {
        setAddress(parsed.address);
        if (parsed.label) setLabel(parsed.label);
        if (parsed.message) setNote(parsed.message);
        if (parsed.amountSatoshis) {
          const unitVal = satoshisToUnit(parsed.amountSatoshis, unit);
          setAmountInput(unitVal.toString());
          setInputIsFiat(false);
        }
      }
    }
  };

  const handlePasteAddress = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        handleAddressChange(text);
      }
    } catch (e) {
      console.warn('Clipboard read error:', e);
    }
  };

  const handleSendMax = () => {
    const maxSendSatoshis = Math.max(0, availableBalanceSatoshis - estimatedFeeSatoshis);
    if (inputIsFiat) {
      const fiatVal = (maxSendSatoshis / SATOSHIS_PER_BTC) * activeRate.rate;
      setAmountInput(fiatVal.toFixed(2));
    } else {
      const unitVal = satoshisToUnit(maxSendSatoshis, unit);
      setAmountInput(unitVal.toString());
    }
  };

  const validateForm = (): boolean => {
    let valid = true;
    if (!address || !isValidBitcoinAddress(address)) {
      setAddressError('Please enter a valid Bitcoin address (SegWit, Legacy, P2SH, or Taproot).');
      valid = false;
    } else {
      setAddressError(null);
    }

    if (calculatedSatoshis <= 0) {
      setAmountError('Please enter an amount greater than 0.');
      valid = false;
    } else if (calculatedSatoshis + estimatedFeeSatoshis > availableBalanceSatoshis) {
      setAmountError('Amount plus network fee exceeds your available balance.');
      valid = false;
    } else {
      setAmountError(null);
    }

    return valid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (hasPin) {
      setPinPromptOpen(true);
    } else {
      executeSend();
    }
  };

  const executeSend = () => {
    const result = sendCoins(address, calculatedSatoshis, estimatedFeeSatoshis, label, note);
    if (result.success && result.txid) {
      onSuccess(result.txid);
    } else {
      setAmountError(result.error || 'Transaction failed.');
    }
  };

  const handleConfirmPin = () => {
    if (unlockWallet(pinInput)) {
      setPinPromptOpen(false);
      setPinInput('');
      setPinError(null);
      executeSend();
    } else {
      setPinError('Incorrect security PIN.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Send className="w-5 h-5 text-amber-400" /> Send Bitcoins
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Transfer funds securely to any Bitcoin address</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Available Balance</span>
          <span className="text-xs font-bold text-amber-400">{formatBtcAmount(availableBalanceSatoshis, unit)}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Recipient Address */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
            <span>Recipient Address</span>
            <span className="text-[10px] text-slate-400 font-normal">Supports Bech32, Legacy, P2SH, Taproot</span>
          </label>

          <div className="relative flex items-center">
            <input
              type="text"
              value={address}
              onChange={(e) => handleAddressChange(e.target.value)}
              placeholder="e.g. bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh or bitcoin:..."
              className={`w-full bg-slate-950 text-white font-mono text-xs sm:text-sm pl-3.5 pr-28 py-3 rounded-xl border focus:outline-none transition-colors ${
                addressError ? 'border-rose-500/80 focus:border-rose-500' : 'border-slate-800 focus:border-amber-500'
              }`}
            />
            <div className="absolute right-2 flex items-center space-x-1">
              <button
                type="button"
                onClick={handlePasteAddress}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                title="Paste from Clipboard"
              >
                <Clipboard className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setContactPickerOpen(true)}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                title="Choose from Address Book"
              >
                <Contact className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenScanModal}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                title="Scan QR Code"
              >
                <QrCode className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {addressError && <p className="text-xs text-rose-400 flex items-center gap-1 mt-1">{addressError}</p>}
          {externalChainMatch && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start space-x-2 text-xs text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{externalChainMatch.warning}</span>
              </div>
              {onInvestigateAddress && (
                <button
                  type="button"
                  onClick={() => onInvestigateAddress(externalChainMatch.value)}
                  className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors"
                >
                  Investigate in Gemini CLI →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Contact Picker Modal */}
        {contactPickerOpen && (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Contact className="w-4 h-4 text-amber-400" /> Select Contact
              </span>
              <button
                type="button"
                onClick={() => setContactPickerOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            {addressBook.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No saved contacts in address book.</p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {addressBook.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setAddress(c.address);
                      setLabel(c.label);
                      setContactPickerOpen(false);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800/80 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-xs text-white block">{c.label}</span>
                      <span className="font-mono text-[10px] text-slate-400 block break-all">{c.address}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Amount Input & Currency Converter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Amount</label>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setInputIsFiat(!inputIsFiat)}
                className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
              >
                Switch to {inputIsFiat ? unit : `${activeRate.code} (${activeRate.symbol})`}
              </button>
              <button
                type="button"
                onClick={handleSendMax}
                className="text-[10px] font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-md transition-colors"
              >
                SEND MAX
              </button>
            </div>
          </div>

          <div className="relative flex items-center">
            <input
              type="number"
              step="any"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setAmountError(null);
              }}
              placeholder={inputIsFiat ? '0.00' : '0.00000000'}
              className={`w-full bg-slate-950 text-white font-mono text-lg pl-4 pr-24 py-3 rounded-xl border focus:outline-none transition-colors ${
                amountError ? 'border-rose-500/80 focus:border-rose-500' : 'border-slate-800 focus:border-amber-500'
              }`}
            />
            <div className="absolute right-3 text-xs font-bold text-slate-400 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
              {inputIsFiat ? activeRate.code : unit}
            </div>
          </div>

          {/* Amount Equivalency Badge */}
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-1">
            <span>
              Equivalent:{' '}
              <strong className="text-slate-200">
                {inputIsFiat
                  ? formatBtcAmount(calculatedSatoshis, unit)
                  : formatFiatAmount(calculatedSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)}
              </strong>
            </span>
          </div>
          {amountError && <p className="text-xs text-rose-400 flex items-center gap-1 mt-1">{amountError}</p>}
        </div>

        {/* Dynamic Fee Policy */}
        <div className="space-y-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Network Fee Policy
            </label>
            <span className="text-xs text-slate-400">
              {currentSatPerVb} sat/vB (~{estimatedFeeSatoshis} sats •{' '}
              {formatFiatAmount(estimatedFeeSatoshis, activeRate.rate, activeRate.code, activeRate.symbol)})
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setUseCustomFee(false);
                setSelectedFeeCategory('economic');
              }}
              className={`p-3 rounded-xl border text-left transition-all ${
                !useCustomFee && selectedFeeCategory === 'economic'
                  ? 'bg-amber-500/10 border-amber-500/50 text-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>Economic</span>
                <Clock className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">{feeRates.economic} sat/vB (~1 hour)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUseCustomFee(false);
                setSelectedFeeCategory('standard');
              }}
              className={`p-3 rounded-xl border text-left transition-all ${
                !useCustomFee && selectedFeeCategory === 'standard'
                  ? 'bg-amber-500/10 border-amber-500/50 text-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>Standard</span>
                <Zap className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">{feeRates.standard} sat/vB (~30 min)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUseCustomFee(false);
                setSelectedFeeCategory('priority');
              }}
              className={`p-3 rounded-xl border text-left transition-all ${
                !useCustomFee && selectedFeeCategory === 'priority'
                  ? 'bg-amber-500/10 border-amber-500/50 text-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>Priority</span>
                <Zap className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">{feeRates.priority} sat/vB (Next block)</span>
            </button>
          </div>
        </div>

        {/* Optional Label / Note */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
              Contact / Label (Optional)
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Alice's Birthday"
              className="w-full bg-slate-950 text-white text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-1">
              Private Memo / Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Shared expenses for trip"
              className="w-full bg-slate-950 text-white text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold py-4 rounded-xl shadow-xl shadow-amber-500/20 transition-all transform active:scale-[0.99] flex items-center justify-center space-x-2 text-base"
        >
          <Send className="w-5 h-5" />
          <span>Confirm & Send Bitcoins</span>
        </button>
      </form>

      {/* PIN Security Authorization Modal */}
      {pinPromptOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Enter Security PIN</h3>
              <p className="text-xs text-slate-400">Authorize transfer of {formatBtcAmount(calculatedSatoshis, unit)}</p>
            </div>

            <div>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter 4-6 digit PIN"
                maxLength={8}
                autoFocus
                className="w-full text-center tracking-widest text-xl font-bold bg-slate-950 text-amber-400 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
              />
              {pinError && <p className="text-xs text-rose-400 text-center mt-2">{pinError}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPinPromptOpen(false)}
                className="py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPin}
                className="py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
              >
                Authorize
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
