TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const daysSel = byId('days');

  function render(d) {
    const todo = byId('todoRow');
    todo.textContent = '';
    todo.appendChild(statTile('Petani menunggu verifikasi', d.attention.pendingFarmers, '/admin/farmers.html'));
    todo.appendChild(statTile('Produk menunggu review', d.attention.pendingProducts, '/admin/products.html'));
    todo.appendChild(statTile('Pembayaran menunggu verifikasi', d.attention.waitingPayments, '/admin/payments.html'));
    todo.appendChild(statTile('Pesanan belum dibayar', d.attention.unpaidOrders, '/admin/orders.html?status=PENDING_PAYMENT'));

    const t = d.totals;
    const stats = byId('statRow');
    stats.textContent = '';
    const col = 'col-6 col-md-4';
    stats.appendChild(statTile('Total pengguna', t.users, '/admin/users.html', col));
    stats.appendChild(statTile('Total petani', t.farmers, '/admin/users.html', col));
    stats.appendChild(statTile('Total pembeli', t.buyers, '/admin/users.html', col));
    stats.appendChild(statTile('Produk aktif (dari ' + t.productsTotal + ')', t.productsActive, '/admin/products.html', col));
    stats.appendChild(statTile('Total transaksi', t.transactions, '/admin/orders.html', col));
    stats.appendChild(statTile('Nilai penjualan', formatRupiah(t.salesValue), '/admin/reports.html', col));

    drawSalesChart('salesChart', d.chart, 'Nilai transaksi');
    topProductsRows(byId('topRows'), d.topProducts);
  }

  async function load() {
    alertBox.classList.add('d-none');
    try {
      render((await apiRequest('/admin/dashboard?days=' + daysSel.value)).data);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  daysSel.addEventListener('change', load);
  load();
});
