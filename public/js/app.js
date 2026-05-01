// ===== Main App Controller =====
const App = (() => {
  let newsInterval = null;
  let marketInterval = null;

  function init() {
    // Initialize modules
    Alerts.init();
    Settings.init();

    // Category tabs
    document.querySelectorAll('.category-tab').forEach(tab => {
      tab.addEventListener('click', () => Dashboard.setCategory(tab.dataset.category));
    });

    // Load More
    document.getElementById('load-more').addEventListener('click', () => {
      Dashboard.loadNews(Dashboard.currentCategory, true);
    });

    // Refresh button
    document.getElementById('btn-refresh').addEventListener('click', () => Dashboard.refreshAll());

    // Search
    let searchTimeout;
    document.getElementById('search-input').addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => Dashboard.loadNews(Dashboard.currentCategory), 400);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }
      switch (e.key) {
        case '/': e.preventDefault(); document.getElementById('search-input').focus(); break;
        case 'r': case 'R': Dashboard.refreshAll(); break;
        case '1': Dashboard.setCategory('all'); break;
        case '2': Dashboard.setCategory('world_news'); break;
        case '3': Dashboard.setCategory('markets'); break;
        case '4': Dashboard.setCategory('ai'); break;
        case '5': Dashboard.setCategory('startups'); break;
        case 'Escape': Alerts.close(); Settings.close(); break;
      }
    });

    // Initial load
    Dashboard.loadNews('all');
    Dashboard.loadStats();
    Dashboard.loadTrending();
    Charts.loadMarkets();

    // Auto-refresh intervals
    newsInterval = setInterval(() => {
      Dashboard.loadNews(Dashboard.currentCategory);
      Dashboard.loadStats();
      Dashboard.loadTrending();
    }, 5 * 60 * 1000);

    marketInterval = setInterval(() => {
      Charts.refreshMarkets();
    }, 60 * 1000);
  }

  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast toast--${type}`;
    t.textContent = message;
    container.appendChild(t);
    setTimeout(() => { t.style.animation = 'toastOut .3s ease forwards'; setTimeout(() => t.remove(), 300); }, 3000);
  }

  // Boot
  document.addEventListener('DOMContentLoaded', init);

  return { toast };
})();
