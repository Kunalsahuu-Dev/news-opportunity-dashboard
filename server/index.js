const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const db = require('./db/database');
const newsAggregator = require('./services/newsAggregator');
const marketData = require('./services/marketData');
const scheduler = require('./utils/scheduler');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// API Routes
app.use('/api/news', require('./routes/news'));
app.use('/api/markets', require('./routes/markets'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/settings', require('./routes/settings'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    integrations: {
      newsapi: !!config.newsapi.key,
      newsdata: !!config.newsdata.key,
      finnhub: !!config.finnhub.key,
      email: !!config.smtp.email,
      whatsapp: !!config.whatsapp.phoneId,
    },
  });
});

// Serve frontend for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Start server
async function start() {
  try {
    // Initialize database
    await db.initDatabase();

    // Start Express
    app.listen(config.port, () => {
      console.log(`\n🚀 News & Opportunity Dashboard`);
      console.log(`   ➜ http://localhost:${config.port}`);
      console.log(`   ➜ Environment: ${config.env}`);
      console.log('');
    });

    // Initial data fetch
    console.log('📡 Fetching initial data...');
    await Promise.allSettled([
      newsAggregator.fullRefresh(),
      marketData.fetchAllMarkets(),
    ]);

    // Start scheduled tasks
    scheduler.startScheduler();

  } catch (err) {
    console.error('❌ Failed to start:', err);
    process.exit(1);
  }
}

start();
