TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const statusSel = byId('filterStatus');
  const searchInput = byId('search');
  const state = { page: 1 };

  const preset = new URLSearchParams(window.location.search).get('status');
  if (preset) statusSel.value = preset;

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 6, class: 'text-center text-muted py-4' }, 'Tidak ada pesanan')));
      return;
    }
    items.forEach((o) => {
      tbody.appendChild(
        h('tr', {},
          h('td', {}, h('a', { href: '/admin/order-detail.html?id=' + o.id }, o.invoiceNumber),
            h('div', { class: 'small text-muted' }, formatDateTime(o.createdAt))),
          h('td', {}, o.buyer.name, h('div', { class: 'small text-muted' }, o.buyer.email)),
          h('td', {}, formatRupiah(o.totalAmount), h('div', { class: 'small text-muted' }, o.sellerCount + ' toko')),
          h('td', {}, orderStatusBadge(o.status)),
          h('td', {}, o.paymentStatus ? paymentStatusBadge(o.paymentStatus) : h('span', { class: 'text-muted small' }, '-'),
            o.paymentMethod ? h('div', { class: 'small text-muted' }, METHOD_LABEL[o.paymentMethod] || o.paymentMethod) : null),
          h('td', {}, h('a', { href: '/admin/order-detail.html?id=' + o.id, class: 'btn btn-sm btn-outline-tc' }, 'Detail'))
        )
      );
    });
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (statusSel.value) params.set('status', statusSel.value);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    try {
      const res = await apiRequest('/admin/orders?' + params.toString());
      render(res.data.orders);
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  statusSel.addEventListener('change', () => { state.page = 1; load(); });
  searchInput.addEventListener('input', debounce(() => { state.page = 1; load(); }));
  load();
});
