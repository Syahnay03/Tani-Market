/* Penjaga halaman dashboard: cek token, cek role, isi data pengguna, logout, notifikasi.
   Menyediakan window.TC_READY (Promise -> user, atau null jika dialihkan). */

function initNotifications() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (!logoutBtn || typeof h !== 'function') return;

  const inTopbar = Boolean(document.querySelector('.seller-top'));
  const countEl = h('span', { class: 'notif-count d-none' }, '0');
  const btn = inTopbar
    ? h('button', { type: 'button', class: 'notif-btn', 'aria-label': 'Notifikasi' }, '🔔', countEl)
    : h('button', { type: 'button', class: 'nav-item notif-nav' }, 'Notifikasi', countEl);
  logoutBtn.parentNode.insertBefore(btn, logoutBtn);

  const panel = h('div', { class: 'notif-panel d-none' });
  document.body.appendChild(panel);

  function setCount(n) {
    countEl.textContent = n > 99 ? '99+' : String(n);
    countEl.classList.toggle('d-none', n < 1);
  }

  async function refreshCount() {
    try {
      setCount((await apiRequest('/notifications/unread-count')).data.unread);
    } catch (e) { /* abaikan */ }
  }

  async function markRead(n, el) {
    if (n.isRead) return;
    try {
      await apiRequest('/notifications/' + n.id + '/read', { method: 'PATCH' });
      n.isRead = true;
      el.classList.remove('unread');
      refreshCount();
    } catch (e) { /* abaikan */ }
  }

  async function loadPanel() {
    panel.textContent = '';
    const readAll = h('button', {
      type: 'button', class: 'btn btn-sm btn-link p-0',
      onClick: async () => {
        try { await apiRequest('/notifications/read-all', { method: 'POST' }); loadPanel(); refreshCount(); } catch (e) { /* abaikan */ }
      },
    }, 'Tandai semua dibaca');
    panel.appendChild(h('div', { class: 'notif-head' }, h('span', {}, 'Notifikasi'), readAll));

    try {
      const res = await apiRequest('/notifications?limit=10');
      const items = res.data.notifications;
      setCount(res.data.unread);
      if (!items.length) {
        panel.appendChild(h('div', { class: 'p-4 text-center text-muted small' }, 'Belum ada notifikasi'));
        return;
      }
      items.forEach((n) => {
        const el = h('div', { class: 'notif-item' + (n.isRead ? '' : ' unread') },
          h('div', { class: 't' }, n.title),
          h('div', {}, n.message),
          h('div', { class: 'small text-muted' }, new Date(n.createdAt).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })));
        el.addEventListener('click', () => markRead(n, el));
        panel.appendChild(el);
      });
    } catch (e) {
      panel.appendChild(h('div', { class: 'p-3 text-danger small' }, e.message));
    }
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = panel.classList.toggle('d-none') === false;
    if (open) loadPanel();
  });
  document.addEventListener('click', (e) => {
    if (!panel.classList.contains('d-none') && !panel.contains(e.target)) panel.classList.add('d-none');
  });

  refreshCount();
  setInterval(refreshCount, 60 * 1000);
}

window.TC_READY = (async function () {
  const requiredRole = document.body.dataset.role;

  function toLogin() {
    Auth.clear();
    window.location.replace('/pages/login.html');
    return null;
  }

  if (!Auth.getToken()) return toLogin();

  let user;
  try {
    const res = await apiRequest('/auth/me');
    user = res.data.user;
    Auth.save(Auth.getToken(), user);
  } catch (err) {
    return toLogin();
  }

  // Role tidak sesuai halaman: arahkan ke dashboard miliknya
  if (user.role !== requiredRole) {
    window.location.replace(Auth.homeFor(user.role));
    return null;
  }

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText('userName', user.name);
  setText('userEmail', user.email);
  setText('userRole', user.role);

  if (user.farmerProfile) {
    setText('farmName', user.farmerProfile.farmName);
    const status = user.farmerProfile.verificationStatus;
    const labels = { PENDING: 'Menunggu verifikasi admin', APPROVED: 'Terverifikasi', REJECTED: 'Ditolak' };
    const classes = { PENDING: 'bg-warning text-dark', APPROVED: 'bg-success', REJECTED: 'bg-danger' };
    setText('verifStatus', labels[status] || status);
    const badge = document.getElementById('verifBadge');
    if (badge) {
      badge.textContent = labels[status] || status;
      badge.className = 'badge ' + (classes[status] || 'bg-secondary');
    }
  }

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try { await apiRequest('/auth/logout', { method: 'POST' }); } catch (e) { /* abaikan */ }
    Auth.clear();
    window.location.href = '/pages/login.html';
  });

  initNotifications();
  document.body.classList.remove('guard');
  return user;
})();
