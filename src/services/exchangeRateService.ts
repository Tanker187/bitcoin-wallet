import { ExchangeRate } from '../types';
import { INITIAL_EXCHANGE_RATES } from '../data/mockData';

export async function fetchLiveExchangeRates(): Promise<ExchangeRate[]> {
  try {
    const response = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,eur,gbp,jpy,cad,aud,chf,cny,brl,inr&include_24hr_change=true',
      { signal: AbortSignal.timeout(5000) }
    );

    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const data = await response.json();
    const btcData = data.bitcoin;

    if (!btcData) {
      throw new Error('Invalid rate response format');
    }

    return INITIAL_EXCHANGE_RATES.map((currency) => {
      const codeLower = currency.code.toLowerCase();
      const liveRate = btcData[codeLower];
      const liveChange = btcData[`${codeLower}_24h_change`];

      if (liveRate) {
        return {
          ...currency,
          rate: liveRate,
          change24h: liveChange !== undefined ? parseFloat(liveChange.toFixed(2)) : currency.change24h,
        };
      }
      return currency;
    });
  } catch (err) {
    console.warn('Using offline/cached exchange rates:', err);
    return INITIAL_EXCHANGE_RATES;
  }
}
