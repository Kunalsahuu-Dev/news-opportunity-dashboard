const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'dashboard.db');

let db = null;

async function initDatabase() {
  const SQL = await initSqlJs();

  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Load existing database or create new
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      url TEXT UNIQUE,
      source TEXT,
      source_icon TEXT DEFAULT '📰',
      category TEXT NOT NULL,
      image_url TEXT,
      published_at TEXT,
      fetched_at TEXT DEFAULT (datetime('now')),
      score REAL DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS market_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      symbol TEXT NOT NULL,
      name TEXT,
      price REAL,
      change REAL,
      change_percent REAL,
      high REAL,
      low REAL,
      volume INTEGER,
      timestamp TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS alert_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      recipient TEXT NOT NULL,
      categories TEXT DEFAULT 'all',
      frequency TEXT DEFAULT 'daily',
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS alert_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL,
      recipient TEXT NOT NULL,
      subject TEXT,
      articles_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'sent',
      sent_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Create indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(published_at DESC)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_market_symbol ON market_snapshots(symbol, timestamp DESC)`);

  saveDatabase();
  console.log('✅ Database initialized');
  return db;
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

function getDb() {
  return db;
}

// ---- Article Operations ----
function upsertArticle(article) {
  if (!db) return;
  try {
    db.run(`
      INSERT OR IGNORE INTO articles (title, description, url, source, source_icon, category, image_url, published_at, score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      article.title,
      article.description || '',
      article.url,
      article.source || 'Unknown',
      article.source_icon || '📰',
      article.category,
      article.image_url || null,
      article.published_at || new Date().toISOString(),
      article.score || 0,
    ]);
  } catch (e) {
    // Duplicate URL, skip
  }
}

function getArticles(category = null, limit = 50, offset = 0, search = null) {
  if (!db) return [];
  let query = 'SELECT * FROM articles';
  const params = [];
  const conditions = [];

  if (category && category !== 'all') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (search) {
    conditions.push('(title LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY published_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const stmt = db.prepare(query);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function getTrendingArticles(limit = 10) {
  if (!db) return [];
  const stmt = db.prepare(`
    SELECT * FROM articles 
    WHERE published_at > datetime('now', '-24 hours')
    ORDER BY score DESC 
    LIMIT ?
  `);
  stmt.bind([limit]);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function getArticleCount(category = null) {
  if (!db) return 0;
  let query = 'SELECT COUNT(*) as count FROM articles';
  const params = [];
  if (category && category !== 'all') {
    query += ' WHERE category = ?';
    params.push(category);
  }
  const stmt = db.prepare(query);
  if (params.length) stmt.bind(params);
  else stmt.bind([]);
  stmt.step();
  const result = stmt.getAsObject();
  stmt.free();
  return result.count || 0;
}

// ---- Market Operations ----
function insertMarketSnapshot(snapshot) {
  if (!db) return;
  db.run(`
    INSERT INTO market_snapshots (symbol, name, price, change, change_percent, high, low, volume)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    snapshot.symbol,
    snapshot.name || snapshot.symbol,
    snapshot.price || 0,
    snapshot.change || 0,
    snapshot.change_percent || 0,
    snapshot.high || 0,
    snapshot.low || 0,
    snapshot.volume || 0,
  ]);
}

function getLatestMarketData() {
  if (!db) return [];
  const stmt = db.prepare(`
    SELECT m.* FROM market_snapshots m
    INNER JOIN (
      SELECT symbol, MAX(id) as max_id 
      FROM market_snapshots 
      GROUP BY symbol
    ) latest ON m.id = latest.max_id
    ORDER BY m.symbol
  `);
  stmt.bind([]);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function getMarketHistory(symbol, limit = 30) {
  if (!db) return [];
  const stmt = db.prepare(`
    SELECT * FROM market_snapshots
    WHERE symbol = ?
    ORDER BY timestamp DESC
    LIMIT ?
  `);
  stmt.bind([symbol, limit]);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results.reverse();
}

// ---- Alert Config Operations ----
function getAlertConfigs() {
  if (!db) return [];
  const stmt = db.prepare('SELECT * FROM alert_configs ORDER BY created_at DESC');
  stmt.bind([]);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function upsertAlertConfig(config) {
  if (!db) return;
  db.run(`
    INSERT OR REPLACE INTO alert_configs (id, channel, recipient, categories, frequency, enabled)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [
    config.id || null,
    config.channel,
    config.recipient,
    config.categories || 'all',
    config.frequency || 'daily',
    config.enabled !== undefined ? (config.enabled ? 1 : 0) : 1,
  ]);
  saveDatabase();
}

function deleteAlertConfig(id) {
  if (!db) return;
  db.run('DELETE FROM alert_configs WHERE id = ?', [id]);
  saveDatabase();
}

function insertAlertHistory(entry) {
  if (!db) return;
  db.run(`
    INSERT INTO alert_history (channel, recipient, subject, articles_count, status)
    VALUES (?, ?, ?, ?, ?)
  `, [entry.channel, entry.recipient, entry.subject, entry.articles_count, entry.status || 'sent']);
  saveDatabase();
}

function getAlertHistory(limit = 20) {
  if (!db) return [];
  const stmt = db.prepare('SELECT * FROM alert_history ORDER BY sent_at DESC LIMIT ?');
  stmt.bind([limit]);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// ---- Settings Operations ----
function getSetting(key) {
  if (!db) return null;
  const stmt = db.prepare('SELECT value FROM user_settings WHERE key = ?');
  stmt.bind([key]);
  let value = null;
  if (stmt.step()) {
    value = stmt.getAsObject().value;
  }
  stmt.free();
  return value;
}

function setSetting(key, value) {
  if (!db) return;
  db.run(`
    INSERT OR REPLACE INTO user_settings (key, value, updated_at) 
    VALUES (?, ?, datetime('now'))
  `, [key, typeof value === 'string' ? value : JSON.stringify(value)]);
  saveDatabase();
}

// ---- Cleanup ----
function cleanupOldArticles(daysOld = 7) {
  if (!db) return;
  db.run(`DELETE FROM articles WHERE fetched_at < datetime('now', '-${daysOld} days')`);
  db.run(`DELETE FROM market_snapshots WHERE timestamp < datetime('now', '-${daysOld} days')`);
  saveDatabase();
}

module.exports = {
  initDatabase,
  saveDatabase,
  getDb,
  upsertArticle,
  getArticles,
  getTrendingArticles,
  getArticleCount,
  insertMarketSnapshot,
  getLatestMarketData,
  getMarketHistory,
  getAlertConfigs,
  upsertAlertConfig,
  deleteAlertConfig,
  insertAlertHistory,
  getAlertHistory,
  getSetting,
  setSetting,
  cleanupOldArticles,
};
