TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const fromEl = byId('from');
  const toEl = byId('to');
  const tbody = byId('rows');
  const pager = byId('pager');
  const state = { page: 1 };
  const range = defaultRange();
  fromEl.value = range.from;
  toEl.value = range.to;

  function render(d) {
    const s = d.summary;
    const row = byId('summaryRow');
    row.textContent = '';
    row.appendChild(statTile('Pesanan', s.orders));
    row.appendChild(statTile('Penjualan', formatRupiah(s.subtotal)));
    row.appendChild(statTile('Komisi', formatRupiah(s.commission)));
    row.appendChild(statTile('Penghasilan bersih', formatRupiah(s.net)));

    tbody.textContent = '';
    if (!d.sales.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 7, class: 'text-center text-muted py-4' }, 'Tidak ada penjualan pada rentang ini')));
      return;
    }
    d.sales.forEach((r) => {
      tbody.appendChild(h('tr', {},
        h('td', {}, formatDate(r.date)),
        h('td', {}, h('a', { href: '/farmer/order-detail.html?id=' + r.id }, r.invoiceNumber), h('div', { class: 'small text-muted' }, r.buyerName)),
        h('td', { class: 'text-end' }, String(r.itemCount)),
        h('td', { class: 'text-end' }, formatRupiah(r.subtotal)),
        h('td', { class: 'text-end' }, formatRupiah(r.commission)),
        h('td', { class: 'text-end' }, formatRupiah(r.net)),
        h('td', {}, SELLER_STATUS[r.status] || r.status)));
    });
  }

  async function load() {
    alertBox.classList.add('d-none');
    const params = new URLSearchParams({ from: fromEl.value, to: toEl.value, page: state.page, limit: 10 });
    try {
      const res = await apiRequest('/farmer/reports/sales?' + params.toString());
      render(res.data);
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  byId('applyBtn').addEventListener('click', () => { state.page = 1; load(); });
  byId('exportBtn').addEventListener('click', async () => {
    alertBox.classList.add('d-none');
    const params = new URLSearchParams({ from: fromEl.value, to: toEl.value });
    try {
      await downloadFile('/farmer/reports/sales/export?' + params.toString(), 'laporan-penjualan_' + fromEl.value + '_' + toEl.value + '.csv');
    } catch (err) {
      handleApiError(err, alertBox);
    }
  });

  load();
});
