TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const fromEl = byId('from');
  const toEl = byId('to');
  const range = defaultRange();
  fromEl.value = range.from;
  toEl.value = range.to;

  function render(d) {
    const s = d.summary;
    const row = byId('summaryRow');
    row.textContent = '';
    const col = 'col-6 col-md-4';
    row.appendChild(statTile('Pesanan terbayar', s.orders, null, col));
    row.appendChild(statTile('Nilai produk', formatRupiah(s.productSales), null, col));
    row.appendChild(statTile('Ongkos kirim', formatRupiah(s.shipping), null, col));
    row.appendChild(statTile('Total transaksi', formatRupiah(s.gmv), null, col));
    row.appendChild(statTile('Komisi diperoleh', formatRupiah(s.commissionEarned), null, col));
    row.appendChild(statTile('Komisi menunggu', formatRupiah(s.commissionPending), null, col));

    const tbody = byId('rows');
    tbody.textContent = '';
    if (!d.farmers.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 5, class: 'text-center text-muted py-4' }, 'Tidak ada penjualan pada rentang ini')));
      return;
    }
    d.farmers.forEach((f) => {
      tbody.appendChild(h('tr', {},
        h('td', {}, f.farmName),
        h('td', { class: 'text-end' }, String(f.orders)),
        h('td', { class: 'text-end' }, formatRupiah(f.sales)),
        h('td', { class: 'text-end' }, formatRupiah(f.commission)),
        h('td', { class: 'text-end' }, formatRupiah(f.net))));
    });
  }

  async function load() {
    alertBox.classList.add('d-none');
    const params = new URLSearchParams({ from: fromEl.value, to: toEl.value });
    try {
      render((await apiRequest('/admin/reports/sales?' + params.toString())).data);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  byId('applyBtn').addEventListener('click', load);
  byId('exportBtn').addEventListener('click', async () => {
    alertBox.classList.add('d-none');
    const params = new URLSearchParams({ from: fromEl.value, to: toEl.value });
    try {
      await downloadFile('/admin/reports/orders/export?' + params.toString(), 'laporan-transaksi_' + fromEl.value + '_' + toEl.value + '.csv');
    } catch (err) {
      handleApiError(err, alertBox);
    }
  });

  load();
});
