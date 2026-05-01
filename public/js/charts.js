// ===== Market Charts Module =====
const Charts = (() => {
  const API = '/api/markets';

  function renderTickerStrip(data) {
    const content = document.getElementById('ticker-content');
    if (!data || data.length === 0) {
      content.innerHTML = '<div class="ticker-strip__placeholder">Market data loading...</div>';
      return;
    }
    // Duplicate for seamless scroll
    const items = data.map(item => {
      const isUp = (item.change_percent || 0) >= 0;
      const arrow = isUp ? '▲' : '▼';
      const cls = isUp ? 'ticker-item__change--up' : 'ticker-item__change--down';
      const price = typeof item.price === 'number' ? item.price.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—';
      const pct = typeof item.change_percent === 'number' ? Math.abs(item.change_percent).toFixed(2) : '0.00';
      return `<span class="ticker-item">
        <span class="ticker-item__name">${item.name || item.symbol}</span>
        <span class="ticker-item__price">$${price}</span>
        <span class="ticker-item__change ${cls}">${arrow} ${pct}%</span>
        <span class="ticker-item__divider">|</span>
      </span>`;
    }).join('');
    content.innerHTML = items + items; // duplicate for infinite scroll
  }

  function renderMarketGrid(data) {
    const grid = document.getElementById('market-grid');
    if (!data || data.length === 0) {
      grid.innerHTML = '<p class="text-muted">No market data available.</p>';
      return;
    }
    grid.innerHTML = '';
    data.forEach(item => {
      const isUp = (item.change_percent || 0) >= 0;
      const cls = isUp ? 'market-item__change--up' : 'market-item__change--down';
      const arrow = isUp ? '↑' : '↓';
      const price = typeof item.price === 'number' ? item.price.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—';
      const pct = typeof item.change_percent === 'number' ? Math.abs(item.change_percent).toFixed(2) : '0.00';
      const el = document.createElement('div');
      el.className = 'market-item';
      el.innerHTML = `
        <div class="market-item__left">
          <span class="market-item__name">${item.name || item.symbol}</span>
          <span class="market-item__symbol">${item.symbol}</span>
        </div>
        <div class="market-item__right">
          <div class="market-item__price">$${price}</div>
          <div class="market-item__change ${cls}">${arrow} ${pct}%</div>
        </div>
      `;
      grid.appendChild(el);
    });
  }

  async function loadMarkets() {
    try {
      const res = await fetch(`${API}/overview`);
      const json = await res.json();
      if (!json.success) return;
      renderTickerStrip(json.data);
      renderMarketGrid(json.data);
    } catch (err) {
      console.warn('Market data load failed:', err);
    }
  }

  async function refreshMarkets() {
    try {
      const res = await fetch(`${API}/refresh`);
      const json = await res.json();
      if (json.success) {
        renderTickerStrip(json.data);
        renderMarketGrid(json.data);
      }
    } catch (err) {
      console.warn('Market refresh failed:', err);
    }
  }

  return { loadMarkets, refreshMarkets, renderTickerStrip, renderMarketGrid };
})();
