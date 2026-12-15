TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const statusSel = byId('filterStatus');
  const state = { page: 1 };

  const STATUS = {
    PENDING: ['Menunggu pesanan selesai', 'bg-warning text-dark'],
    EARNED: ['Diperoleh', 'bg-success'],
    CANCELLED: ['Dibatalkan', 'bg-secondary'],
  };

  async function loadSummary() {
    try {
      const s = (await apiRequest('/admin/commissions/summary')).data.summary;
      const box = byId('summaryRow');
      box.textContent = '';
      box.appendChild(statTile('Komisi diperoleh (' + s.EARNED.count + ' pesanan)', formatRupiah(s.EARNED.amount), null, 'col-12 col-md-4'));
      box.appendChild(statTile('Menunggu pesanan selesai (' + s.PENDING.count + ')', formatRupiah(s.PENDING.amount), null, 'col-12 col-md-4'));
      box.appendChild(statTile('Dibatalkan (' + s.CANCELLED.count + ')', formatRupiah(s.CANCELLED.amount), null, 'col-12 col-md-4'));
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 6, class: 'text-center text-muted py-4' }, 'Belum ada data komisi')));
      return;
    }
    items.forEach((c) => {
      const [label, cls] = STATUS[c.status] || [c.status, 'bg-secondary'];
      tbody.appendChild(h('tr', {},
        h('td', {}, c.invoiceNumber, h('div', { class: 'small text-muted' }, formatDate(c.orderDate))),
        h('td', {}, c.farmName),
        h('td', {}, formatRupiah(c.base)),
        h('td', {}, c.rate + '%'),
        h('td', { class: 'fw-semibold' }, formatRupiah(c.amount)),
        h('td', {}, h('span', { class: 'badge ' + cls }, label))));
    });
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (statusSel.value) params.set('status', statusSel.value);
    try {
      const res = await apiRequest('/admin/commissions?' + params.toString());
      render(res.data.commissions);
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  statusSel.addEventListener('change', () => { state.page = 1; load(); });
  loadSummary();
  load();
});
