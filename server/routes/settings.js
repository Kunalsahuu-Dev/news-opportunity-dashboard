const express = require('express');
const router = express.Router();
const db = require('../db/database');
const config = require('../config');

// GET /api/settings — Get all settings
router.get('/', (req, res) => {
  try {
    const settings = {
      newsRefreshInterval: db.getSetting('newsRefreshInterval') || '5',
      marketRefreshInterval: db.getSetting('marketRefreshInterval') || '1',
      theme: db.getSetting('theme') || 'dark',
      // Report which integrations are configured (don't expose keys)
      integrations: {
        newsapi: !!config.newsapi.key,
        newsdata: !!config.newsdata.key,
        finnhub: !!config.finnhub.key,
        email: !!config.smtp.email,
        whatsapp: !!config.whatsapp.phoneId,
      },
    };
    res.json({ success: true, data: settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/settings — Update settings
router.put('/', (req, res) => {
  try {
    const { newsRefreshInterval, marketRefreshInterval, theme } = req.body;
    if (newsRefreshInterval) db.setSetting('newsRefreshInterval', newsRefreshInterval);
    if (marketRefreshInterval) db.setSetting('marketRefreshInterval', marketRefreshInterval);
    if (theme) db.setSetting('theme', theme);
    res.json({ success: true, message: 'Settings updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
