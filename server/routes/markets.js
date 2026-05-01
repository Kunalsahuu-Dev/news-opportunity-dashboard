const express = require('express');
const router = express.Router();
const marketData = require('../services/marketData');
const db = require('../db/database');

// GET /api/markets/overview — Get current market data
router.get('/overview', async (req, res) => {
  try {
    let data = marketData.getMarketOverview();

    // If no cached data, fetch fresh
    if (!data || data.length === 0) {
      data = await marketData.fetchAllMarkets();
    }

    res.json({ success: true, data: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/markets/refresh — Force refresh market data
router.get('/refresh', async (req, res) => {
  try {
    const data = await marketData.fetchAllMarkets();
    res.json({
      success: true,
      data: data,
      message: `Updated ${data.length} instruments`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/markets/history/:symbol — Get price history for charts
router.get('/history/:symbol', (req, res) => {
  try {
    const { symbol } = req.params;
    const limit = parseInt(req.query.limit) || 30;
    const history = db.getMarketHistory(symbol, limit);
    res.json({ success: true, data: history, symbol: symbol });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
