const axios = require('axios');
const config = require('../config');
const db = require('../db/database');

// In-memory cache for market data
let marketCache = {
  data: [],
  lastUpdated: 0,
};

/**
 * Fetch quote from Finnhub API
 */
async function fetchQuote(symbol) {
  if (!config.finnhub.key) return null;

  try {
    const response = await axios.get(`${config.finnhub.baseUrl}/quote`, {
      params: {
        symbol: symbol,
        token: config.finnhub.key,
      },
      timeout: 5000,
    });

    const data = response.data;
    if (!data || data.c === 0) return null;

    return {
      symbol: symbol,
      price: data.c,       // Current price
      change: data.d,      // Change
      change_percent: data.dp, // Change percent
      high: data.h,        // High
      low: data.l,         // Low
      open: data.o,        // Open
      prev_close: data.pc, // Previous close
    };
  } catch (err) {
    console.warn(`⚠️  Finnhub quote failed for ${symbol}: ${err.message}`);
    return null;
  }
}

/**
 * Generate simulated market data for demo mode (when no API key)
 */
function generateDemoData() {
  const instruments = config.marketInstruments;
  const now = Date.now();

  return instruments.map((inst) => {
    // Base prices for demo
    const basePrices = {
      'SPY': 540, 'QQQ': 470, 'AAPL': 195, 'GOOGL': 175,
      'MSFT': 420, 'TSLA': 245,
      'BINANCE:BTCUSDT': 97500, 'BINANCE:ETHUSDT': 3200,
    };

    const basePrice = basePrices[inst.symbol] || 100;
    const volatility = inst.type === 'crypto' ? 0.03 : 0.01;
    const randomChange = (Math.random() - 0.5) * 2 * volatility * basePrice;

    // Use cached previous price if available, or base
    const cached = marketCache.data.find((m) => m.symbol === inst.symbol);
    const prevPrice = cached ? cached.price : basePrice;
    const price = Math.max(1, prevPrice + (Math.random() - 0.48) * volatility * prevPrice);
    const change = price - (cached ? cached.price - cached.change : basePrice);
    const changePercent = ((change / (price - change)) * 100);

    return {
      symbol: inst.symbol,
      name: inst.name,
      type: inst.type,
      price: parseFloat(price.toFixed(2)),
      change: parseFloat(change.toFixed(2)),
      change_percent: parseFloat(changePercent.toFixed(2)),
      high: parseFloat((price * 1.01).toFixed(2)),
      low: parseFloat((price * 0.99).toFixed(2)),
      volume: Math.floor(Math.random() * 50000000) + 1000000,
      timestamp: new Date().toISOString(),
    };
  });
}

/**
 * Fetch all market data (real or demo)
 */
async function fetchAllMarkets() {
  const hasApiKey = !!config.finnhub.key;

  let data = [];

  if (hasApiKey) {
    // Fetch real data from Finnhub
    const promises = config.marketInstruments.map(async (inst) => {
      const quote = await fetchQuote(inst.symbol);
      if (quote) {
        return {
          ...quote,
          name: inst.name,
          type: inst.type,
          timestamp: new Date().toISOString(),
        };
      }
      return null;
    });

    const results = await Promise.allSettled(promises);
    data = results
      .filter((r) => r.status === 'fulfilled' && r.value)
      .map((r) => r.value);
  }

  // If no real data, use demo
  if (data.length === 0) {
    data = generateDemoData();
  }

  // Store snapshots in DB
  data.forEach((snapshot) => {
    db.insertMarketSnapshot(snapshot);
  });
  db.saveDatabase();

  // Update cache
  marketCache = {
    data: data,
    lastUpdated: Date.now(),
  };

  return data;
}

/**
 * Get current market data (from cache if fresh)
 */
function getMarketOverview() {
  const cacheTTL = 30 * 1000; // 30 seconds
  if (Date.now() - marketCache.lastUpdated < cacheTTL && marketCache.data.length > 0) {
    return marketCache.data;
  }
  // Return DB data if cache is stale
  const dbData = db.getLatestMarketData();
  return dbData.length > 0 ? dbData : marketCache.data;
}

/**
 * Get price history for charts
 */
function getHistory(symbol, limit = 30) {
  return db.getMarketHistory(symbol, limit);
}

module.exports = { fetchQuote, fetchAllMarkets, getMarketOverview, getHistory, generateDemoData };
