import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  BtcUnit,
  Transaction,
  AddressBookEntry,
  ExchangeRate,
  NetworkPeer,
  BlockHeader,
  FeeRates
} from '../types';
import {
  INITIAL_EXCHANGE_RATES,
  INITIAL_ADDRESS_BOOK,
  INITIAL_TRANSACTIONS,
  INITIAL_PEERS,
  INITIAL_BLOCKS
} from '../data/mockData';
import {
  generateBitcoinAddress,
  generateSeedPhrase,
  generateTxHash
} from '../utils/bitcoinUtils';
import { fetchLiveExchangeRates } from '../services/exchangeRateService';

interface WalletContextType {
  walletAddress: string;
  allAddresses: string[];
  xpub: string;
  seedWords: string[];
  unit: BtcUnit;
  fiatCurrency: string;
  exchangeRates: ExchangeRate[];
  activeRate: ExchangeRate;
  transactions: Transaction[];
  addressBook: AddressBookEntry[];
  peers: NetworkPeer[];
  blocks: BlockHeader[];
  isLocked: boolean;
  hasPin: boolean;
  feeRates: FeeRates;
  selectedFeeCategory: 'economic' | 'standard' | 'priority';

  // Stats
  totalBalanceSatoshis: number;
  unconfirmedBalanceSatoshis: number;
  availableBalanceSatoshis: number;

  // Actions
  setUnit: (unit: BtcUnit) => void;
  setFiatCurrency: (code: string) => void;
  setSelectedFeeCategory: (cat: 'economic' | 'standard' | 'priority') => void;
  generateNewAddress: () => string;
  sendCoins: (
    recipientAddress: string,
    amountSatoshis: number,
    feeSatoshis: number,
    label?: string,
    note?: string
  ) => { success: boolean; txid?: string; error?: string };
  addContact: (contact: Omit<AddressBookEntry, 'id' | 'createdAt'>) => void;
  updateContact: (contact: AddressBookEntry) => void;
  deleteContact: (id: string) => void;
  setWalletPin: (newPin: string | null) => void;
  unlockWallet: (pinAttempt: string) => boolean;
  lockWallet: () => void;
  restoreWalletFromSeed: (seedWords: string[]) => boolean;
  sweepPrivateKey: (
    privKey: string,
    targetAddress: string
  ) => { success: boolean; amountSatoshis?: number; txid?: string; error?: string };
  refreshRates: () => Promise<void>;
  resetToDefaults: () => void;
}

const STORAGE_KEY = 'bitcoin_wallet_state_v1';

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize state with default or localStorage
  const [walletAddress, setWalletAddress] = useState<string>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_address`);
    return saved || generateBitcoinAddress('segwit');
  });

  const [allAddresses, setAllAddresses] = useState<string[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_addresses`);
    return saved ? JSON.parse(saved) : [walletAddress];
  });

  const [seedWords, setSeedWords] = useState<string[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_seed`);
    return saved ? JSON.parse(saved) : generateSeedPhrase(12);
  });

  const [unit, setUnitState] = useState<BtcUnit>(() => {
    return (localStorage.getItem(`${STORAGE_KEY}_unit`) as BtcUnit) || 'BTC';
  });

  const [fiatCurrency, setFiatCurrencyState] = useState<string>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_fiat`) || 'USD';
  });

  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>(INITIAL_EXCHANGE_RATES);

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_txs`);
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [addressBook, setAddressBook] = useState<AddressBookEntry[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_contacts`);
    return saved ? JSON.parse(saved) : INITIAL_ADDRESS_BOOK;
  });

  const [pin, setPin] = useState<string | null>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_pin`) || null;
  });

  const [isLocked, setIsLocked] = useState<boolean>(() => {
    return !!localStorage.getItem(`${STORAGE_KEY}_pin`);
  });

  const [selectedFeeCategory, setSelectedFeeCategory] = useState<'economic' | 'standard' | 'priority'>('standard');

  const feeRates: FeeRates = {
    economic: 12,
    standard: 25,
    priority: 48,
  };

  const peers = INITIAL_PEERS;
  const blocks = INITIAL_BLOCKS;
  const xpub = 'xpub661MyMwAqRbcFz3g1S6L782kLdF2GqX482k8Y32402lKd93m82L9a1029kLd83719481a8c82903184910283910842019840192830';

  // Persistence effects
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_address`, walletAddress);
  }, [walletAddress]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_addresses`, JSON.stringify(allAddresses));
  }, [allAddresses]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_seed`, JSON.stringify(seedWords));
  }, [seedWords]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_unit`, unit);
  }, [unit]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_fiat`, fiatCurrency);
  }, [fiatCurrency]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_txs`, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_contacts`, JSON.stringify(addressBook));
  }, [addressBook]);

  useEffect(() => {
    if (pin) {
      localStorage.setItem(`${STORAGE_KEY}_pin`, pin);
    } else {
      localStorage.removeItem(`${STORAGE_KEY}_pin`);
    }
  }, [pin]);

  // Fetch live exchange rates on mount and timer
  const refreshRates = useCallback(async () => {
    const rates = await fetchLiveExchangeRates();
    setExchangeRates(rates);
  }, []);

  useEffect(() => {
    refreshRates();
    const interval = setInterval(refreshRates, 60000);
    return () => clearInterval(interval);
  }, [refreshRates]);

  // Derived balance calculations
  let totalBalanceSatoshis = 0;
  let unconfirmedBalanceSatoshis = 0;

  transactions.forEach((tx) => {
    if (tx.type === 'received') {
      totalBalanceSatoshis += tx.amountSatoshis;
      if (tx.confirmations === 0) {
        unconfirmedBalanceSatoshis += tx.amountSatoshis;
      }
    } else if (tx.type === 'sent') {
      totalBalanceSatoshis -= (tx.amountSatoshis + (tx.feeSatoshis || 0));
    }
  });

  if (totalBalanceSatoshis < 0) totalBalanceSatoshis = 0;
  const availableBalanceSatoshis = Math.max(0, totalBalanceSatoshis - unconfirmedBalanceSatoshis);

  const activeRate = exchangeRates.find((r) => r.code === fiatCurrency) || INITIAL_EXCHANGE_RATES[0];

  const setUnit = (newUnit: BtcUnit) => {
    setUnitState(newUnit);
  };

  const setFiatCurrency = (code: string) => {
    setFiatCurrencyState(code);
  };

  const generateNewAddress = (): string => {
    const newAddr = generateBitcoinAddress('segwit');
    setWalletAddress(newAddr);
    setAllAddresses((prev) => [newAddr, ...prev]);
    return newAddr;
  };

  const sendCoins = (
    recipientAddress: string,
    amountSatoshis: number,
    feeSatoshis: number,
    label?: string,
    note?: string
  ) => {
    const totalRequired = amountSatoshis + feeSatoshis;
    if (totalRequired > availableBalanceSatoshis) {
      return { success: false, error: 'Insufficient funds for this transaction and network fee.' };
    }

    const txid = generateTxHash();
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      txid,
      type: 'sent',
      amountSatoshis,
      address: recipientAddress,
      label: label || 'Outgoing Transfer',
      timestamp: Date.now(),
      confirmations: 0, // Broadcasted pending
      feeSatoshis,
      fiatValueAtTime: (amountSatoshis / 100_000_000) * activeRate.rate,
      fiatCurrency: activeRate.code,
      note,
    };

    setTransactions((prev) => [newTx, ...prev]);

    // Simulate block confirmation after 15 seconds
    setTimeout(() => {
      setTransactions((prev) =>
        prev.map((t) => (t.id === newTx.id ? { ...t, confirmations: 1, blockHeight: 884913 } : t))
      );
    }, 15000);

    return { success: true, txid };
  };

  const addContact = (contact: Omit<AddressBookEntry, 'id' | 'createdAt'>) => {
    const entry: AddressBookEntry = {
      ...contact,
      id: `ab-${Date.now()}`,
      createdAt: Date.now(),
    };
    setAddressBook((prev) => [entry, ...prev]);
  };

  const updateContact = (contact: AddressBookEntry) => {
    setAddressBook((prev) => prev.map((c) => (c.id === contact.id ? contact : c)));
  };

  const deleteContact = (id: string) => {
    setAddressBook((prev) => prev.filter((c) => c.id !== id));
  };

  const setWalletPin = (newPin: string | null) => {
    setPin(newPin);
    if (newPin) {
      setIsLocked(false); // keep unlocked upon setting
    } else {
      setIsLocked(false);
    }
  };

  const unlockWallet = (pinAttempt: string): boolean => {
    if (!pin || pinAttempt === pin) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const lockWallet = () => {
    if (pin) {
      setIsLocked(true);
    }
  };

  const restoreWalletFromSeed = (words: string[]): boolean => {
    if (words.length !== 12 && words.length !== 24) return false;
    setSeedWords(words);
    const restoredAddr = generateBitcoinAddress('segwit');
    setWalletAddress(restoredAddr);
    setAllAddresses([restoredAddr]);
    return true;
  };

  const sweepPrivateKey = (privKey: string, targetAddress: string) => {
    if (!privKey || privKey.trim().length < 30) {
      return { success: false, error: 'Invalid private key / WIF format.' };
    }

    // Simulate paper wallet sweep of 0.05 BTC
    const sweptSatoshis = 5000000; // 0.05 BTC
    const feeSatoshis = 1200;
    const netSatoshis = sweptSatoshis - feeSatoshis;

    const txid = generateTxHash();
    const sweepTx: Transaction = {
      id: `tx-sweep-${Date.now()}`,
      txid,
      type: 'received',
      amountSatoshis: netSatoshis,
      address: targetAddress,
      label: 'Swept Paper Wallet',
      timestamp: Date.now(),
      confirmations: 1,
      blockHeight: 884913,
      feeSatoshis,
      fiatValueAtTime: (netSatoshis / 100_000_000) * activeRate.rate,
      fiatCurrency: activeRate.code,
      note: `Imported via private key sweep (${privKey.substring(0, 6)}...)`,
    };

    setTransactions((prev) => [sweepTx, ...prev]);

    return { success: true, amountSatoshis: netSatoshis, txid };
  };

  const resetToDefaults = () => {
    localStorage.clear();
    setWalletAddress(generateBitcoinAddress('segwit'));
    setSeedWords(generateSeedPhrase(12));
    setTransactions(INITIAL_TRANSACTIONS);
    setAddressBook(INITIAL_ADDRESS_BOOK);
    setPin(null);
    setIsLocked(false);
    setUnitState('BTC');
    setFiatCurrencyState('USD');
  };

  return (
    <WalletContext.Provider
      value={{
        walletAddress,
        allAddresses,
        xpub,
        seedWords,
        unit,
        fiatCurrency,
        exchangeRates,
        activeRate,
        transactions,
        addressBook,
        peers,
        blocks,
        isLocked,
        hasPin: !!pin,
        feeRates,
        selectedFeeCategory,
        totalBalanceSatoshis,
        unconfirmedBalanceSatoshis,
        availableBalanceSatoshis,
        setUnit,
        setFiatCurrency,
        setSelectedFeeCategory,
        generateNewAddress,
        sendCoins,
        addContact,
        updateContact,
        deleteContact,
        setWalletPin,
        unlockWallet,
        lockWallet,
        restoreWalletFromSeed,
        sweepPrivateKey,
        refreshRates,
        resetToDefaults,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
