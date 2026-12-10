import React, { useState } from 'react';
import { WalletProvider, useWallet } from './context/WalletContext';
import { Header } from './components/Header';
import { WalletOverview } from './components/WalletOverview';
import { SendCoinsModal } from './components/SendCoinsModal';
import { RequestCoinsModal } from './components/RequestCoinsModal';
import { TransactionsView } from './components/TransactionsView';
import { ExchangeRatesView } from './components/ExchangeRatesView';
import { AddressBookView } from './components/AddressBookView';
import { NetworkMonitorView } from './components/NetworkMonitorView';
import { WalletToolsModal } from './components/WalletToolsModal';
import { ScanQrModal } from './components/ScanQrModal';
import { GeminiCliView } from './components/GeminiCliView';
import { ActiveTab } from './types';
import { CheckCircle2, Copy, Send, X, ExternalLink } from 'lucide-react';

const MainAppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  // Send prefills
  const [sendPrefillAddress, setSendPrefillAddress] = useState('');
  const [sendPrefillAmountSatoshis, setSendPrefillAmountSatoshis] = useState(0);
  const [sendPrefillLabel, setSendPrefillLabel] = useState('');

  // Modals
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Success Notification Banner
  const [sendSuccessTxid, setSendSuccessTxid] = useState<string | null>(null);
  const [cliInitialCommand, setCliInitialCommand] = useState<string | null>(null);

  const handleInvestigateAddress = (target: string) => {
    setCliInitialCommand(`/investigate ${target}`);
    setActiveTab('cli');
  };

  const { isLocked, hasPin, unlockWallet, lockWallet } = useWallet();

  const handleOpenScanModal = () => {
    setScanModalOpen(true);
  };

  const handleScanSuccess = (scannedAddress: string, amountSatoshis?: number, label?: string) => {
    setSendPrefillAddress(scannedAddress);
    if (amountSatoshis) setSendPrefillAmountSatoshis(amountSatoshis);
    if (label) setSendPrefillLabel(label);
    setActiveTab('send');
  };

  const handleSendToContact = (address: string, label: string) => {
    setSendPrefillAddress(address);
    setSendPrefillLabel(label);
    setSendPrefillAmountSatoshis(0);
    setActiveTab('send');
  };

  const handleSendSuccess = (txid: string) => {
    setSendSuccessTxid(txid);
    setActiveTab('transactions');
  };

  const handleUnlockPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockWallet(pinInput)) {
      setPinModalOpen(false);
      setPinInput('');
      setPinError(null);
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenPinModal={() => setPinModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Transaction Success Banner */}
        {sendSuccessTxid && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <div className="flex items-center space-x-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <h4 className="font-bold text-sm text-white">Transaction Successfully Broadcasted!</h4>
                <p className="text-xs text-emerald-200 font-mono">
                  TxID: {sendSuccessTxid.substring(0, 24)}...
                </p>
              </div>
            </div>
            <button
              onClick={() => setSendSuccessTxid(null)}
              className="text-xs text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Tab Views */}
        {activeTab === 'overview' && (
          <WalletOverview setActiveTab={setActiveTab} onOpenScanModal={handleOpenScanModal} />
        )}

        {activeTab === 'send' && (
          <SendCoinsModal
            initialAddress={sendPrefillAddress}
            initialAmountSatoshis={sendPrefillAmountSatoshis}
            initialLabel={sendPrefillLabel}
            onOpenScanModal={handleOpenScanModal}
            onSuccess={handleSendSuccess}
            onInvestigateAddress={handleInvestigateAddress}
          />
        )}

        {activeTab === 'receive' && <RequestCoinsModal />}

        {activeTab === 'transactions' && <TransactionsView />}

        {activeTab === 'rates' && <ExchangeRatesView />}

        {activeTab === 'addressbook' && <AddressBookView onSendToContact={handleSendToContact} />}

        {activeTab === 'network' && <NetworkMonitorView />}

        {activeTab === 'tools' && <WalletToolsModal />}

        {activeTab === 'cli' && (
          <GeminiCliView
            setActiveTab={setActiveTab}
            initialCommand={cliInitialCommand}
            onConsumeInitialCommand={() => setCliInitialCommand(null)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Bitcoin Wallet Web Application • Ported from Andreas Schildbach's Android Wallet
          </span>
          <span className="font-mono">Network: Mainnet • Protocol v70016</span>
        </div>
      </footer>

      {/* QR Scanner Modal */}
      {scanModalOpen && (
        <ScanQrModal onClose={() => setScanModalOpen(false)} onScanSuccess={handleScanSuccess} />
      )}

      {/* Security PIN Unlock Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-sm w-full space-y-4 shadow-2xl relative">
            <button
              onClick={() => setPinModalOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <h3 className="font-bold text-lg text-white">
                {hasPin ? (isLocked ? 'Unlock Wallet' : 'Wallet Security') : 'Set Security PIN'}
              </h3>
              <p className="text-xs text-slate-400">
                {hasPin ? 'Enter your 4-8 digit security PIN' : 'Encrypted storage for spending authorization'}
              </p>
            </div>

            {hasPin && isLocked ? (
              <form onSubmit={handleUnlockPinSubmit} className="space-y-4">
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter PIN"
                  maxLength={8}
                  autoFocus
                  className="w-full text-center tracking-widest text-xl font-bold bg-slate-950 text-amber-400 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
                />
                {pinError && <p className="text-xs text-rose-400 text-center">{pinError}</p>}
                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 rounded-xl text-xs"
                >
                  Unlock
                </button>
              </form>
            ) : (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-slate-300">
                  {hasPin ? 'Your wallet spending keys are protected with PIN encryption.' : 'No security PIN is currently set.'}
                </p>
                <button
                  onClick={() => {
                    setPinModalOpen(false);
                    setActiveTab('tools');
                  }}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 rounded-xl text-xs"
                >
                  Manage Security PIN in Tools →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <WalletProvider>
      <MainAppContent />
    </WalletProvider>
  );
};

export default App;
