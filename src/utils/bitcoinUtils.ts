import { BtcUnit } from '../types';

export const SATOSHIS_PER_BTC = 100_000_000;
export const SATOSHIS_PER_MBTC = 100_000;
export const SATOSHIS_PER_UBTC = 100;

export function satoshisToUnit(satoshis: number, unit: BtcUnit): number {
  switch (unit) {
    case 'BTC':
      return satoshis / SATOSHIS_PER_BTC;
    case 'mBTC':
      return satoshis / SATOSHIS_PER_MBTC;
    case 'µBTC':
      return satoshis / SATOSHIS_PER_UBTC;
  }
}

export function unitToSatoshis(amount: number, unit: BtcUnit): number {
  switch (unit) {
    case 'BTC':
      return Math.round(amount * SATOSHIS_PER_BTC);
    case 'mBTC':
      return Math.round(amount * SATOSHIS_PER_MBTC);
    case 'µBTC':
      return Math.round(amount * SATOSHIS_PER_UBTC);
  }
}

export function formatBtcAmount(satoshis: number, unit: BtcUnit = 'BTC', includeSymbol = true): string {
  const val = satoshisToUnit(satoshis, unit);
  let formatted: string;

  if (unit === 'BTC') {
    formatted = val.toLocaleString('en-US', { minimumFractionDigits: 8, maximumFractionDigits: 8 });
  } else if (unit === 'mBTC') {
    formatted = val.toLocaleString('en-US', { minimumFractionDigits: 5, maximumFractionDigits: 5 });
  } else {
    formatted = val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  return includeSymbol ? `${formatted} ${unit}` : formatted;
}

export function formatFiatAmount(satoshis: number, btcFiatRate: number, currencyCode = 'USD', symbol = '$'): string {
  if (!btcFiatRate || isNaN(btcFiatRate)) return `${symbol}0.00`;
  const btc = satoshis / SATOSHIS_PER_BTC;
  const fiatVal = btc * btcFiatRate;
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(fiatVal);
}

export function isValidBitcoinAddress(address: string): boolean {
  if (!address) return false;
  const trimmed = address.trim();
  // Legacy mainnet (1...), P2SH mainnet (3...), Bech32 segwit (bc1q...), Taproot (bc1p...)
  // Also support testnet addresses (tb1..., 2..., m..., n...)
  const mainnetLegacy = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
  const mainnetBech32 = /^bc1[a-z0-9]{8,87}$/i;
  const testnetLegacy = /^[m2n][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
  const testnetBech32 = /^tb1[a-z0-9]{8,87}$/i;

  return mainnetLegacy.test(trimmed) || mainnetBech32.test(trimmed) || testnetLegacy.test(trimmed) || testnetBech32.test(trimmed);
}

export interface ExternalChainDetection {
  kind: 'evm' | 'cbid' | 'ens';
  value: string;
  warning: string;
}

export function detectExternalChainIdentifier(input: string): ExternalChainDetection | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
    return {
      kind: 'evm',
      value: trimmed,
      warning:
        'Detected an EVM / Ethereum / Base address (0x...). This is incompatible with Bitcoin Mainnet UTXO transfers.',
    };
  }
  if (/^[a-zA-Z0-9._-]+\.cb\.id$/i.test(trimmed)) {
    return {
      kind: 'cbid',
      value: trimmed,
      warning:
        'Detected a Coinbase Web3 username (.cb.id). This resolves to an EVM address, not a Bitcoin address.',
    };
  }
  if (/^[a-zA-Z0-9._-]+\.(?:eth|base\.eth)$/i.test(trimmed)) {
    return {
      kind: 'ens',
      value: trimmed,
      warning:
        'Detected an ENS domain (.eth). Resolve or investigate in Gemini CLI before attempting any cross-chain transfer.',
    };
  }
  return null;
}

export interface ParsedBitcoinUri {
  address: string;
  amountSatoshis?: number;
  label?: string;
  message?: string;
}

export function parseBitcoinUri(uriString: string): ParsedBitcoinUri | null {
  if (!uriString) return null;
  const trimmed = uriString.trim();

  let cleanUri = trimmed;
  if (cleanUri.toLowerCase().startsWith('bitcoin:')) {
    cleanUri = cleanUri.substring(8);
  }

  const [addressPart, queryString] = cleanUri.split('?');
  const address = addressPart.trim();

  const result: ParsedBitcoinUri = { address };

  if (queryString) {
    const params = new URLSearchParams(queryString);
    if (params.has('amount')) {
      const btcAmount = parseFloat(params.get('amount') || '0');
      if (!isNaN(btcAmount) && btcAmount > 0) {
        result.amountSatoshis = Math.round(btcAmount * SATOSHIS_PER_BTC);
      }
    }
    if (params.has('label')) {
      result.label = decodeURIComponent(params.get('label') || '');
    }
    if (params.has('message')) {
      result.message = decodeURIComponent(params.get('message') || '');
    }
  }

  return result;
}

export function createBitcoinUri(address: string, satoshis?: number, label?: string, message?: string): string {
  let uri = `bitcoin:${address}`;
  const params: string[] = [];

  if (satoshis && satoshis > 0) {
    const btc = satoshis / SATOSHIS_PER_BTC;
    params.push(`amount=${btc.toFixed(8)}`);
  }
  if (label) {
    params.push(`label=${encodeURIComponent(label)}`);
  }
  if (message) {
    params.push(`message=${encodeURIComponent(message)}`);
  }

  if (params.length > 0) {
    uri += `?${params.join('&')}`;
  }

  return uri;
}

const BIP39_WORDS = [
  "abandon", "ability", "able", "about", "above", "absent", "absorb", "abstract", "absurd", "abuse", "access", "accident",
  "account", "accuse", "achieve", "acid", "acoustic", "acquire", "across", "act", "action", "actor", "actress", "actual",
  "adapt", "add", "addict", "address", "adjust", "admit", "adult", "advance", "advice", "aerobic", "afford", "afraid",
  "again", "age", "agent", "agree", "ahead", "aim", "air", "airport", "aisle", "alarm", "album", "alcohol", "alert",
  "alien", "all", "alley", "allow", "almost", "alone", "alpha", "already", "also", "alter", "always", "amateur", "amazing",
  "among", "amount", "amused", "analyst", "anchor", "ancient", "anger", "angle", "angry", "animal", "ankle", "announce",
  "annual", "another", "answer", "antenna", "antique", "anxiety", "any", "apart", "apology", "appear", "apple", "approve",
  "april", "arch", "arctic", "area", "arena", "argue", "arm", "armed", "armor", "army", "around", "arrange", "arrest"
];

export function generateSeedPhrase(length = 12): string[] {
  const words: string[] = [];
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * BIP39_WORDS.length);
    words.push(BIP39_WORDS[idx]);
  }
  return words;
}

export function generateBitcoinAddress(type: 'segwit' | 'legacy' | 'taproot' = 'segwit'): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let randomHash = '';
  for (let i = 0; i < 32; i++) {
    randomHash += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  if (type === 'legacy') {
    return `1${randomHash.substring(0, 33)}`;
  } else if (type === 'taproot') {
    return `bc1p${randomHash.toLowerCase()}${randomHash.substring(0, 10).toLowerCase()}`;
  } else {
    return `bc1q${randomHash.toLowerCase()}${randomHash.substring(0, 8).toLowerCase()}`;
  }
}

export function generateTxHash(): string {
  const hexChars = '0123456789abcdef';
  let hash = '';
  for (let i = 0; i < 64; i++) {
    hash += hexChars.charAt(Math.floor(Math.random() * hexChars.length));
  }
  return hash;
}

export function estimateTxSize(inputCount = 2, outputCount = 2): number {
  // Approximate vBytes for Native SegWit (P2WPKH)
  return Math.ceil(inputCount * 68 + outputCount * 31 + 10.5);
}
