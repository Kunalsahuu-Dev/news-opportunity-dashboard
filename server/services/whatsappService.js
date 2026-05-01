const axios = require('axios');
const config = require('../config');

/**
 * Send a WhatsApp message via the Meta Cloud API
 */
async function sendMessage(to, text) {
  if (!config.whatsapp.phoneId || !config.whatsapp.token) {
    return { success: false, error: 'WhatsApp not configured. Set WHATSAPP_PHONE_ID and WHATSAPP_TOKEN in .env' };
  }

  const url = `https://graph.facebook.com/${config.whatsapp.apiVersion}/${config.whatsapp.phoneId}/messages`;

  try {
    const response = await axios.post(url, {
      messaging_product: 'whatsapp',
      to: to,
      type: 'text',
      text: { body: text },
    }, {
      headers: {
        'Authorization': `Bearer ${config.whatsapp.token}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    return { success: true, messageId: response.data.messages?.[0]?.id };
  } catch (err) {
    const errorMsg = err.response?.data?.error?.message || err.message;
    console.error('❌ WhatsApp send failed:', errorMsg);
    return { success: false, error: errorMsg };
  }
}

/**
 * Send a news digest via WhatsApp
 */
async function sendDigest(recipient, articles) {
  const categoryEmojis = {
    world_news: '🌍',
    markets: '📈',
    ai: '🤖',
    startups: '🚀',
  };

  let message = `📡 *News & Opportunity Digest*\n${new Date().toLocaleString()}\n\n`;

  // Group by category
  const grouped = {};
  articles.forEach((a) => {
    const cat = a.category || 'general';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(a);
  });

  const categoryLabels = {
    world_news: 'World News',
    markets: 'Markets & Business',
    ai: 'AI Updates',
    startups: 'Startup Opportunities',
  };

  for (const [cat, catArticles] of Object.entries(grouped)) {
    const emoji = categoryEmojis[cat] || '📰';
    const label = categoryLabels[cat] || cat;
    message += `${emoji} *${label}*\n`;

    catArticles.slice(0, 3).forEach((article, i) => {
      message += `${i + 1}. ${article.title}\n`;
      if (article.url) message += `   🔗 ${article.url}\n`;
    });
    message += '\n';
  }

  message += `_Sent by News Dashboard_`;

  return sendMessage(recipient, message);
}

/**
 * Send a test WhatsApp message
 */
async function sendTest(recipient) {
  const testMessage = `✅ *News Dashboard — Test Alert*\n\nYour WhatsApp alerts are properly configured!\n\n_${new Date().toLocaleString()}_`;
  return sendMessage(recipient, testMessage);
}

module.exports = { sendMessage, sendDigest, sendTest };
