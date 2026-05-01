const axios = require('axios');
const config = require('../config');
const rssFetcher = require('./rssFetcher');
const db = require('../db/database');

/**
 * Fetch news from NewsAPI.org (if key is configured)
 */
async function fetchFromNewsAPI(category, query) {
  if (!config.newsapi.key) return [];

  try {
    const params = {
      apiKey: config.newsapi.key,
      language: 'en',
      pageSize: 20,
      sortBy: 'publishedAt',
    };

    let endpoint = '/top-headlines';
    if (query) {
      endpoint = '/everything';
      params.q = query;
    } else {
      // Map our categories to NewsAPI categories
      const categoryMap = {
        world_news: 'general',
        markets: 'business',
        ai: 'technology',
        startups: 'technology',
      };
      params.category = categoryMap[category] || 'general';
      params.country = 'us';
    }

    const response = await axios.get(`${config.newsapi.baseUrl}${endpoint}`, { params, timeout: 8000 });

    return (response.data.articles || []).map((article) => ({
      title: article.title || '',
      description: article.description || '',
      url: article.url || '',
      source: article.source?.name || 'NewsAPI',
      source_icon: '📰',
      category: category,
      image_url: article.urlToImage || null,
      published_at: article.publishedAt || new Date().toISOString(),
      score: rssFetcher.calculateScore({
        title: article.title,
        isoDate: article.publishedAt,
      }),
    }));
  } catch (err) {
    console.warn(`⚠️  NewsAPI fetch failed: ${err.message}`);
    return [];
  }
}

/**
 * Fetch news from NewsData.io (if key is configured)
 */
async function fetchFromNewsData(category, query) {
  if (!config.newsdata.key) return [];

  try {
    const params = {
      apikey: config.newsdata.key,
      language: 'en',
    };

    const categoryMap = {
      world_news: 'world',
      markets: 'business',
      ai: 'technology',
      startups: 'business',
    };

    if (query) {
      params.q = query;
    } else {
      params.category = categoryMap[category] || 'top';
    }

    const response = await axios.get(`${config.newsdata.baseUrl}/news`, { params, timeout: 8000 });

    return (response.data.results || []).map((article) => ({
      title: article.title || '',
      description: article.description || '',
      url: article.link || '',
      source: article.source_id || 'NewsData',
      source_icon: '📰',
      category: category,
      image_url: article.image_url || null,
      published_at: article.pubDate || new Date().toISOString(),
      score: rssFetcher.calculateScore({
        title: article.title,
        isoDate: article.pubDate,
      }),
    }));
  } catch (err) {
    console.warn(`⚠️  NewsData fetch failed: ${err.message}`);
    return [];
  }
}

/**
 * Main aggregation function — fetches from all sources and merges
 */
async function aggregateNews(category = 'all', query = null) {
  let allArticles = [];

  if (category === 'all') {
    // Fetch all categories
    const categories = ['world_news', 'markets', 'ai', 'startups'];
    for (const cat of categories) {
      const catArticles = await aggregateCategory(cat, query);
      allArticles.push(...catArticles);
    }
  } else {
    allArticles = await aggregateCategory(category, query);
  }

  // Deduplicate
  const seen = new Set();
  allArticles = allArticles.filter((a) => {
    const key = a.url || a.title;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sort by score then recency
  allArticles.sort((a, b) => {
    const scoreDiff = (b.score || 0) - (a.score || 0);
    if (Math.abs(scoreDiff) > 10) return scoreDiff;
    return new Date(b.published_at) - new Date(a.published_at);
  });

  return allArticles;
}

/**
 * Aggregate a single category from all sources
 */
async function aggregateCategory(category, query = null) {
  const [rssArticles, newsApiArticles, newsDataArticles] = await Promise.allSettled([
    rssFetcher.fetchCategory(category),
    fetchFromNewsAPI(category, query),
    fetchFromNewsData(category, query),
  ]);

  const articles = [];
  if (rssArticles.status === 'fulfilled') articles.push(...rssArticles.value);
  if (newsApiArticles.status === 'fulfilled') articles.push(...newsApiArticles.value);
  if (newsDataArticles.status === 'fulfilled') articles.push(...newsDataArticles.value);

  return articles;
}

/**
 * Full refresh — fetch all and store in DB
 */
async function fullRefresh() {
  console.log('🔄 Starting full news refresh...');
  const start = Date.now();

  const articles = await aggregateNews('all');

  // Store in database
  articles.forEach((article) => {
    db.upsertArticle(article);
  });
  db.saveDatabase();

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`✅ Refresh complete: ${articles.length} articles in ${elapsed}s`);

  return articles;
}

module.exports = { aggregateNews, aggregateCategory, fullRefresh, fetchFromNewsAPI, fetchFromNewsData };
