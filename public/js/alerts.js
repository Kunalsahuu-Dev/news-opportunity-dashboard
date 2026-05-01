// ===== Alerts Module =====
const Alerts = (() => {
  const API = '/api/alerts';

  function init() {
    const panel = document.getElementById('alerts-panel');
    const overlay = document.getElementById('panel-overlay');
    const btnOpen = document.getElementById('btn-alerts');
    const btnClose = document.getElementById('panel-close');

    btnOpen.addEventListener('click', () => { open(); });
    btnClose.addEventListener('click', close);
    overlay.addEventListener('click', close);

    document.getElementById('alert-form').addEventListener('submit', handleSubmit);
    document.getElementById('btn-test-alert').addEventListener('click', handleTest);
  }

  function open() {
    document.getElementById('alerts-panel').classList.add('active');
    document.getElementById('panel-overlay').classList.add('active');
    loadConfigs();
    loadHistory();
  }

  function close() {
    document.getElementById('alerts-panel').classList.remove('active');
    document.getElementById('panel-overlay').classList.remove('active');
  }

  function getFormData() {
    const channel = document.querySelector('input[name="alert-channel"]:checked')?.value || 'email';
    const recipient = document.getElementById('alert-recipient').value.trim();
    const cats = Array.from(document.querySelectorAll('input[name="alert-cat"]:checked')).map(c => c.value);
    const frequency = document.getElementById('alert-frequency').value;
    return { channel, recipient, categories: cats.join(',') || 'all', frequency };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const data = getFormData();
    if (!data.recipient) { App.toast('Please enter a recipient', 'error'); return; }
    try {
      const res = await fetch(`${API}/configure`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.success) { App.toast('Alert saved!', 'success'); loadConfigs(); }
      else App.toast(json.error || 'Failed', 'error');
    } catch (err) { App.toast('Network error', 'error'); }
  }

  async function handleTest() {
    const data = getFormData();
    if (!data.recipient) { App.toast('Enter a recipient first', 'error'); return; }
    App.toast(`Sending test ${data.channel}...`, 'info');
    try {
      const res = await fetch(`${API}/test`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: data.channel, recipient: data.recipient })
      });
      const json = await res.json();
      if (json.success) App.toast('Test alert sent!', 'success');
      else App.toast(json.error || 'Failed to send', 'error');
    } catch (err) { App.toast('Network error', 'error'); }
  }

  async function loadConfigs() {
    try {
      const res = await fetch(`${API}/configs`);
      const json = await res.json();
      const list = document.getElementById('alert-configs-list');
      if (!json.success || !json.data.length) {
        list.innerHTML = '<p class="text-muted">No alerts configured yet.</p>';
        document.getElementById('alert-badge').style.display = 'none';
        return;
      }
      document.getElementById('alert-badge').style.display = 'flex';
      document.getElementById('alert-badge').textContent = json.data.length;
      list.innerHTML = '';
      json.data.forEach(cfg => {
        const el = document.createElement('div');
        el.className = 'alert-config-item';
        el.innerHTML = `
          <div class="alert-config-item__info">
            <span class="alert-config-item__channel">${cfg.channel === 'email' ? '📧' : '💬'} ${cfg.channel} → ${cfg.recipient}</span>
            <span class="alert-config-item__detail">${cfg.categories} · ${cfg.frequency} · ${cfg.enabled ? '✅ Active' : '⏸ Paused'}</span>
          </div>
          <button class="btn btn--danger btn--sm" onclick="Alerts.deleteConfig(${cfg.id})">Delete</button>
        `;
        list.appendChild(el);
      });
    } catch (err) { console.warn('Failed to load alert configs:', err); }
  }

  async function deleteConfig(id) {
    try {
      await fetch(`${API}/${id}`, { method: 'DELETE' });
      App.toast('Alert deleted', 'success');
      loadConfigs();
    } catch (err) { App.toast('Failed to delete', 'error'); }
  }

  async function loadHistory() {
    try {
      const res = await fetch(`${API}/history`);
      const json = await res.json();
      const list = document.getElementById('alert-history-list');
      if (!json.success || !json.data.length) {
        list.innerHTML = '<p class="text-muted">No alerts sent yet.</p>';
        return;
      }
      list.innerHTML = '';
      json.data.slice(0, 10).forEach(entry => {
        const el = document.createElement('div');
        el.className = 'alert-history-item';
        const statusCls = entry.status === 'sent' ? 'alert-history-item__status--sent' : 'alert-history-item__status--failed';
        el.innerHTML = `
          <span>${entry.channel === 'email' ? '📧' : '💬'} ${entry.recipient} (${entry.articles_count} articles)</span>
          <span class="alert-history-item__status ${statusCls}">${entry.status}</span>
        `;
        list.appendChild(el);
      });
    } catch (err) { console.warn('Failed to load alert history:', err); }
  }

  return { init, open, close, deleteConfig };
})();
