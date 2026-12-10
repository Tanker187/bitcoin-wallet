import React, { useState } from 'react';
import {
  Wallet,
  Send,
  QrCode,
  History,
  TrendingUp,
  Contact,
  Activity,
  Shield,
  Lock,
  Unlock,
  ChevronDown,
  Menu,
  X,
  Wrench,
  Globe,
  Terminal
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { ActiveTab, BtcUnit } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenPinModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, onOpenPinModal }) => {
  const {
    unit,
    setUnit,
    fiatCurrency,
    setFiatCurrency,
    exchangeRates,
    isLocked,
    hasPin,
    lockWallet,
    blocks
  } = useWallet();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [unitDropdownOpen, setUnitDropdownOpen] = useState(false);

  const latestBlockHeight = blocks.length > 0 ? blocks[0].height : 884912;

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Wallet', icon: <Wallet className="w-4 h-4" /> },
    { id: 'send', label: 'Send', icon: <Send className="w-4 h-4" /> },
    { id: 'receive', label: 'Receive', icon: <QrCode className="w-4 h-4" /> },
    { id: 'transactions', label: 'History', icon: <History className="w-4 h-4" /> },
    { id: 'rates', label: 'Rates', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'addressbook', label: 'Contacts', icon: <Contact className="w-4 h-4" /> },
    { id: 'network', label: 'Network', icon: <Activity className="w-4 h-4" /> },
    { id: 'tools', label: 'Tools', icon: <Wrench className="w-4 h-4" /> },
    { id: 'cli', label: 'Gemini CLI', icon: <Terminal className="w-4 h-4 text-amber-400" /> },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 backdrop-blur-md bg-opacity-95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Network Status */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20 font-black text-xl">
              ₿
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-white tracking-tight">Bitcoin Wallet</span>
                <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full font-medium hidden sm:inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Synced • #{latestBlockHeight}
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">de.schildbach.wallet • Bitcoin Mainnet</p>
            </div>
          </div>

          {/* Desktop Right Controls (Unit, Currency, Lock/Security) */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Unit Selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setUnitDropdownOpen(!unitDropdownOpen);
                  setCurrencyDropdownOpen(false);
                }}
                className="flex items-center space-x-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                title="Change Bitcoin Unit"
              >
                <span>Unit: {unit}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {unitDropdownOpen && (
                <div className="absolute right-0 mt-2 w-32 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  {(['BTC', 'mBTC', 'µBTC'] as BtcUnit[]).map((u) => (
                    <button
                      key={u}
                      onClick={() => {
                        setUnit(u);
                        setUnitDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs font-medium flex items-center justify-between ${
                        unit === u ? 'bg-amber-500/10 text-amber-400' : 'text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span>{u}</span>
                      {unit === u && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Currency Selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setCurrencyDropdownOpen(!currencyDropdownOpen);
                  setUnitDropdownOpen(false);
                }}
                className="flex items-center space-x-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg transition-colors"
                title="Change Fiat Currency"
              >
                <Globe className="w-3.5 h-3.5 text-amber-400" />
                <span>{fiatCurrency}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {currencyDropdownOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl py-1 z-50 max-h-60 overflow-y-auto">
                  {exchangeRates.map((rate) => (
                    <button
                      key={rate.code}
                      onClick={() => {
                        setFiatCurrency(rate.code);
                        setCurrencyDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs font-medium flex items-center justify-between ${
                        fiatCurrency === rate.code ? 'bg-amber-500/10 text-amber-400' : 'text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span>
                        {rate.code} ({rate.symbol})
                      </span>
                      <span className="text-[10px] text-slate-400">${rate.rate.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lock / Security Button */}
            <button
              onClick={() => {
                if (hasPin) {
                  if (isLocked) {
                    onOpenPinModal();
                  } else {
                    lockWallet();
                  }
                } else {
                  onOpenPinModal(); // Set PIN
                }
              }}
              className={`flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                isLocked
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                  : hasPin
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {isLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Locked</span>
                </>
              ) : hasPin ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Protected</span>
                </>
              ) : (
                <>
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>Set PIN</span>
                </>
              )}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex space-x-1 overflow-x-auto pb-px border-t border-slate-800/80 pt-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                activeTab === item.id
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-6 space-y-4">
          <div className="grid grid-cols-2 gap-2 pt-2 border-b border-slate-800 pb-4">
            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as BtcUnit)}
                className="w-full mt-1 bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
              >
                <option value="BTC">BTC</option>
                <option value="mBTC">mBTC</option>
                <option value="µBTC">µBTC (bits)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Currency</label>
              <select
                value={fiatCurrency}
                onChange={(e) => setFiatCurrency(e.target.value)}
                className="w-full mt-1 bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
              >
                {exchangeRates.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code} ({r.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center space-x-2 px-3 py-2.5 rounded-lg text-xs font-semibold ${
                  activeTab === item.id
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                if (hasPin) {
                  if (isLocked) onOpenPinModal();
                  else lockWallet();
                } else {
                  onOpenPinModal();
                }
              }}
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-800 text-xs font-semibold rounded-lg text-slate-200 border border-slate-700"
            >
              {isLocked ? <Lock className="w-4 h-4 text-rose-400" /> : <Shield className="w-4 h-4 text-amber-400" />}
              <span>{isLocked ? 'Unlock Wallet' : hasPin ? 'Lock Wallet' : 'Set Security PIN'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
