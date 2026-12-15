TC_READY.then(async (user) => {
  if (!user) return;

  const id = new URLSearchParams(window.location.search).get('id');
  const alertBox = byId('alertBox');
  const view = byId('orderView');
  byId('navOrders').classList.add('active');

  if (!id) { showAlert(alertBox, 'Pesanan tidak ditemukan'); return; }

  async function act(path, body, okMsg) {
    alertBox.classList.add('d-none');
    try {
      const res = await apiRequest('/farmer/orders/' + id + path, { method: 'POST', body });
      showAlert(alertBox, okMsg, 'success');
      render(res.data.order);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function shipForm() {
    const courier = h('select', { class: 'form-select' }, COURIERS.map((c) => h('option', { value: c }, c)));
    const tracking = h('input', { class: 'form-control', maxlength: 80, placeholder: 'Nomor resi' });
    const note = h('input', { class: 'form-control', maxlength: 255, placeholder: 'Catatan (opsional)' });
    const trackingWrap = h('div', { class: 'col-md-4' }, h('label', { class: 'form-label' }, 'Nomor resi'), tracking);
    function sync() {
      const own = courier.value === 'Kurir Toko';
      tracking.placeholder = own ? 'Tidak wajib untuk kurir toko' : 'Nomor resi';
    }
    courier.addEventListener('change', sync);
    const btn = h('button', { type: 'submit', class: 'btn btn-tc' }, 'Kirim pesanan');
    const form = h('form', { class: 'mt-3' },
      h('div', { class: 'row g-2' },
        h('div', { class: 'col-md-4' }, h('label', { class: 'form-label' }, 'Kurir'), courier),
        trackingWrap,
        h('div', { class: 'col-md-4' }, h('label', { class: 'form-label' }, 'Catatan'), note),
        h('div', { class: 'col-12' }, btn))
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      act('/ship', { courier: courier.value, trackingNumber: tracking.value, note: note.value }, 'Pesanan ditandai dikirim. Pembeli diberi tahu.');
    });
    return form;
  }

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
          h('div', { class: 'd-flex gap-1 align-items-start' }, o.paymentStatus ? paymentStatusBadge(o.paymentStatus) : null, sellerStatusBadge(o)))
      )
    );

    view.appendChild(
      h('div', { class: 'panel mb-3' },
        h('h6', { class: 'text-tc' }, 'Penerima'),
        h('div', { class: 'fw-semibold' }, a.recipientName + ' · ' + a.phone),
        h('div', {}, a.street + ', ' + a.city + ', ' + a.province + ' ' + a.postalCode),
        a.mapsUrl ? h('div', { class: 'small mt-1' }, h('a', { href: a.mapsUrl, target: '_blank', rel: 'noopener' }, 'Buka lokasi di Google Maps'), o.distanceKm !== null && o.distanceKm !== undefined ? ' · perkiraan jarak ' + String(o.distanceKm).replace('.', ',') + ' km' : '') : null,
        o.notes ? h('div', { class: 'small text-muted mt-2' }, 'Catatan pembeli: ' + o.notes) : null)
    );

    view.appendChild(
      h('div', { class: 'panel mb-3' },
        h('h6', { class: 'text-tc' }, 'Produk Dipesan'),
        o.items.map((it) =>
          h('div', { class: 'd-flex gap-2 align-items-center mb-2' },
            productThumb(it.image),
            h('div', { class: 'flex-grow-1' },
              h('div', {}, it.name),
              h('div', { class: 'small text-muted' }, it.quantity + ' ' + (UNIT_LABEL[it.unit] || it.unit) + ' × ' + formatRupiah(it.price))),
            h('div', {}, formatRupiah(it.subtotal)))
        ),
        h('div', { class: 'summary-line border-top pt-2' }, h('span', {}, 'Subtotal'), h('span', {}, formatRupiah(o.subtotal))),
        h('div', { class: 'summary-line text-muted' }, h('span', {}, 'Komisi marketplace'), h('span', {}, '− ' + formatRupiah(o.commissionAmount))),
        h('div', { class: 'summary-line summary-total' }, h('span', {}, 'Penghasilan bersih'), h('span', {}, formatRupiah(o.netAmount))),
        h('div', { class: 'small text-muted mt-1' }, 'Ongkos kirim ' + formatRupiah(o.shippingCost) + ' dibayar pembeli untuk biaya pengiriman.'))
    );

    // Panel aksi dan pengiriman
    const ship = h('div', { class: 'panel mb-3' }, h('h6', { class: 'text-tc' }, 'Pengiriman'));
    if (o.status === 'PENDING' && o.orderStatus === 'PENDING_PAYMENT') {
      ship.appendChild(h('p', { class: 'text-muted mb-0' }, 'Menunggu pembeli menyelesaikan pembayaran. Pesanan baru dapat diproses setelah lunas.'));
    } else if (o.status === 'PENDING') {
      ship.appendChild(h('p', {}, 'Pesanan sudah dibayar. Proses pesanan untuk mulai mengemas barang.'));
      ship.appendChild(h('button', { type: 'button', class: 'btn btn-tc', onClick: () => act('/process', undefined, 'Pesanan sedang diproses.') }, 'Proses pesanan'));
    } else if (o.status === 'PROCESSING') {
      ship.appendChild(h('p', { class: 'mb-0' }, 'Pesanan sedang dikemas. Isi data kurir setelah barang siap dikirim.'));
      ship.appendChild(shipForm());
    } else if (o.shipment) {
      const sh = o.shipment;
      ship.appendChild(h('div', { class: 'info-row' }, h('span', {}, 'Kurir'), h('span', {}, sh.courier || '-')));
      ship.appendChild(h('div', { class: 'info-row' }, h('span', {}, 'No. resi'), h('span', {}, sh.trackingNumber || '-')));
      ship.appendChild(h('div', { class: 'info-row' }, h('span', {}, 'Status'), h('span', {}, sh.status)));

      if (o.status === 'SHIPPED') {
        const btns = h('div', { class: 'd-flex gap-2 mt-3' });
        if (sh.status === 'SHIPPED') {
          btns.appendChild(h('button', { type: 'button', class: 'btn btn-outline-tc btn-sm', onClick: () => act('/shipment', { status: 'IN_TRANSIT' }, 'Status: dalam perjalanan') }, 'Tandai dalam perjalanan'));
        }
        btns.appendChild(h('button', { type: 'button', class: 'btn btn-tc btn-sm', onClick: () => act('/shipment', { status: 'DELIVERED' }, 'Status: paket tiba') }, 'Tandai paket tiba'));
        ship.appendChild(btns);
        ship.appendChild(h('div', { class: 'small text-muted mt-2' }, 'Pesanan selesai setelah pembeli mengonfirmasi penerimaan.'));
      }
    }
    if (o.shipment && o.shipment.logs.length) {
      ship.appendChild(h('hr'));
      ship.appendChild(h('div', { class: 'small fw-semibold mb-1' }, 'Riwayat pengiriman'));
      o.shipment.logs.forEach((l) => ship.appendChild(h('div', { class: 'small text-muted' }, formatDateTime(l.createdAt) + ' — ' + (l.note || l.status))));
    }
    view.appendChild(ship);
  }

  try {
    render((await apiRequest('/farmer/orders/' + encodeURIComponent(id))).data.order);
  } catch (err) {
    handleApiError(err, alertBox);
  }
});
