import React, { useState } from 'react';
import {
  Wrench,
  Shield,
  Key,
  Eye,
  EyeOff,
  Copy,
  Check,
  Download,
  Upload,
  Lock,
  Unlock,
  RefreshCw,
  AlertTriangle,
  QrCode,
  FileKey
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';

export const WalletToolsModal: React.FC = () => {
  const {
    seedWords,
    xpub,
    walletAddress,
    allAddresses,
    hasPin,
    setWalletPin,
    restoreWalletFromSeed,
    sweepPrivateKey,
    resetToDefaults
  } = useWallet();

  const [activeSection, setActiveSection] = useState<'backup' | 'restore' | 'xpub' | 'sweep' | 'pin'>('backup');

  // Seed phrase reveal
  const [showSeed, setShowSeed] = useState(false);
  const [copiedSeed, setCopiedSeed] = useState(false);

  // xpub copy
  const [copiedXpub, setCopiedXpub] = useState(false);

  // Restore Seed Form
  const [restoreInput, setRestoreInput] = useState('');
  const [restoreStatus, setRestoreStatus] = useState<{ success: boolean; msg: string } | null>(null);

  // Sweep Form
  const [sweepKeyInput, setSweepKeyInput] = useState('');
  const [sweepStatus, setSweepStatus] = useState<{ success: boolean; msg: string } | null>(null);

  // PIN Form
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinStatus, setPinStatus] = useState<{ success: boolean; msg: string } | null>(null);

  const handleCopySeed = () => {
    navigator.clipboard.writeText(seedWords.join(' '));
    setCopiedSeed(true);
    setTimeout(() => setCopiedSeed(false), 2000);
  };

  const handleCopyXpub = () => {
    navigator.clipboard.writeText(xpub);
    setCopiedXpub(true);
    setTimeout(() => setCopiedXpub(false), 2000);
  };

  const handleRestoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const words = restoreInput
      .trim()
      .split(/\s+/)
      .map((w) => w.toLowerCase());
    if (words.length !== 12 && words.length !== 24) {
      setRestoreStatus({ success: false, msg: 'Seed phrase must contain exactly 12 or 24 words.' });
      return;
    }
    const ok = restoreWalletFromSeed(words);
    if (ok) {
      setRestoreStatus({ success: true, msg: 'Wallet successfully restored from seed phrase!' });
      setRestoreInput('');
    } else {
      setRestoreStatus({ success: false, msg: 'Failed to restore wallet. Check seed word validity.' });
    }
  };

  const handleSweepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sweepKeyInput.trim()) {
      setSweepStatus({ success: false, msg: 'Please enter a valid private key or WIF.' });
      return;
    }
    const result = sweepPrivateKey(sweepKeyInput, walletAddress);
    if (result.success) {
      setSweepStatus({
        success: true,
        msg: `Swept ${((result.amountSatoshis || 0) / 100_000_000).toFixed(8)} BTC to your wallet! (TxID: ${result.txid?.substring(0, 16)}...)`,
      });
      setSweepKeyInput('');
    } else {
      setSweepStatus({ success: false, msg: result.error || 'Sweep failed.' });
    }
  };

  const handleSetPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPin || newPin.length < 4) {
      setPinStatus({ success: false, msg: 'PIN must be at least 4 digits long.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinStatus({ success: false, msg: 'PIN entries do not match.' });
      return;
    }
    setWalletPin(newPin);
    setPinStatus({ success: true, msg: 'Security PIN set and key encryption enabled!' });
    setNewPin('');
    setConfirmPin('');
  };

  const handleRemovePin = () => {
    setWalletPin(null);
    setPinStatus({ success: true, msg: 'Security PIN removed. Wallet encryption disabled.' });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Wrench className="w-5 h-5 text-amber-400" /> Wallet Management & Tools
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Backup, encryption, paper wallet sweep, and xpub tools</p>
          </div>

          <button
            onClick={() => {
              if (confirm('Are you sure you want to reset all wallet data to initial demo state?')) {
                resetToDefaults();
              }
            }}
            className="text-xs bg-slate-800 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-500/30 px-3 py-1.5 rounded-xl font-medium transition-colors"
          >
            Reset Demo State
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={() => setActiveSection('backup')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSection === 'backup'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup Seed</span>
          </button>

          <button
            onClick={() => setActiveSection('restore')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSection === 'restore'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Restore Seed</span>
          </button>

          <button
            onClick={() => setActiveSection('pin')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSection === 'pin'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Key Encryption / PIN</span>
          </button>

          <button
            onClick={() => setActiveSection('sweep')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSection === 'sweep'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <FileKey className="w-3.5 h-3.5" />
            <span>Sweep Paper Wallet</span>
          </button>

          <button
            onClick={() => setActiveSection('xpub')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeSection === 'xpub'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Extended Public Key</span>
          </button>
        </div>
      </div>

      {/* Main Section Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        {activeSection === 'backup' && (
          <div className="space-y-6 max-w-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Download className="w-5 h-5 text-amber-400" /> Wallet Backup Seed Phrase
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Your 12-word BIP39 recovery phrase grants full access to all keys and funds. Store it safely offline!
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 relative space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  BIP39 Seed Words (12 Words)
                </span>
                <button
                  onClick={() => setShowSeed(!showSeed)}
                  className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                >
                  {showSeed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{showSeed ? 'Hide Seed' : 'Reveal Seed'}</span>
                </button>
              </div>

              {showSeed ? (
                <div className="grid grid-cols-3 gap-2 py-2">
                  {seedWords.map((word, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-900 border border-slate-800/80 px-3 py-2 rounded-xl text-xs flex items-center space-x-2"
                    >
                      <span className="text-[10px] text-slate-500 font-bold font-mono min-w-[16px]">{idx + 1}.</span>
                      <span className="font-mono font-bold text-amber-300">{word}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500 text-xs font-mono select-none">
                  •••••••••••• •••••••••••• •••••••••••• ••••••••••••
                </div>
              )}

              {showSeed && (
                <button
                  onClick={handleCopySeed}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 rounded-xl border border-slate-700 text-xs flex items-center justify-center space-x-2 transition-colors"
                >
                  {copiedSeed ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedSeed ? 'Seed Phrase Copied!' : 'Copy Seed Phrase to Clipboard'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {activeSection === 'restore' && (
          <form onSubmit={handleRestoreSubmit} className="space-y-6 max-w-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-amber-400" /> Restore Wallet from Seed
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Enter your 12 or 24-word recovery phrase separated by spaces to restore your wallet addresses.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Recovery Seed Words
              </label>
              <textarea
                rows={4}
                value={restoreInput}
                onChange={(e) => setRestoreInput(e.target.value)}
                placeholder="abandon ability able about above absent absorb abstract absurd abuse access accident..."
                className="w-full bg-slate-950 text-amber-300 font-mono text-xs p-4 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            {restoreStatus && (
              <p
                className={`text-xs p-3 rounded-xl border ${
                  restoreStatus.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}
              >
                {restoreStatus.msg}
              </p>
            )}

            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 px-6 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all"
            >
              Restore Wallet
            </button>
          </form>
        )}

        {activeSection === 'pin' && (
          <div className="space-y-6 max-w-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-400" /> Spending Key Encryption & Security PIN
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Protect outbound spending with a local PIN code or password.
              </p>
            </div>

            {hasPin ? (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center space-x-3 text-emerald-400">
                  <Lock className="w-6 h-6" />
                  <div>
                    <h4 className="font-bold text-sm text-white">Wallet Key Encryption is ENABLED</h4>
                    <p className="text-xs text-slate-400">Transactions require your PIN for authorization.</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemovePin}
                  className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  Remove Security PIN / Encryption
                </button>
              </div>
            ) : (
              <form onSubmit={handleSetPinSubmit} className="space-y-4 bg-slate-950 border border-slate-800 p-6 rounded-2xl">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Set New Security PIN</label>
                  <input
                    type="password"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="Enter 4-8 digits"
                    className="w-full bg-slate-900 text-white font-mono text-sm px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Confirm Security PIN</label>
                  <input
                    type="password"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value)}
                    placeholder="Re-enter PIN"
                    className="w-full bg-slate-900 text-white font-mono text-sm px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 px-6 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all"
                >
                  Encrypt Wallet
                </button>
              </form>
            )}

            {pinStatus && (
              <p
                className={`text-xs p-3 rounded-xl border ${
                  pinStatus.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}
              >
                {pinStatus.msg}
              </p>
            )}
          </div>
        )}

        {activeSection === 'sweep' && (
          <form onSubmit={handleSweepSubmit} className="space-y-6 max-w-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FileKey className="w-5 h-5 text-amber-400" /> Sweep Paper Wallet / Private Key
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Import all funds from a paper wallet or raw WIF private key directly into your active wallet address.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Private Key / WIF
              </label>
              <input
                type="text"
                value={sweepKeyInput}
                onChange={(e) => setSweepKeyInput(e.target.value)}
                placeholder="5K... or L... or Kw..."
                className="w-full bg-slate-950 text-amber-300 font-mono text-xs p-3.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>

            {sweepStatus && (
              <p
                className={`text-xs p-3 rounded-xl border ${
                  sweepStatus.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}
              >
                {sweepStatus.msg}
              </p>
            )}

            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 px-6 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all"
            >
              Sweep Paper Wallet
            </button>
          </form>
        )}

        {activeSection === 'xpub' && (
          <div className="space-y-6 max-w-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Key className="w-5 h-5 text-amber-400" /> Extended Public Key (xpub)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Share your read-only extended public key with accounting services or watch-only apps safely without revealing spending keys.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Derivation Path: <strong className="text-slate-200 font-mono">m/84'/0'/0'</strong></span>
                <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded">Native SegWit (BIP84)</span>
              </div>

              <p className="font-mono text-xs text-amber-300 break-all select-all bg-slate-900 p-3 rounded-xl border border-slate-800">
                {xpub}
              </p>

              <button
                onClick={handleCopyXpub}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 rounded-xl border border-slate-700 text-xs flex items-center justify-center space-x-2 transition-colors"
              >
                {copiedXpub ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedXpub ? 'xpub Copied!' : 'Copy Extended Public Key'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
