require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV || 'development',

  // News API keys
  newsapi: {
    key: process.env.NEWSAPI_KEY || '',
    baseUrl: 'https://newsapi.org/v2',
  },
  newsdata: {
    key: process.env.NEWSDATA_KEY || '',
    baseUrl: 'https://newsdata.io/api/1',
  },

  // Market data
  finnhub: {
    key: process.env.FINNHUB_KEY || '',
    baseUrl: 'https://finnhub.io/api/v1',
  },

  // Email (Gmail SMTP)
  smtp: {
    email: process.env.SMTP_EMAIL || '',
    password: process.env.SMTP_PASSWORD || '',
    service: 'gmail',
  },

  // WhatsApp Business Cloud API
  whatsapp: {
    phoneId: process.env.WHATSAPP_PHONE_ID || '',
    token: process.env.WHATSAPP_TOKEN || '',
    recipient: process.env.WHATSAPP_RECIPIENT || '',
    apiVersion: 'v20.0',
  },

  // Alert recipient defaults
  alerts: {
    email: process.env.ALERT_EMAIL || '',
    phone: process.env.ALERT_PHONE || '',
  },

  // RSS Feed sources
  rssFeeds: {
    world_news: [
      { name: 'BBC World', url: 'http://feeds.bbci.co.uk/news/world/rss.xml', icon: '🌍' },
      { name: 'Reuters', url: 'https://www.reutersagency.com/feed/', icon: '📰' },
      { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml', icon: '🌐' },
    ],
    markets: [
      { name: 'CNBC', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', icon: '📈' },
      { name: 'MarketWatch', url: 'https://feeds.marketwatch.com/marketwatch/topstories/', icon: '💹' },
      { name: 'Bloomberg', url: 'https://feeds.bloomberg.com/markets/news.rss', icon: '📊' },
    ],
    ai: [
      { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', icon: '🤖' },
      { name: 'HN AI/LLM', url: 'https://hnrss.org/newest?q=AI+OR+LLM+OR+GPT', icon: '🧠' },
      { name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/', icon: '🔬' },
      { name: 'The Verge AI', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', icon: '⚡' },
    ],
    startups: [
      { name: 'TechCrunch Startups', url: 'https://techcrunch.com/category/startups/feed/', icon: '🚀' },
      { name: 'YC Blog', url: 'https://www.ycombinator.com/blog/rss', icon: '🏗️' },
      { name: 'HN Front Page', url: 'https://hnrss.org/frontpage', icon: '🔥' },
      { name: 'Product Hunt', url: 'https://www.producthunt.com/feed', icon: '🎯' },
    ],
  },

  // Market instruments to track
  marketInstruments: [
    { symbol: 'SPY', name: 'S&P 500', type: 'index' },
    { symbol: 'QQQ', name: 'NASDAQ', type: 'index' },
    { symbol: 'AAPL', name: 'Apple', type: 'stock' },
    { symbol: 'GOOGL', name: 'Google', type: 'stock' },
    { symbol: 'MSFT', name: 'Microsoft', type: 'stock' },
    { symbol: 'TSLA', name: 'Tesla', type: 'stock' },
    { symbol: 'BINANCE:BTCUSDT', name: 'Bitcoin', type: 'crypto' },
    { symbol: 'BINANCE:ETHUSDT', name: 'Ethereum', type: 'crypto' },
  ],

  // Refresh intervals (ms)
  refreshIntervals: {
    news: 5 * 60 * 1000,      // 5 minutes
    markets: 60 * 1000,        // 1 minute
    cleanup: 24 * 60 * 60 * 1000, // 24 hours
  },
};
