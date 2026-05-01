const express = require('express');
const router = express.Router();
const emailService = require('../services/emailService');
const whatsappService = require('../services/whatsappService');
const db = require('../db/database');

// GET /api/alerts/configs — Get all alert configurations
router.get('/configs', (req, res) => {
  try {
    const configs = db.getAlertConfigs();
    res.json({ success: true, data: configs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/alerts/configure — Create or update an alert config
router.post('/configure', (req, res) => {
  try {
    const { id, channel, recipient, categories, frequency, enabled } = req.body;

    if (!channel || !recipient) {
      return res.status(400).json({ success: false, error: 'channel and recipient are required' });
    }

    if (!['email', 'whatsapp'].includes(channel)) {
      return res.status(400).json({ success: false, error: 'channel must be "email" or "whatsapp"' });
    }

    db.upsertAlertConfig({
      id: id || null,
      channel,
      recipient,
      categories: categories || 'all',
      frequency: frequency || 'daily',
      enabled: enabled !== undefined ? enabled : true,
    });

    res.json({ success: true, message: 'Alert configured successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/alerts/:id — Delete an alert config
router.delete('/:id', (req, res) => {
  try {
    db.deleteAlertConfig(parseInt(req.params.id));
    res.json({ success: true, message: 'Alert deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/alerts/test — Send a test alert
router.post('/test', async (req, res) => {
  try {
    const { channel, recipient } = req.body;

    if (!channel || !recipient) {
      return res.status(400).json({ success: false, error: 'channel and recipient are required' });
    }

    let result;
    if (channel === 'email') {
      result = await emailService.sendTest(recipient);
    } else if (channel === 'whatsapp') {
      result = await whatsappService.sendTest(recipient);
    } else {
      return res.status(400).json({ success: false, error: 'Invalid channel' });
    }

    if (result.success) {
      db.insertAlertHistory({
        channel,
        recipient,
        subject: 'Test alert',
        articles_count: 0,
        status: 'sent',
      });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/alerts/send-now — Force send a digest now
router.post('/send-now', async (req, res) => {
  try {
    const { channel, recipient, categories } = req.body;

    if (!channel || !recipient) {
      return res.status(400).json({ success: false, error: 'channel and recipient are required' });
    }

    const cats = categories ? categories.split(',') : ['world_news', 'markets', 'ai', 'startups'];
    let articles = [];
    for (const cat of cats) {
      const catArticles = db.getArticles(cat.trim(), 5);
      articles.push(...catArticles);
    }

    if (articles.length === 0) {
      return res.json({ success: false, error: 'No articles to send. Try refreshing news first.' });
    }

    let result;
    if (channel === 'email') {
      result = await emailService.sendDigest(recipient, articles);
    } else if (channel === 'whatsapp') {
      result = await whatsappService.sendDigest(recipient, articles);
    }

    if (result?.success) {
      db.insertAlertHistory({
        channel,
        recipient,
        subject: 'Manual digest',
        articles_count: articles.length,
        status: 'sent',
      });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/alerts/history — Get alert send history
router.get('/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const history = db.getAlertHistory(limit);
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
