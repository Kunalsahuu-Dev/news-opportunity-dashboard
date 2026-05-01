const Parser = require('rss-parser');
const config = require('../config');

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'NewsDashboard/1.0',
    'Accept': 'application/rss+xml, application/xml, text/xml',
  },
  customFields: {
    item: [['media:content', 'mediaContent'], ['media:thumbnail', 'mediaThumbnail']],
  },
});

/**
 * Fetch and normalize articles from a single RSS feed
 */
async function fetchFeed(feedConfig, category) {
  try {
    const feed = await parser.parseURL(feedConfig.url);
    const articles = (feed.items || []).slice(0, 15).map((item) => {
      // Try to extract image
      let imageUrl = null;
      if (item.enclosure && item.enclosure.url) {
        imageUrl = item.enclosure.url;
      } else if (item.mediaContent && item.mediaContent.$ && item.mediaContent.$.url) {
        imageUrl = item.mediaContent.$.url;
      } else if (item.mediaThumbnail && item.mediaThumbnail.$ && item.mediaThumbnail.$.url) {
        imageUrl = item.mediaThumbnail.$.url;
      }

      // Extract clean description
      let description = item.contentSnippet || item.content || item.summary || '';
      description = description.replace(/<[^>]*>/g, '').substring(0, 300);

      return {
        title: (item.title || '').trim(),
        description: description.trim(),
        url: item.link || item.guid || '',
        source: feedConfig.name,
        source_icon: feedConfig.icon || '📰',
        category: category,
        image_url: imageUrl,
        published_at: item.isoDate || item.pubDate || new Date().toISOString(),
        score: calculateScore(item),
      };
    });

    return articles.filter((a) => a.title && a.url);
  } catch (err) {
    console.warn(`⚠️  RSS fetch failed for ${feedConfig.name}: ${err.message}`);
    return [];
  }
}

/**
 * Score an article based on recency and engagement signals
 */
function calculateScore(item) {
  let score = 0;
  const now = Date.now();
  const published = new Date(item.isoDate || item.pubDate || now).getTime();
  const ageHours = (now - published) / (1000 * 60 * 60);

  // Recency bonus (max 50 points, decays over 24 hours)
  score += Math.max(0, 50 - (ageHours * 2));

  // Title keyword bonus
  const title = (item.title || '').toLowerCase();
  const hotKeywords = ['breaking', 'urgent', 'exclusive', 'launch', 'raises', 'billion', 'million',
    'acquisition', 'ipo', 'ai', 'gpt', 'openai', 'google', 'apple', 'microsoft',
    'nvidia', 'startup', 'funding', 'crypto', 'bitcoin', 'regulation'];
  hotKeywords.forEach((kw) => {
    if (title.includes(kw)) score += 5;
  });

  // HN points if available
  if (item.comments) score += 10;

  return Math.round(score);
}

/**
 * Fetch all feeds for a given category
 */
async function fetchCategory(category) {
  const feeds = config.rssFeeds[category] || [];
  const promises = feeds.map((feed) => fetchFeed(feed, category));
  const results = await Promise.allSettled(promises);
  const articles = [];

  results.forEach((result) => {
    if (result.status === 'fulfilled') {
      articles.push(...result.value);
    }
  });

  // Deduplicate by URL
  const seen = new Set();
  return articles.filter((a) => {
    if (seen.has(a.url)) return false;
    seen.add(a.url);
    return true;
  });
}

/**
 * Fetch all categories
 */
async function fetchAll() {
  const categories = Object.keys(config.rssFeeds);
  const all = {};
  for (const cat of categories) {
    all[cat] = await fetchCategory(cat);
  }
  return all;
}

module.exports = { fetchFeed, fetchCategory, fetchAll, calculateScore };
