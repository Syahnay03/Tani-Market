TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const daysSel = byId('days');

  async function load() {
    alertBox.classList.add('d-none');
    try {
      const a = (await apiRequest('/farmer/analytics?days=' + daysSel.value)).data;
      const t = a.totals;
      const row = byId('summaryRow');
      row.textContent = '';
      row.appendChild(statTile('Penghasilan bersih diterima (' + t.ordersCompleted + ' pesanan selesai)', formatRupiah(t.netEarned)));
      row.appendChild(statTile('Menunggu pesanan selesai (' + t.ordersOpen + ' pesanan)', formatRupiah(t.netPending)));
      row.appendChild(statTile('Komisi yang sudah dipotong', formatRupiah(t.commissionPaid)));
      row.appendChild(statTile('Total penjualan kotor', formatRupiah(t.grossSales)));
      drawSalesChart('salesChart', a.chart, 'Penjualan');
      topProductsRows(byId('topRows'), a.topProducts);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  daysSel.addEventListener('change', load);
  load();
});
