TC_READY.then(async (user) => {
  if (!user) return;

  const qs = new URLSearchParams(window.location.search);
  const id = qs.get('id');
  const alertBox = byId('alertBox');
  const view = byId('orderView');

  if (qs.get('paid')) showAlert(alertBox, 'Pembayaran simulasi berhasil. Pesanan Anda akan segera diproses oleh penjual.', 'success');
  if (!id) { showAlert(alertBox, 'Pesanan tidak ditemukan'); return; }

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
    if (!window.confirm('Konfirmasi bahwa pesanan dari ' + s.farmer.farmName + ' sudah Anda terima?')) return;
    try {
      await apiRequest('/orders/seller-orders/' + s.id + '/receive', { method: 'POST' });
      showAlert(alertBox, 'Terima kasih! Pesanan ditandai selesai.', 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function shipmentBlock(s) {
    if (!s.shipment) return null;
    const sh = s.shipment;
    return h('div', { class: 'bg-light rounded-3 p-2 mt-2 small' },
      h('div', { class: 'fw-semibold' }, 'Pengiriman' + (sh.courier ? ': ' + sh.courier : '') + (sh.trackingNumber ? ' · Resi ' + sh.trackingNumber : '')),
      sh.logs.map((l) => h('div', { class: 'text-muted' }, formatDateTime(l.createdAt) + ' — ' + (l.note || l.status)))
    );
  }

  function render(o) {
    view.textContent = '';
    const a = o.address;

    view.appendChild(
      h('div', { class: 'panel mb-3' },
        h('div', { class: 'd-flex justify-content-between flex-wrap gap-2 align-items-start' },
          h('div', {},
            h('div', { class: 'small text-muted' }, 'Invoice'),
            h('h5', { class: 'text-tc mb-1' }, o.invoiceNumber),
            h('div', { class: 'small text-muted' }, formatDateTime(o.createdAt))
          ),
          h('div', { class: 'text-end d-flex gap-1' }, o.payment ? paymentStatusBadge(o.payment.status) : null, orderStatusBadge(o.status))
        ),
        o.status === 'PENDING_PAYMENT' && o.expiresAt
          ? h('div', { class: 'small text-danger mt-2' }, 'Batas waktu pembayaran: ' + formatDateTime(o.expiresAt))
          : null,
        o.payment && o.payment.status === 'FAILED' && o.payment.rejectionReason
          ? h('div', { class: 'small text-danger mt-1' }, 'Pembayaran sebelumnya ditolak: ' + o.payment.rejectionReason)
          : null
      )
    );

    view.appendChild(
      h('div', { class: 'panel mb-3' },
        h('h6', { class: 'text-tc' }, 'Alamat Pengiriman'),
        h('div', { class: 'fw-semibold' }, a.recipientName + ' · ' + a.phone),
        h('div', {}, a.street + ', ' + a.city + ', ' + a.province + ' ' + a.postalCode),
        o.notes ? h('div', { class: 'small text-muted mt-2' }, 'Catatan: ' + o.notes) : null
      )
    );

    o.sellers.forEach((s) => {
      view.appendChild(
        h('div', { class: 'panel mb-3' },
          h('div', { class: 'd-flex justify-content-between mb-2' },
            h('div', { class: 'fw-semibold' }, h('a', { href: '/pages/farmer.html?id=' + s.farmer.id }, s.farmer.farmName)),
            h('span', { class: 'badge bg-light text-dark border' }, SELLER_STATUS[s.status] || s.status)
          ),
          s.items.map((it) =>
            h('div', { class: 'd-flex gap-2 align-items-center mb-2' },
              productThumb(it.image),
              h('div', { class: 'flex-grow-1' },
                h('a', { href: '/pages/product.html?id=' + it.productId, class: 'p-name' }, it.name),
                h('div', { class: 'small text-muted' }, it.quantity + ' ' + (UNIT_LABEL[it.unit] || it.unit) + ' × ' + formatRupiah(it.price)),
                it.reviewed ? h('div', { class: 'small text-warning' }, stars(it.rating) + ' ', h('span', { class: 'text-muted' }, 'sudah diulas')) : null,
                it.canReview ? h('a', { href: '/buyer/reviews.html', class: 'small' }, 'Beri ulasan') : null
              ),
              h('div', {}, formatRupiah(it.subtotal))
            )
          ),
          shipmentBlock(s),
          h('div', { class: 'summary-line border-top pt-2 mt-2' }, h('span', {}, 'Subtotal toko'), h('span', {}, formatRupiah(s.subtotal))),
          h('div', { class: 'summary-line' }, h('span', {}, 'Ongkos kirim' + (s.distanceKm !== null && s.distanceKm !== undefined ? ' (' + String(s.distanceKm).replace('.', ',') + ' km)' : '')), h('span', {}, formatRupiah(s.shippingCost))),
          s.canReceive
            ? h('button', { type: 'button', class: 'btn btn-tc btn-sm mt-2 no-print', onClick: () => receive(s) }, 'Pesanan diterima')
            : null
        )
      );
    });

    view.appendChild(
      h('div', { class: 'panel' },
        h('div', { class: 'summary-line' }, h('span', {}, 'Subtotal produk'), h('span', {}, formatRupiah(o.subtotal))),
        h('div', { class: 'summary-line' }, h('span', {}, 'Total ongkos kirim'), h('span', {}, formatRupiah(o.shippingCost))),
        h('div', { class: 'summary-line summary-total' }, h('span', {}, 'Total pembayaran'), h('span', {}, formatRupiah(o.totalAmount))),
        h('div', { class: 'd-flex gap-2 mt-3 no-print flex-wrap' },
          o.canPay ? h('a', { href: '/buyer/payment.html?orderId=' + o.id, class: 'btn btn-tc btn-sm' }, 'Bayar sekarang') : null,
          o.payment && o.payment.status === 'WAITING_CONFIRMATION'
            ? h('a', { href: '/buyer/payment.html?orderId=' + o.id, class: 'btn btn-outline-tc btn-sm' }, 'Lihat status pembayaran')
            : null,
          h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: () => window.print() }, 'Cetak invoice'),
          o.canCancel ? h('button', { type: 'button', class: 'btn btn-outline-danger btn-sm', onClick: () => cancelOrder(o) }, 'Batalkan pesanan') : null,
          h('a', { href: '/buyer/orders.html', class: 'btn btn-outline-secondary btn-sm' }, 'Kembali ke pesanan')
        )
      )
    );
  }

  async function load() {
    try {
      render((await apiRequest('/orders/' + encodeURIComponent(id))).data.order);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }
  load();
});
