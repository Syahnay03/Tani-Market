TC_READY.then(async (user) => {
  if (!user) return;

  const id = new URLSearchParams(window.location.search).get('id');
  const alertBox = byId('alertBox');
  const view = byId('orderView');
  if (!id) { showAlert(alertBox, 'Pesanan tidak ditemukan'); return; }

  function render(o) {
    view.textContent = '';
    const a = o.address;

    view.appendChild(
      h('div', { class: 'panel mb-3' },
        h('div', { class: 'd-flex justify-content-between flex-wrap gap-2' },
          h('div', {},
            h('div', { class: 'small text-muted' }, 'Invoice'),
            h('h5', { class: 'text-tc mb-1' }, o.invoiceNumber),
            h('div', { class: 'small text-muted' }, formatDateTime(o.createdAt))),
          h('div', {}, orderStatusBadge(o.status))),
        h('hr'),
        h('div', { class: 'row g-3' },
          h('div', { class: 'col-md-6' },
            h('div', { class: 'small text-muted' }, 'Pembeli'),
            h('div', { class: 'fw-semibold' }, o.buyer.name),
            h('div', { class: 'small' }, o.buyer.email + (o.buyer.phone ? ' · ' + o.buyer.phone : ''))),
          h('div', { class: 'col-md-6' },
            h('div', { class: 'small text-muted' }, 'Alamat pengiriman'),
            h('div', { class: 'fw-semibold' }, a.recipientName + ' · ' + a.phone),
            h('div', { class: 'small' }, a.street + ', ' + a.city + ', ' + a.province + ' ' + a.postalCode),
            a.mapsUrl ? h('div', { class: 'small' }, h('a', { href: a.mapsUrl, target: '_blank', rel: 'noopener' }, 'Lihat di Google Maps')) : null)),
        o.notes ? h('div', { class: 'small text-muted mt-2' }, 'Catatan pembeli: ' + o.notes) : null)
    );

    // Pembayaran
    const payBody = h('tbody', {});
    if (!o.payments.length) payBody.appendChild(h('tr', {}, h('td', { colspan: 5, class: 'text-center text-muted' }, 'Belum ada percobaan pembayaran')));
    o.payments.forEach((p) => {
      payBody.appendChild(h('tr', {},
        h('td', {}, formatDateTime(p.createdAt)),
        h('td', {}, methodText(p.method, p.channelLabel)),
        h('td', {}, formatRupiah(p.amount)),
        h('td', {}, paymentStatusBadge(p.status)),
        h('td', {}, p.hasProof
          ? h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', onClick: async () => { try { await openProof(p.id); } catch (e) { handleApiError(e, alertBox); } } }, 'Lihat bukti')
          : null)));
    });
    view.appendChild(
      h('div', { class: 'panel mb-3' },
        h('h6', { class: 'text-tc' }, 'Pembayaran'),
        h('div', { class: 'table-responsive' },
          h('table', { class: 'table table-sm align-middle mb-0' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Waktu'), h('th', {}, 'Metode'), h('th', {}, 'Jumlah'), h('th', {}, 'Status'), h('th', {}, 'Bukti'))),
            payBody)))
    );

    o.sellers.forEach((s) => {
      view.appendChild(
        h('div', { class: 'panel mb-3' },
          h('div', { class: 'd-flex justify-content-between mb-2' },
            h('div', { class: 'fw-semibold' }, s.farmer.farmName, s.farmer.city ? h('span', { class: 'text-muted fw-normal' }, ' · ' + s.farmer.city) : null),
            h('span', { class: 'badge bg-light text-dark border' }, SELLER_STATUS[s.status] || s.status)),
          s.items.map((it) =>
            h('div', { class: 'd-flex justify-content-between small mb-1' },
              h('span', {}, it.name + ' × ' + it.quantity + ' ' + (UNIT_LABEL[it.unit] || it.unit)),
              h('span', {}, formatRupiah(it.subtotal)))),
          h('div', { class: 'summary-line border-top pt-2 mt-2' }, h('span', {}, 'Subtotal toko'), h('span', {}, formatRupiah(s.subtotal))),
          h('div', { class: 'summary-line text-muted' }, h('span', {}, 'Komisi marketplace'), h('span', {}, formatRupiah(s.commissionAmount))),
          h('div', { class: 'summary-line text-muted' }, h('span', {}, 'Penghasilan bersih petani'), h('span', {}, formatRupiah(s.netAmount))),
          h('div', { class: 'summary-line text-muted' }, h('span', {}, 'Ongkos kirim' + (s.distanceKm !== null && s.distanceKm !== undefined ? ' (' + String(s.distanceKm).replace('.', ',') + ' km)' : '')), h('span', {}, formatRupiah(s.shippingCost))),
          s.shipment
            ? h('div', { class: 'bg-light rounded-3 p-2 mt-2 small' },
                h('div', { class: 'fw-semibold' }, 'Pengiriman' + (s.shipment.courier ? ': ' + s.shipment.courier : '') + (s.shipment.trackingNumber ? ' · Resi ' + s.shipment.trackingNumber : '')),
                s.shipment.logs.map((l) => h('div', { class: 'text-muted' }, formatDateTime(l.createdAt) + ' — ' + (l.note || l.status))))
            : null)
      );
    });

    view.appendChild(
      h('div', { class: 'panel' },
        h('div', { class: 'summary-line' }, h('span', {}, 'Subtotal produk'), h('span', {}, formatRupiah(o.subtotal))),
        h('div', { class: 'summary-line' }, h('span', {}, 'Total ongkos kirim'), h('span', {}, formatRupiah(o.shippingCost))),
        h('div', { class: 'summary-line summary-total' }, h('span', {}, 'Total'), h('span', {}, formatRupiah(o.totalAmount))))
    );
  }

  try {
    render((await apiRequest('/admin/orders/' + encodeURIComponent(id))).data.order);
  } catch (err) {
    handleApiError(err, alertBox);
  }
});
