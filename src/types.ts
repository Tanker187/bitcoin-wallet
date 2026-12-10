export type BtcUnit = 'BTC' | 'mBTC' | 'µBTC';

export interface ExchangeRate {
  code: string;
  name: string;
  rate: number; // BTC price in fiat
  symbol: string;
  change24h?: number;
}

export type TransactionType = 'received' | 'sent' | 'moved';

export type TransactionStatus = 'pending' | 'unconfirmed' | 'confirmed';

export interface Transaction {
  id: string;
  txid: string;
  type: TransactionType;
  amountSatoshis: number; // stored in satoshis for precision
  address: string;
  label?: string;
  timestamp: number; // Unix timestamp ms
  confirmations: number;
  blockHeight?: number;
  feeSatoshis?: number;
  fiatValueAtTime?: number;
  fiatCurrency?: string;
  note?: string;
}

export interface AddressBookEntry {
  id: string;
  label: string;
  address: string;
  createdAt: number;
  notes?: string;
}

export interface NetworkPeer {
  id: string;
  address: string;
  userAgent: string;
  subVer: string;
  services: string[];
  startingHeight: number;
  pingMs: number;
  connectedSeconds: number;
  bytesSent: number;
  bytesReceived: number;
  inbound: boolean;
}

export interface BlockHeader {
  height: number;
  hash: string;
  prevHash: string;
  merkleRoot: string;
  timestamp: number;
  sizeBytes: number;
  txCount: number;
  difficulty: string;
  nonce: number;
  miner: string;
}

export interface FeeRates {
  economic: number; // sat/vB
  standard: number; // sat/vB
  priority: number; // sat/vB
}

export type ActiveTab =
  | 'overview'
  | 'send'
  | 'receive'
  | 'transactions'
  | 'rates'
  | 'addressbook'
  | 'network'
  | 'tools'
  | 'cli';

export interface PaymentRequest {
  address: string;
  amountSatoshis?: number;
  label?: string;
  message?: string;
}

export interface WalletTelemetrySnapshot {
  totalBalanceSatoshis: number;
  availableBalanceSatoshis: number;
  unconfirmedBalanceSatoshis: number;
  unit: BtcUnit;
  fiatCurrency: string;
  activeFiatRate: number;
  hasPin: boolean;
  isLocked: boolean;
  activeAddress: string;
  addressCount: number;
  selectedFeeCategory: 'economic' | 'standard' | 'priority';
  feeRates: FeeRates;
  transactionCount: number;
  unconfirmedTxCount: number;
  addressBookCount: number;
  peerCount: number;
  latestBlockHeight: number;
}

export interface CliRecommendation {
  id: string;
  title: string;
  severity: 'critical' | 'warning' | 'optimization' | 'info' | string;
  rationale: string;
  fixAction: string;
  fixLabel: string;
  fixParamsJson: string;
  status?: 'pending' | 'applied' | 'failed';
  executionResult?: string;
}

export interface CliFixExecution {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: 'applied' | 'failed';
  message: string;
  timestamp: number;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface EvmChainSummary {
  chain: string;
  explorerUrl: string;
  reachable: boolean;
  balanceWei?: string;
  balanceEth?: string;
  txCount?: number;
  isContract?: boolean;
  eip7702Delegate?: string | null;
  ensName?: string | null;
  error?: string;
}

export interface EasAttestationSummary {
  chain: string;
  id: string;
  schemaId: string;
  attester: string;
  recipient: string;
  timeCreated: number;
  revoked: boolean;
  decodedSummary?: string;
  explorerUrl: string;
}

export interface OnChainInvestigationResult {
  query: string;
  detectedEvmAddress: string | null;
  detectedCbId: string | null;
  detectedBtcAddress: string | null;
  isBitcoinCompatible: boolean;
  compatibilityNote: string;
  ensResolution: {
    address?: string | null;
    name?: string | null;
    displayName?: string | null;
    avatar?: string | null;
    source?: string;
  } | null;
  evmChains: EvmChainSummary[];
  easAttestations: EasAttestationSummary[];
  btcMempool: {
    reachable: boolean;
    fundedTxCount?: number;
    spentTxCount?: number;
    balanceSatoshis?: number;
    error?: string;
  } | null;
  checkedAt: string;
}

