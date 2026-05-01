// ===== Dashboard Rendering Module =====
const Dashboard = (() => {
  const API = '/api';
  let currentCategory = 'all';
  let currentOffset = 0;
  const PAGE_SIZE = 30;
  let isLoading = false;

  function timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function isBreaking(dateStr) {
    if (!dateStr) return false;
    return (Date.now() - new Date(dateStr).getTime()) < 30 * 60 * 1000;
  }

  const categoryLabels = {
    world_news: 'World', markets: 'Markets', ai: 'AI', startups: 'Startups'
  };

  function renderNewsCard(article) {
    const card = document.createElement('a');
    card.className = 'news-card';
    card.href = article.url || '#';
    card.target = '_blank';
    card.rel = 'noopener noreferrer';

    const breaking = isBreaking(article.published_at);
    const badgeClass = `news-card__badge--${article.category || 'world_news'}`;

    card.innerHTML = `
      <div class="news-card__top">
        <span class="news-card__source">${article.source_icon || '📰'} ${article.source || 'Unknown'}</span>
        <span class="news-card__badge ${badgeClass}">${categoryLabels[article.category] || article.category}</span>
        ${breaking ? '<span class="news-card__badge news-card__badge--breaking">Breaking</span>' : ''}
        <span class="news-card__time">${timeAgo(article.published_at)}</span>
      </div>
      <h3 class="news-card__title">${escapeHtml(article.title || '')}</h3>
      ${article.description ? `<p class="news-card__desc">${escapeHtml(article.description)}</p>` : ''}
      <div class="news-card__footer">
        ${article.score > 0 ? `<span class="news-card__score">⚡ ${article.score}</span>` : ''}
      </div>
    `;
    return card;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showSkeletons(count = 5) {
    const list = document.getElementById('news-list');
    list.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const sk = document.createElement('div');
      sk.className = 'skeleton-card';
      list.appendChild(sk);
    }
  }

  async function loadNews(category = 'all', append = false) {
    if (isLoading) return;
    isLoading = true;

    if (!append) {
      currentCategory = category;
      currentOffset = 0;
      showSkeletons();
    }

    try {
      const params = new URLSearchParams({
        category, limit: PAGE_SIZE, offset: currentOffset
      });
      const searchVal = document.getElementById('search-input')?.value?.trim();
      if (searchVal) params.set('search', searchVal);

      const res = await fetch(`${API}/news?${params}`);
      const json = await res.json();

      if (!json.success) throw new Error(json.error);

      const list = document.getElementById('news-list');
      if (!append) list.innerHTML = '';

      if (json.data.length === 0 && !append) {
        list.innerHTML = '<div class="text-muted" style="text-align:center;padding:40px">No articles found. Try refreshing or changing category.</div>';
      }

      json.data.forEach(article => {
        list.appendChild(renderNewsCard(article));
      });

      currentOffset += json.data.length;

      const loadMoreBtn = document.getElementById('load-more');
      loadMoreBtn.style.display = currentOffset < json.total ? 'block' : 'none';

      document.getElementById('last-updated').textContent = `Updated ${new Date().toLocaleTimeString()}`;
    } catch (err) {
      console.error('Failed to load news:', err);
      if (!append) {
        document.getElementById('news-list').innerHTML =
          '<div class="text-muted" style="text-align:center;padding:40px">Failed to load news. Server may be starting up — try refreshing.</div>';
      }
    }
    isLoading = false;
  }

  async function loadStats() {
    try {
      const res = await fetch(`${API}/news/stats`);
      const json = await res.json();
      if (!json.success) return;
      const stats = json.data;
      document.getElementById('count-all').textContent = stats.all || 0;
      document.getElementById('count-world_news').textContent = stats.world_news || 0;
      document.getElementById('count-markets').textContent = stats.markets || 0;
      document.getElementById('count-ai').textContent = stats.ai || 0;
      document.getElementById('count-startups').textContent = stats.startups || 0;

      // Stats sidebar
      const statsGrid = document.getElementById('stats-grid');
      statsGrid.innerHTML = `
        <div class="stat-box"><div class="stat-box__value">${stats.all || 0}</div><div class="stat-box__label">Total Articles</div></div>
        <div class="stat-box"><div class="stat-box__value">${Object.keys(stats).length - 1}</div><div class="stat-box__label">Categories</div></div>
        <div class="stat-box"><div class="stat-box__value">${stats.ai || 0}</div><div class="stat-box__label">AI Updates</div></div>
        <div class="stat-box"><div class="stat-box__value">${stats.startups || 0}</div><div class="stat-box__label">Opportunities</div></div>
      `;
    } catch (err) { console.warn('Stats load failed:', err); }
  }

  async function loadTrending() {
    try {
      const res = await fetch(`${API}/news/trending?limit=6`);
      const json = await res.json();
      if (!json.success) return;

      const list = document.getElementById('trending-list');
      if (json.data.length === 0) {
        list.innerHTML = '<p class="text-muted">No trending articles yet.</p>';
        return;
      }
      list.innerHTML = '';
      json.data.forEach((article, i) => {
        const item = document.createElement('a');
        item.className = 'trending-item';
        item.href = article.url || '#';
        item.target = '_blank';
        item.rel = 'noopener noreferrer';
        item.innerHTML = `
          <span class="trending-item__rank">${i + 1}</span>
          <div>
            <div class="trending-item__title">${escapeHtml(article.title || '')}</div>
            <div class="trending-item__source">${article.source || ''} · ${timeAgo(article.published_at)}</div>
          </div>
        `;
        list.appendChild(item);
      });
    } catch (err) { console.warn('Trending load failed:', err); }
  }

  async function refreshAll() {
    const btn = document.getElementById('btn-refresh');
    btn.classList.add('header__btn--spinning');
    try {
      await fetch(`${API}/news/refresh`);
      await Promise.all([loadNews(currentCategory), loadStats(), loadTrending()]);
      App.toast('Data refreshed!', 'success');
    } catch (err) {
      App.toast('Refresh failed', 'error');
    }
    btn.classList.remove('header__btn--spinning');
  }

  function setCategory(category) {
    document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`[data-category="${category}"]`)?.classList.add('active');
    loadNews(category);
  }

  return { loadNews, loadStats, loadTrending, refreshAll, setCategory, get currentCategory() { return currentCategory; } };
})();
