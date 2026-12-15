TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const listEl = byId('orderList');
  const pager = byId('pager');
  const tabsEl = byId('tabs');
  const qs = new URLSearchParams(window.location.search);

  const TABS = [
    ['', 'Semua'],
    ['PENDING_PAYMENT', 'Menunggu pembayaran'],
    ['PAID,PROCESSING', 'Diproses'],
    ['SHIPPED', 'Dikirim'],
    ['COMPLETED', 'Selesai'],
    ['CANCELLED', 'Dibatalkan'],
  ];
  let tab = qs.get('status') || '';
  if (!TABS.some((t) => t[0] === tab)) tab = '';
  const state = { page: 1 };

  function renderTabs() {
    tabsEl.textContent = '';
    TABS.forEach(([key, label]) => {
      tabsEl.appendChild(
        h('button', {
          type: 'button', class: 'tab-btn' + (tab === key ? ' active' : ''),
          onClick: () => { tab = key; state.page = 1; renderTabs(); load(); },
        }, label)
      );
    });
  }

  async function cancelOrder(o) {
    if (!window.confirm('Batalkan pesanan ' + o.invoiceNumber + '? Stok produk akan dikembalikan.')) return;
    try {
      await apiRequest('/orders/' + o.id + '/cancel', { method: 'POST' });
      showAlert(alertBox, 'Pesanan dibatalkan', 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function receive(s) {
    if (!window.confirm('Konfirmasi bahwa pesanan dari ' + s.farmer.farmName + ' sudah Anda terima dengan baik?')) return;
    try {
      await apiRequest('/orders/seller-orders/' + s.id + '/receive', { method: 'POST' });
      showAlert(alertBox, 'Terima kasih! Pesanan ditandai selesai. Anda dapat memberi ulasan.', 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function orderCard(o) {
    const canReview = o.sellers.some((s) => s.items.some((i) => i.canReview));
    return h('div', { class: 'panel mb-3' },
      h('div', { class: 'd-flex justify-content-between flex-wrap gap-2 mb-2' },
        h('div', {},
          h('a', { href: '/buyer/order-detail.html?id=' + o.id, class: 'fw-semibold' }, o.invoiceNumber),
          h('div', { class: 'small text-muted' }, formatDateTime(o.createdAt))
        ),
        h('div', { class: 'd-flex gap-1 align-items-start' },
          o.payment ? paymentStatusBadge(o.payment.status) : null,
          orderStatusBadge(o.status))
      ),
      o.status === 'PENDING_PAYMENT' && o.expiresAt
        ? h('div', { class: 'small text-danger mb-1' }, 'Bayar sebelum ' + formatDateTime(o.expiresAt))
        : null,
      o.sellers.map((s) =>
        h('div', { class: 'order-seller' },
          h('div', { class: 'd-flex justify-content-between align-items-center small text-muted mb-1' },
            h('span', {}, 'Toko: ' + s.farmer.farmName),
            h('span', {}, SELLER_STATUS[s.status] || s.status)),
          s.items.map((it) =>
            h('div', { class: 'd-flex gap-2 align-items-center mb-2' },
              productThumb(it.image),
              h('div', { class: 'flex-grow-1' },
                h('div', {}, it.name),
                h('div', { class: 'small text-muted' }, it.quantity + ' × ' + formatRupiah(it.price))),
              h('div', {}, formatRupiah(it.subtotal))
            )
          ),
          s.shipment && s.shipment.courier
            ? h('div', { class: 'small text-muted' }, 'Kurir: ' + s.shipment.courier + (s.shipment.trackingNumber ? ' · Resi: ' + s.shipment.trackingNumber : ''))
            : null,
          s.canReceive
            ? h('button', { type: 'button', class: 'btn btn-sm btn-tc mt-1', onClick: () => receive(s) }, 'Pesanan diterima')
            : null
        )
      ),
      h('div', { class: 'd-flex justify-content-between align-items-center border-top pt-2 mt-2 flex-wrap gap-2' },
        h('div', {}, 'Total: ', h('strong', {}, formatRupiah(o.totalAmount))),
        h('div', { class: 'd-flex gap-2 flex-wrap' },
          o.canPay ? h('a', { href: '/buyer/payment.html?orderId=' + o.id, class: 'btn btn-sm btn-tc' }, 'Bayar sekarang') : null,
          canReview ? h('a', { href: '/buyer/reviews.html', class: 'btn btn-sm btn-outline-tc' }, 'Beri ulasan') : null,
          h('a', { href: '/buyer/order-detail.html?id=' + o.id, class: 'btn btn-sm btn-outline-tc' }, 'Lihat detail'),
          o.canCancel ? h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => cancelOrder(o) }, 'Batalkan') : null
        )
      )
    );
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 5 });
    if (tab) params.set('status', tab);
    try {
      const res = await apiRequest('/orders?' + params.toString());
      listEl.textContent = '';
      if (!res.data.orders.length) {
        listEl.appendChild(h('div', { class: 'panel text-center text-muted py-5' }, 'Belum ada pesanan pada kategori ini.'));
        pager.textContent = '';
        return;
      }
      res.data.orders.forEach((o) => listEl.appendChild(orderCard(o)));
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  renderTabs();
  load();
});
