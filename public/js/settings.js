// ===== Settings Module =====
const Settings = (() => {
  function init() {
    document.getElementById('btn-settings').addEventListener('click', open);
    document.getElementById('settings-close').addEventListener('click', close);
    document.getElementById('settings-overlay').addEventListener('click', close);
  }

  function open() {
    document.getElementById('settings-modal').classList.add('active');
    document.getElementById('settings-overlay').classList.add('active');
    loadSettings();
  }

  function close() {
    document.getElementById('settings-modal').classList.remove('active');
    document.getElementById('settings-overlay').classList.remove('active');
  }

  async function loadSettings() {
    try {
      const res = await fetch('/api/settings');
      const json = await res.json();
      if (!json.success) return;
      const s = json.data;
      document.getElementById('setting-news-interval').value = s.newsRefreshInterval || 5;
      document.getElementById('setting-market-interval').value = s.marketRefreshInterval || 1;

      const grid = document.getElementById('integrations-grid');
      const integrations = s.integrations || {};
      const labels = {
        newsapi: '📰 NewsAPI.org', newsdata: '📰 NewsData.io',
        finnhub: '📈 Finnhub', email: '📧 Email (Gmail)', whatsapp: '💬 WhatsApp'
      };
      grid.innerHTML = '';
      Object.entries(labels).forEach(([key, label]) => {
        const active = integrations[key];
        grid.innerHTML += `
          <div class="integration-item">
            <span class="integration-item__name">${label}</span>
            <span class="integration-item__status ${active ? 'integration-item__status--active' : 'integration-item__status--inactive'}">
              ${active ? '● Connected' : '○ Not configured'}
            </span>
          </div>
        `;
      });
    } catch (err) { console.warn('Settings load failed:', err); }
  }

  return { init, open, close };
})();
