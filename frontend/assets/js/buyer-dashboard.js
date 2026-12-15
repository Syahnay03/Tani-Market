TC_READY.then(async (user) => {
  if (!user) return;
  const alertBox = byId('alertBox');

  let data;
  try {
    data = (await apiRequest('/buyer/dashboard')).data;
  } catch (err) {
    return handleApiError(err, alertBox);
  }
  const o = data.orders;

  const row = byId('statRow');
  row.appendChild(statTile('Total pesanan', o.total, '/buyer/orders.html'));
  row.appendChild(statTile('Menunggu pembayaran', o.pendingPayment, '/buyer/orders.html?status=PENDING_PAYMENT'));
  row.appendChild(statTile('Diproses', o.processing, '/buyer/orders.html?status=PAID,PROCESSING'));
  row.appendChild(statTile('Dikirim', o.shipped, '/buyer/orders.html?status=SHIPPED'));
  row.appendChild(statTile('Selesai', o.completed, '/buyer/orders.html?status=COMPLETED'));
  row.appendChild(statTile('Dibatalkan', o.cancelled, '/buyer/orders.html?status=CANCELLED'));

  // Grafik komposisi status pesanan
  const chartCanvas = byId('statusChart');
  if (o.total === 0) {
    const box = chartCanvas.parentElement;
    box.textContent = '';
    box.appendChild(h('div', { class: 'text-muted small text-center py-4' }, 'Grafik akan tampil setelah Anda membuat pesanan.'));
  } else {
    drawDoughnut(
      'statusChart',
      ['Menunggu pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'],
      [o.pendingPayment, o.processing, o.shipped, o.completed, o.cancelled],
      ['#F59E0B', '#0D6EFD', '#0DCAF0', '#16A34A', '#9CA3AF']
    );
  }

  const rows = byId('recentRows');
  if (!data.recentOrders.length) {
    rows.appendChild(h('tr', {}, h('td', { colspan: 4, class: 'text-center text-muted py-3' }, 'Belum ada pesanan. Mulai belanja untuk melihat pesanan Anda di sini.')));
  } else {
    data.recentOrders.forEach((ord) => {
      rows.appendChild(
        h('tr', {},
          h('td', {}, h('a', { href: '/buyer/order-detail.html?id=' + ord.id }, ord.invoiceNumber)),
          h('td', {}, formatDateTime(ord.createdAt)),
          h('td', {}, orderStatusBadge(ord.status)),
          h('td', { class: 'text-end' }, formatRupiah(ord.totalAmount))));
    });
  }
});
