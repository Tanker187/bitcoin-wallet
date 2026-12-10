import React, { useState } from 'react';
import {
  TrendingUp,
  Search,
  Calculator,
  RefreshCw,
  ArrowRightLeft,
  Globe,
  TrendingDown
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BtcUnit } from '../types';
import { SATOSHIS_PER_BTC, satoshisToUnit, unitToSatoshis } from '../utils/bitcoinUtils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export const ExchangeRatesView: React.FC = () => {
  const { exchangeRates, fiatCurrency, setFiatCurrency, unit, refreshRates } = useWallet();

  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chartRange, setChartRange] = useState<'24h' | '7d' | '30d'>('7d');

  // Calculator State
  const [calcBtcInput, setCalcBtcInput] = useState('1');
  const [calcFiatInput, setCalcFiatInput] = useState('');
  const [calcSelectedFiat, setCalcSelectedFiat] = useState(fiatCurrency);
  const [calcUnit, setCalcUnit] = useState<BtcUnit>('BTC');

  const selectedRateObj = exchangeRates.find((r) => r.code === calcSelectedFiat) || exchangeRates[0];

  const handleBtcChange = (val: string) => {
    setCalcBtcInput(val);
    const num = parseFloat(val) || 0;
    const sats = unitToSatoshis(num, calcUnit);
    const btc = sats / SATOSHIS_PER_BTC;
    const fiatVal = btc * selectedRateObj.rate;
    setCalcFiatInput(fiatVal > 0 ? fiatVal.toFixed(2) : '');
  };

  const handleFiatChange = (val: string) => {
    setCalcFiatInput(val);
    const fiatVal = parseFloat(val) || 0;
    if (selectedRateObj.rate > 0) {
      const btc = fiatVal / selectedRateObj.rate;
      const sats = Math.round(btc * SATOSHIS_PER_BTC);
      const unitVal = satoshisToUnit(sats, calcUnit);
      setCalcBtcInput(unitVal > 0 ? unitVal.toString() : '');
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshRates();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  const filteredRates = exchangeRates.filter(
    (r) =>
      r.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Chart Mock Historical Data Points
  const mockChartData = [
    { time: 'Day 1', price: 91200 },
    { time: 'Day 2', price: 92400 },
    { time: 'Day 3', price: 90800 },
    { time: 'Day 4', price: 93500 },
    { time: 'Day 5', price: 92900 },
    { time: 'Day 6', price: 94800 },
    { time: 'Today', price: 95420.5 },
  ];

  return (
    <div className="space-y-6">
      {/* Price Chart Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" /> Bitcoin Price Index
              </h2>
              <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                +3.42% (24h)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Live rates sourced from global exchange APIs</p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRefresh}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition-colors"
              title="Refresh Live Rates"
            >
              <RefreshCw className={`w-4 h-4 text-amber-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Recharts Chart */}
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mockChartData}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f2a900" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f2a900" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis domain={['auto', 'auto']} stroke="#64748b" fontSize={11} tickLine={false} hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#fff',
                }}
                formatter={(val: number) => [`$${val.toLocaleString()} USD`, 'BTC Price']}
              />
              <Area type="monotone" dataKey="price" stroke="#f2a900" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPrice)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Currency Converter Tool */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
        <div className="border-b border-slate-800 pb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-amber-400" /> Currency Calculator & Converter
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Instant conversion between Bitcoin units and fiat currencies</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          {/* BTC Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Bitcoin Amount</label>
            <div className="relative flex items-center">
              <input
                type="number"
                step="any"
                value={calcBtcInput}
                onChange={(e) => handleBtcChange(e.target.value)}
                placeholder="1.00"
                className="w-full bg-slate-950 text-white font-mono text-base pl-3.5 pr-28 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
              />
              <select
                value={calcUnit}
                onChange={(e) => {
                  setCalcUnit(e.target.value as BtcUnit);
                  handleBtcChange(calcBtcInput);
                }}
                className="absolute right-2 bg-slate-800 text-slate-200 text-xs font-bold px-2 py-1.5 rounded-lg border border-slate-700 focus:outline-none"
              >
                <option value="BTC">BTC</option>
                <option value="mBTC">mBTC</option>
                <option value="µBTC">µBTC</option>
              </select>
            </div>
          </div>

          {/* Fiat Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Fiat Equivalent</label>
            <div className="relative flex items-center">
              <input
                type="number"
                step="any"
                value={calcFiatInput || (selectedRateObj.rate * (parseFloat(calcBtcInput) || 0)).toFixed(2)}
                onChange={(e) => handleFiatChange(e.target.value)}
                placeholder="0.00"
                className="w-full bg-slate-950 text-white font-mono text-base pl-3.5 pr-28 py-3 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
              />
              <select
                value={calcSelectedFiat}
                onChange={(e) => {
                  setCalcSelectedFiat(e.target.value);
                  handleBtcChange(calcBtcInput);
                }}
                className="absolute right-2 bg-slate-800 text-slate-200 text-xs font-bold px-2 py-1.5 rounded-lg border border-slate-700 focus:outline-none"
              >
                {exchangeRates.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code} ({r.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Exchange Rates List Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" /> All Exchange Rates
          </h3>

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search currency..."
              className="w-full bg-slate-950 text-white text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {filteredRates.map((r) => (
            <button
              key={r.code}
              onClick={() => setFiatCurrency(r.code)}
              className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                fiatCurrency === r.code
                  ? 'bg-amber-500/10 border-amber-500/40 shadow-lg'
                  : 'bg-slate-950/60 hover:bg-slate-800/60 border-slate-800/80'
              }`}
            >
              <div>
                <span className="font-bold text-sm text-white block">{r.name}</span>
                <span className="text-xs text-slate-400 font-mono block uppercase">{r.code}</span>
              </div>

              <div className="text-right">
                <span className="font-bold text-sm text-amber-300 block">
                  {r.symbol}
                  {r.rate.toLocaleString()}
                </span>
                {r.change24h !== undefined && (
                  <span
                    className={`text-[10px] font-bold flex items-center justify-end gap-0.5 ${
                      r.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {r.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {r.change24h >= 0 ? '+' : ''}
                    {r.change24h}%
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
