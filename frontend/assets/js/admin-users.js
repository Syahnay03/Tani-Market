TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const roleSel = byId('filterRole');
  const statusSel = byId('filterStatus');
  const searchInput = byId('search');
  const state = { page: 1 };

  const ROLE = { ADMIN: 'bg-dark', FARMER: 'bg-success', BUYER: 'bg-primary' };

  async function toggle(u) {
    const next = !u.isActive;
    const verb = next ? 'Aktifkan' : 'Nonaktifkan';
    if (!window.confirm(verb + ' akun "' + u.name + '"?')) return;
    try {
      const res = await apiRequest('/admin/users/' + u.id + '/status', { method: 'PATCH', body: { isActive: next } });
      showAlert(alertBox, res.message, 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 6, class: 'text-center text-muted' }, 'Tidak ada pengguna')));
      return;
    }
    items.forEach((u) => {
      const isSelf = u.id === user.id;
      tbody.appendChild(
        h('tr', {},
          h('td', {}, u.name, isSelf ? h('span', { class: 'ms-1 small text-muted' }, '(Anda)') : null),
          h('td', {}, u.email),
          h('td', {}, h('span', { class: 'badge ' + (ROLE[u.role] || 'bg-secondary') }, u.role)),
          h('td', {}, h('span', { class: 'badge ' + (u.isActive ? 'bg-success' : 'bg-secondary') }, u.isActive ? 'Aktif' : 'Nonaktif')),
          h('td', {}, formatDate(u.createdAt)),
          h('td', {},
            isSelf ? null : h('button', {
              type: 'button',
              class: 'btn btn-sm ' + (u.isActive ? 'btn-outline-danger' : 'btn-tc'),
              onClick: () => toggle(u),
            }, u.isActive ? 'Nonaktifkan' : 'Aktifkan')
          )
        )
      );
    });
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (roleSel.value) params.set('role', roleSel.value);
    if (statusSel.value) params.set('status', statusSel.value);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    try {
      const res = await apiRequest('/admin/users?' + params.toString());
      render(res.data.users);
      renderPager(pager, res.meta, (p) => { state.page = p; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  roleSel.addEventListener('change', () => { state.page = 1; load(); });
  statusSel.addEventListener('change', () => { state.page = 1; load(); });
  searchInput.addEventListener('input', debounce(() => { state.page = 1; load(); }));

  load();
});
