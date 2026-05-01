const express = require('express');
const router = express.Router();
const newsAggregator = require('../services/newsAggregator');
const db = require('../db/database');

// GET /api/news — Get all news, optionally filtered
router.get('/', async (req, res) => {
  try {
    const { category, search, limit, offset } = req.query;
    const articles = db.getArticles(
      category || 'all',
      parseInt(limit) || 50,
      parseInt(offset) || 0,
      search || null
    );

    const total = db.getArticleCount(category || 'all');

    res.json({
      success: true,
      data: articles,
      total: total,
      category: category || 'all',
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/news/refresh — Force refresh from all sources
router.get('/refresh', async (req, res) => {
  try {
    const articles = await newsAggregator.fullRefresh();
    res.json({
      success: true,
      message: `Refreshed ${articles.length} articles`,
      count: articles.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/news/trending — Get top-scored articles
router.get('/trending', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const articles = db.getTrendingArticles(limit);
    res.json({ success: true, data: articles });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/news/stats — Get article counts per category
router.get('/stats', (req, res) => {
  try {
    const stats = {
      all: db.getArticleCount(),
      world_news: db.getArticleCount('world_news'),
      markets: db.getArticleCount('markets'),
      ai: db.getArticleCount('ai'),
      startups: db.getArticleCount('startups'),
    };
    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/news/:category — Get news for a specific category
router.get('/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { limit, offset, search } = req.query;

    const validCategories = ['world_news', 'markets', 'ai', 'startups'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        error: `Invalid category. Valid: ${validCategories.join(', ')}`,
      });
    }

    const articles = db.getArticles(
      category,
      parseInt(limit) || 50,
      parseInt(offset) || 0,
      search || null
    );

    res.json({
      success: true,
      data: articles,
      total: db.getArticleCount(category),
      category: category,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
