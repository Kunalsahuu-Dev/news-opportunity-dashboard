const nodemailer = require('nodemailer');
const config = require('../config');

let transporter = null;

/**
 * Initialize the email transporter
 */
function initTransporter() {
  if (!config.smtp.email || !config.smtp.password) {
    console.log('📧 Email alerts: Not configured (set SMTP_EMAIL and SMTP_PASSWORD in .env)');
    return null;
  }

  transporter = nodemailer.createTransport({
    service: config.smtp.service,
    auth: {
      user: config.smtp.email,
      pass: config.smtp.password,
    },
  });

  console.log('📧 Email alerts: Configured');
  return transporter;
}

/**
 * Send an alert digest email
 */
async function sendDigest(recipient, articles, subject = null) {
  if (!transporter) {
    initTransporter();
  }
  if (!transporter) {
    return { success: false, error: 'Email not configured. Set SMTP_EMAIL and SMTP_PASSWORD in .env' };
  }

  const emailSubject = subject || `📰 News & Opportunity Digest — ${new Date().toLocaleDateString()}`;

  // Group articles by category
  const grouped = {};
  articles.forEach((a) => {
    const cat = a.category || 'general';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(a);
  });

  const categoryLabels = {
    world_news: '🌍 World News',
    markets: '📈 Markets & Business',
    ai: '🤖 AI Updates',
    startups: '🚀 Startup Opportunities',
  };

  // Build HTML email
  let htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #0a0f1c; color: #e2e8f0; padding: 0;">
      <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px; border-bottom: 2px solid #3b82f6;">
        <h1 style="color: #f8fafc; font-size: 24px; margin: 0 0 8px;">📡 News & Opportunity Dashboard</h1>
        <p style="color: #94a3b8; font-size: 14px; margin: 0;">Your personalized digest — ${new Date().toLocaleString()}</p>
      </div>
      <div style="padding: 24px;">
  `;

  for (const [category, catArticles] of Object.entries(grouped)) {
    const label = categoryLabels[category] || category;
    htmlBody += `
      <h2 style="color: #3b82f6; font-size: 18px; margin: 24px 0 12px; padding-bottom: 8px; border-bottom: 1px solid #1e293b;">${label}</h2>
    `;

    catArticles.slice(0, 5).forEach((article) => {
      htmlBody += `
        <div style="background: #1e293b; border-radius: 8px; padding: 16px; margin-bottom: 12px; border-left: 3px solid #3b82f6;">
          <a href="${article.url}" style="color: #f1f5f9; text-decoration: none; font-size: 15px; font-weight: 600; line-height: 1.4;">${article.title}</a>
          <p style="color: #94a3b8; font-size: 13px; margin: 8px 0 0; line-height: 1.5;">${(article.description || '').substring(0, 150)}${article.description && article.description.length > 150 ? '...' : ''}</p>
          <p style="color: #64748b; font-size: 12px; margin: 8px 0 0;">${article.source || ''} · ${article.published_at ? new Date(article.published_at).toLocaleString() : ''}</p>
        </div>
      `;
    });
  }

  htmlBody += `
      </div>
      <div style="background: #0f172a; padding: 20px; text-align: center; border-top: 1px solid #1e293b;">
        <p style="color: #64748b; font-size: 12px; margin: 0;">Sent by News & Opportunity Dashboard</p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: `"News Dashboard" <${config.smtp.email}>`,
      to: recipient,
      subject: emailSubject,
      html: htmlBody,
    });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('❌ Email send failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Send a test email
 */
async function sendTest(recipient) {
  return sendDigest(recipient, [
    {
      title: '✅ Test Alert — Dashboard is working!',
      description: 'This is a test alert from your News & Opportunity Dashboard. If you received this, your email alerts are properly configured.',
      url: '#',
      source: 'Dashboard System',
      category: 'world_news',
      published_at: new Date().toISOString(),
    },
  ], '✅ News Dashboard — Test Alert');
}

module.exports = { initTransporter, sendDigest, sendTest };
