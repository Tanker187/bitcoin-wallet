import { Transaction, AddressBookEntry, NetworkPeer, BlockHeader, ExchangeRate } from '../types';

export const INITIAL_EXCHANGE_RATES: ExchangeRate[] = [
  { code: 'USD', name: 'US Dollar', rate: 95420.50, symbol: '$', change24h: 3.42 },
  { code: 'EUR', name: 'Euro', rate: 88150.20, symbol: '€', change24h: 2.85 },
  { code: 'GBP', name: 'British Pound', rate: 74900.80, symbol: '£', change24h: 3.10 },
  { code: 'JPY', name: 'Japanese Yen', rate: 14680000.00, symbol: '¥', change24h: 4.12 },
  { code: 'CAD', name: 'Canadian Dollar', rate: 132400.00, symbol: 'CA$', change24h: 2.95 },
  { code: 'AUD', name: 'Australian Dollar', rate: 146100.00, symbol: 'A$', change24h: 3.20 },
  { code: 'CHF', name: 'Swiss Franc', rate: 84200.00, symbol: 'CHF ', change24h: 2.65 },
  { code: 'CNY', name: 'Chinese Yuan', rate: 689000.00, symbol: '¥', change24h: 3.05 },
  { code: 'BRL', name: 'Brazilian Real', rate: 541000.00, symbol: 'R$', change24h: 4.50 },
  { code: 'INR', name: 'Indian Rupee', rate: 8050000.00, symbol: '₹', change24h: 3.30 },
];

export const INITIAL_ADDRESS_BOOK: AddressBookEntry[] = [
  {
    id: 'ab-1',
    label: 'Alice Miller (Personal)',
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    createdAt: Date.now() - 86400000 * 14,
    notes: 'Primary personal wallet for recurring payments'
  },
  {
    id: 'ab-2',
    label: 'Bob Smith (Cold Storage)',
    address: 'bc1qz8n704a2m90g9s7tknf652x7kpqe0p6q38w4y2',
    createdAt: Date.now() - 86400000 * 30,
    notes: 'Hardware wallet backup address'
  },
  {
    id: 'ab-3',
    label: 'BitRefill Merchant',
    address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
    createdAt: Date.now() - 86400000 * 5,
    notes: 'Gift cards and phone top-up merchant'
  },
  {
    id: 'ab-4',
    label: 'Satoshi Square Peer',
    address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    createdAt: Date.now() - 86400000 * 60,
    notes: 'Genesis wallet node contact'
  }
];

const now = Date.now();
const hour = 3600 * 1000;
const day = 24 * hour;

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    txid: 'e92f1b8a329d4c7f0b83e1c9402e5a7d6c8b9a01f2e3d4c5b6a7b8c9d0e1f2a3',
    type: 'received',
    amountSatoshis: 7500000, // 0.075 BTC
    address: 'bc1q9v8t6s5r4q3p2o1n0m9l8k7j6i5h4g3f2e1d0c',
    label: 'Salary Payout - Aug 2026',
    timestamp: now - 3 * hour,
    confirmations: 12,
    blockHeight: 884910,
    feeSatoshis: 1450,
    fiatValueAtTime: 7156.54,
    fiatCurrency: 'USD',
    note: 'Monthly development retainer fee'
  },
  {
    id: 'tx-2',
    txid: 'a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e',
    type: 'sent',
    amountSatoshis: 1250000, // 0.0125 BTC
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    label: 'Alice Miller (Personal)',
    timestamp: now - 18 * hour,
    confirmations: 94,
    blockHeight: 884898,
    feeSatoshis: 820,
    fiatValueAtTime: 1192.75,
    fiatCurrency: 'USD',
    note: 'Dinner split'
  },
  {
    id: 'tx-3',
    txid: 'f9e8d7c6b5a4039281726354433221100ffeeddccbbaa9988776655443322110',
    type: 'received',
    amountSatoshis: 120000000, // 1.20 BTC
    address: 'bc1q4k2u8v0x9y1z2a3b4c5d6e7f8g9h0i1j2k3l4m',
    label: 'Mining Pool Distribution',
    timestamp: now - 2 * day,
    confirmations: 288,
    blockHeight: 884820,
    feeSatoshis: 2100,
    fiatValueAtTime: 114504.60,
    fiatCurrency: 'USD',
    note: 'Weekly stratum reward'
  },
  {
    id: 'tx-4',
    txid: '3c2b1a0f9e8d7c6b5a4039281726354433221100ffeeddccbbaa998877665544',
    type: 'sent',
    amountSatoshis: 350000, // 0.0035 BTC
    address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
    label: 'BitRefill Merchant',
    timestamp: now - 4 * day,
    confirmations: 560,
    blockHeight: 884680,
    feeSatoshis: 650,
    fiatValueAtTime: 333.97,
    fiatCurrency: 'USD',
    note: 'e-Gift Card purchase'
  },
  {
    id: 'tx-5',
    txid: '8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b',
    type: 'received',
    amountSatoshis: 1500000, // 0.015 BTC
    address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    label: 'Satoshi Square Peer',
    timestamp: now - 7 * day,
    confirmations: 1008,
    blockHeight: 884400,
    feeSatoshis: 1100,
    fiatValueAtTime: 1431.30,
    fiatCurrency: 'USD',
    note: 'Peer to peer swap test'
  }
];

export const INITIAL_PEERS: NetworkPeer[] = [
  {
    id: 'peer-1',
    address: '172.105.101.12:8333',
    userAgent: '/Satoshi:26.0.0/',
    subVer: '260000',
    services: ['NODE_NETWORK', 'NODE_WITNESS', 'NODE_BLOOM'],
    startingHeight: 884912,
    pingMs: 24,
    connectedSeconds: 14200,
    bytesSent: 4892010,
    bytesReceived: 18920400,
    inbound: false
  },
  {
    id: 'peer-2',
    address: '45.76.182.90:8333',
    userAgent: '/Satoshi:27.1.0/',
    subVer: '270100',
    services: ['NODE_NETWORK', 'NODE_WITNESS', 'NODE_NETWORK_LIMITED'],
    startingHeight: 884912,
    pingMs: 42,
    connectedSeconds: 8400,
    bytesSent: 1205000,
    bytesReceived: 9812000,
    inbound: true
  },
  {
    id: 'peer-3',
    address: '198.51.100.45:8333',
    userAgent: '/Knots:25.1.0/',
    subVer: '250100',
    services: ['NODE_NETWORK', 'NODE_WITNESS', 'NODE_COMPACT_FILTERS'],
    startingHeight: 884911,
    pingMs: 65,
    connectedSeconds: 29100,
    bytesSent: 12400900,
    bytesReceived: 45100200,
    inbound: false
  },
  {
    id: 'peer-4',
    address: '104.244.76.20:8333',
    userAgent: '/Satoshi:26.0.0/',
    subVer: '260000',
    services: ['NODE_NETWORK', 'NODE_WITNESS'],
    startingHeight: 884912,
    pingMs: 18,
    connectedSeconds: 3600,
    bytesSent: 820100,
    bytesReceived: 3410900,
    inbound: true
  },
  {
    id: 'peer-5',
    address: '185.220.101.5:8333',
    userAgent: '/btcd:0.23.4/',
    subVer: '230400',
    services: ['NODE_NETWORK', 'NODE_WITNESS'],
    startingHeight: 884910,
    pingMs: 88,
    connectedSeconds: 52000,
    bytesSent: 28910000,
    bytesReceived: 92401000,
    inbound: false
  }
];

export const INITIAL_BLOCKS: BlockHeader[] = [
  {
    height: 884912,
    hash: '000000000000000000021b4f2c9e7a8b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f',
    prevHash: '00000000000000000003a812b109e24f3586d112c8b091f1a23456789abcdef0',
    merkleRoot: '7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e',
    timestamp: now - 8 * 60 * 1000,
    sizeBytes: 1584920,
    txCount: 3412,
    difficulty: '84.18 T',
    nonce: 281940182,
    miner: 'Foundry USA'
  },
  {
    height: 884911,
    hash: '00000000000000000003a812b109e24f3586d112c8b091f1a23456789abcdef0',
    prevHash: '00000000000000000001f92841209e84b71239f9823412098d12340912345678',
    merkleRoot: '1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b',
    timestamp: now - 22 * 60 * 1000,
    sizeBytes: 1621040,
    txCount: 3890,
    difficulty: '84.18 T',
    nonce: 194820194,
    miner: 'AntPool'
  },
  {
    height: 884910,
    hash: '00000000000000000001f92841209e84b71239f9823412098d12340912345678',
    prevHash: '000000000000000000049f120491823901f190238f9012398d12039182390123',
    merkleRoot: '5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a',
    timestamp: now - 35 * 60 * 1000,
    sizeBytes: 1492000,
    txCount: 2950,
    difficulty: '84.18 T',
    nonce: 819204812,
    miner: 'F2Pool'
  },
  {
    height: 884909,
    hash: '000000000000000000049f120491823901f190238f9012398d12039182390123',
    prevHash: '0000000000000000000281920491820391823910823901823901283910283910',
    merkleRoot: '9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c',
    timestamp: now - 48 * 60 * 1000,
    sizeBytes: 1540100,
    txCount: 3120,
    difficulty: '84.18 T',
    nonce: 492019481,
    miner: 'ViaBTC'
  }
];
