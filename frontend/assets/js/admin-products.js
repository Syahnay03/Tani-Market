TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const statusSel = byId('filterStatus');
  const searchInput = byId('search');
  const state = { page: 1 };

  async function moderate(p, status) {
    let reason;
    if (status === 'REJECTED') {
      reason = window.prompt('Alasan menolak/menurunkan produk "' + p.name + '" (min. 3 karakter):');
      if (reason === null) return;
    } else if (!window.confirm('Setujui produk "' + p.name + '"?')) {
      return;
    }
    try {
      const res = await apiRequest('/admin/products/' + p.id + '/moderate', { method: 'PATCH', body: { status, reason } });
      showAlert(alertBox, res.message, 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 6, class: 'text-center text-muted py-4' }, 'Tidak ada produk')));
      return;
    }
    items.forEach((p) => {
      const actions = [];
      if (p.status === 'PENDING_REVIEW' || p.status === 'REJECTED') {
        actions.push(h('button', { type: 'button', class: 'btn btn-sm btn-tc me-1', onClick: () => moderate(p, 'ACTIVE') }, 'Setujui'));
      }
      if (p.status !== 'REJECTED') {
        actions.push(h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => moderate(p, 'REJECTED') },
          p.status === 'PENDING_REVIEW' ? 'Tolak' : 'Turunkan'));
      }
      tbody.appendChild(
        h('tr', {},
          h('td', {},
            h('div', { class: 'd-flex gap-2 align-items-center' },
              productThumb(p.image),
              h('div', {}, h('div', { class: 'p-name' }, p.name), h('div', { class: 'small text-muted' }, p.category ? p.category.name : '-'))
            )
          ),
          h('td', {}, p.farmer ? p.farmer.farmName : '-', h('div', { class: 'small text-muted' }, p.farmer && p.farmer.ownerName ? p.farmer.ownerName : '')),
          h('td', {}, formatRupiah(p.price), h('div', { class: 'small text-muted' }, '/ ' + (UNIT_LABEL[p.unit] || p.unit))),
          h('td', {}, String(p.stock)),
          h('td', {}, productStatusBadge(p.status), p.rejectionReason ? h('div', { class: 'small text-danger mt-1' }, p.rejectionReason) : null),
          h('td', { class: 'text-nowrap' }, actions)
        )
      );
    });
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (statusSel.value) params.set('status', statusSel.value);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    try {
      const res = await apiRequest('/admin/products?' + params.toString());
      render(res.data.products);
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  statusSel.addEventListener('change', () => { state.page = 1; load(); });
  searchInput.addEventListener('input', debounce(() => { state.page = 1; load(); }));

  load();
});
