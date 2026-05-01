const cron = require('node-cron');
const newsAggregator = require('../services/newsAggregator');
const marketData = require('../services/marketData');
const emailService = require('../services/emailService');
const whatsappService = require('../services/whatsappService');
const db = require('../db/database');

let scheduledJobs = {};

/**
 * Initialize all scheduled tasks
 */
function startScheduler() {
  console.log('⏰ Starting scheduler...');

  // Fetch news every 5 minutes
  scheduledJobs.news = cron.schedule('*/5 * * * *', async () => {
    try {
      await newsAggregator.fullRefresh();
    } catch (err) {
      console.error('❌ Scheduled news refresh failed:', err.message);
    }
  });

  // Fetch market data every minute
  scheduledJobs.markets = cron.schedule('*/1 * * * *', async () => {
    try {
      await marketData.fetchAllMarkets();
    } catch (err) {
      console.error('❌ Scheduled market fetch failed:', err.message);
    }
  });

  // Send hourly digest alerts (for configs with frequency='hourly')
  scheduledJobs.hourlyAlerts = cron.schedule('0 * * * *', async () => {
    await dispatchAlerts('hourly');
  });

  // Send daily digest alerts at 8 AM
  scheduledJobs.dailyAlerts = cron.schedule('0 8 * * *', async () => {
    await dispatchAlerts('daily');
  });

  // Cleanup old data daily at midnight
  scheduledJobs.cleanup = cron.schedule('0 0 * * *', () => {
    console.log('🧹 Running data cleanup...');
    db.cleanupOldArticles(7);
  });

  console.log('✅ Scheduler started');
}

/**
 * Dispatch alerts based on frequency
 */
async function dispatchAlerts(frequency) {
  const configs = db.getAlertConfigs();
  const activeConfigs = configs.filter((c) => c.enabled && c.frequency === frequency);

  if (activeConfigs.length === 0) return;

  console.log(`📨 Dispatching ${frequency} alerts to ${activeConfigs.length} recipients...`);

  for (const alertConfig of activeConfigs) {
    try {
      // Get recent articles for configured categories
      const categories = alertConfig.categories === 'all'
        ? ['world_news', 'markets', 'ai', 'startups']
        : alertConfig.categories.split(',');

      let articles = [];
      for (const cat of categories) {
        const catArticles = db.getArticles(cat.trim(), 5);
        articles.push(...catArticles);
      }

      if (articles.length === 0) continue;

      let result;
      if (alertConfig.channel === 'email') {
        result = await emailService.sendDigest(alertConfig.recipient, articles);
      } else if (alertConfig.channel === 'whatsapp') {
        result = await whatsappService.sendDigest(alertConfig.recipient, articles);
      }

      // Log result
      db.insertAlertHistory({
        channel: alertConfig.channel,
        recipient: alertConfig.recipient,
        subject: `${frequency} digest`,
        articles_count: articles.length,
        status: result?.success ? 'sent' : 'failed',
      });

      if (result?.success) {
        console.log(`  ✅ ${alertConfig.channel} sent to ${alertConfig.recipient}`);
      } else {
        console.log(`  ❌ ${alertConfig.channel} failed for ${alertConfig.recipient}: ${result?.error}`);
      }
    } catch (err) {
      console.error(`  ❌ Alert dispatch error: ${err.message}`);
    }
  }
}

/**
 * Stop all scheduled jobs
 */
function stopScheduler() {
  Object.values(scheduledJobs).forEach((job) => job.stop());
  scheduledJobs = {};
  console.log('⏰ Scheduler stopped');
}

module.exports = { startScheduler, stopScheduler, dispatchAlerts };
