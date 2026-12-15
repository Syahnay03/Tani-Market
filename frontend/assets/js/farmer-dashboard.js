TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const banner = byId('verifBanner');
  const daysSel = byId('days');

  const status = user.farmerProfile && user.farmerProfile.verificationStatus;
  if (status === 'PENDING') {
    showAlert(banner, 'Akun toko Anda sedang menunggu verifikasi admin. Setelah disetujui, Anda dapat menambah produk.', 'warning');
  } else if (status === 'REJECTED') {
    showAlert(banner, 'Verifikasi akun toko Anda ditolak. Hubungi administrator untuk informasi lebih lanjut.', 'danger');
  }

  let data;
  let orders;
  try {
    const [d, o] = await Promise.all([apiRequest('/farmer/dashboard'), apiRequest('/farmer/orders/summary')]);
    data = d.data;
    orders = o.data.counts;
  } catch (err) {
    return handleApiError(err, alertBox);
  }
  const p = data.products;

  if (p.rejected > 0) {
    showAlert(alertBox, p.rejected + ' produk Anda ditolak admin. Perbaiki lalu simpan agar diajukan ulang.', 'warning');
  }

  const todo = byId('todoRow');
  todo.appendChild(statTile('Perlu diproses', orders.toProcess, '/farmer/orders.html?tab=toProcess'));
  todo.appendChild(statTile('Siap dikirim', orders.processing, '/farmer/orders.html?tab=processing'));
  todo.appendChild(statTile('Sedang dikirim', orders.shipped, '/farmer/orders.html?tab=shipped'));
  todo.appendChild(statTile('Belum dibayar pembeli', orders.unpaid, '/farmer/orders.html?tab=unpaid'));

  const stats = byId('statRow');
  stats.appendChild(statTile('Total produk', p.total, '/farmer/products.html'));
  stats.appendChild(statTile('Produk aktif', p.active, '/farmer/products.html?status=ACTIVE'));
  stats.appendChild(statTile('Produk menunggu review', p.pending, '/farmer/products.html?status=PENDING_REVIEW'));
  stats.appendChild(statTile('Stok menipis / habis', p.lowStock + p.outOfStock, '/farmer/inventory.html?lowStock=true'));

  const TYPE = { INITIAL: 'Stok awal', RESTOCK: 'Tambah stok', ADJUSTMENT: 'Penyesuaian', SALE: 'Penjualan', CANCEL_RETURN: 'Pembatalan' };
  const rows = byId('logRows');
  if (!data.recentStockLogs.length) {
    rows.appendChild(h('tr', {}, h('td', { colspan: 4, class: 'text-center text-muted' }, 'Belum ada aktivitas stok')));
  } else {
    data.recentStockLogs.forEach((l) => {
      rows.appendChild(
        h('tr', {},
          h('td', {}, formatDateTime(l.createdAt)),
          h('td', {}, l.product.name),
          h('td', {}, TYPE[l.type] || l.type),
          h('td', { class: l.quantityChange >= 0 ? 'text-success' : 'text-danger' },
            (l.quantityChange > 0 ? '+' : '') + l.quantityChange + ' (stok: ' + l.stockAfter + ')')));
    });
  }

  // Penjualan dan grafik
  async function loadSales() {
    try {
      const a = (await apiRequest('/farmer/analytics?days=' + daysSel.value)).data;
      const row = byId('salesRow');
      row.textContent = '';
      row.appendChild(statTile('Total penjualan', formatRupiah(a.totals.grossSales), '/farmer/earnings.html'));
      row.appendChild(statTile('Penghasilan bersih diterima', formatRupiah(a.totals.netEarned), '/farmer/earnings.html'));
      row.appendChild(statTile('Menunggu pesanan selesai', formatRupiah(a.totals.netPending), '/farmer/earnings.html'));
      row.appendChild(statTile('Pesanan masuk (aktif)', a.totals.ordersCompleted + a.totals.ordersOpen, '/farmer/orders.html'));
      drawSalesChart('salesChart', a.chart, 'Penjualan');
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }
  daysSel.addEventListener('change', loadSales);
  loadSales();
});
