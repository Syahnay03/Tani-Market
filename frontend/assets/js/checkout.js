Site.render('cart');
(async () => {
  const user = await Site.requireBuyer();
  if (!user) return;

  const alertBox = byId('alertBox');
  const addrBox = byId('addressList');
  const addFormBox = byId('addressFormBox');
  const addBtn = byId('addAddressBtn');
  const sumEl = byId('summary');
  const notesEl = byId('notes');

  let addresses = [];
  let selectedId = null;
  let preview = null;
  let placing = false;

  function renderAddresses() {
    addrBox.textContent = '';
    if (!addresses.length) {
      addrBox.appendChild(h('p', { class: 'text-muted' }, 'Anda belum memiliki alamat. Tambahkan alamat pengiriman terlebih dahulu.'));
      return;
    }
    addresses.forEach((a) => {
      const selected = a.id === selectedId;
      addrBox.appendChild(
        h('label', { class: 'addr-card mb-2' + (selected ? ' selected' : '') },
          h('div', { class: 'd-flex gap-2' },
            h('input', { type: 'radio', name: 'addr', checked: selected, onChange: () => { selectedId = a.id; renderAddresses(); loadPreview(); } }),
            h('div', {},
              h('div', { class: 'fw-semibold' }, a.label, a.isDefault ? h('span', { class: 'badge bg-success ms-2' }, 'Utama') : null),
              h('div', {}, a.recipientName + ' · ' + a.phone),
              h('div', { class: 'small text-muted' }, a.street + ', ' + a.city + ', ' + a.province + ' ' + a.postalCode),
              a.hasPin
                ? h('div', { class: 'small mt-1' }, h('span', { class: 'badge bg-success pin-badge' }, 'Lokasi peta tersimpan'))
                : h('div', { class: 'small mt-1' },
                    h('span', { class: 'badge bg-warning text-dark pin-badge me-2' }, 'Belum ada titik lokasi'),
                    h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc py-0', onClick: (e) => { e.preventDefault(); openEdit(a); } }, 'Tandai di peta'))
            )
          )
        )
      );
    });
  }

  function renderSummary() {
    sumEl.textContent = '';
    sumEl.appendChild(h('h6', { class: 'text-tc mb-3' }, 'Ringkasan Pesanan'));

    preview.groups.forEach((g) => {
      const items = g.items.filter((i) => i.available);
      if (!items.length) return;
      sumEl.appendChild(
        h('div', { class: 'mb-3' },
          h('div', { class: 'small fw-semibold text-tc mb-1' }, g.farmer.farmName),
          items.map((i) => h('div', { class: 'summary-line' },
            h('span', {}, i.product.name + ' × ' + i.quantity),
            h('span', {}, formatRupiah(i.lineTotal)))),
          h('div', { class: 'summary-line text-muted' },
            h('span', {}, 'Ongkos kirim' + (g.distanceKm !== null && g.distanceKm !== undefined ? ' (' + String(g.distanceKm).replace('.', ',') + ' km)' : '')),
            h('span', {}, g.shippingBasis === 'PENDING' ? '-' : formatRupiah(g.shippingCost))),
          g.shippingNote ? h('div', { class: 'small text-warning-emphasis' }, g.shippingNote) : null
        )
      );
    });

    sumEl.appendChild(h('div', { class: 'summary-line' }, h('span', {}, 'Subtotal'), h('span', {}, formatRupiah(preview.subtotal))));
    sumEl.appendChild(h('div', { class: 'summary-line' }, h('span', {}, 'Total ongkos kirim'), h('span', {}, formatRupiah(preview.shippingTotal))));
    sumEl.appendChild(h('div', { class: 'summary-line summary-total' }, h('span', {}, 'Total'), h('span', {}, formatRupiah(preview.total))));

    const ready = selectedId && !preview.hasIssues && preview.totalQuantity > 0 && !(preview.blockers && preview.blockers.length);
    sumEl.appendChild(
      h('button', { type: 'button', class: 'btn btn-tc w-100 mt-3', disabled: !ready || placing, onClick: placeOrder },
        placing ? 'Memproses...' : 'Buat Pesanan')
    );
    (preview.blockers || []).forEach((b) => sumEl.appendChild(h('p', { class: 'small text-danger mt-2 mb-0' }, b)));
    sumEl.appendChild(h('p', { class: 'small text-muted mt-2 mb-0' }, 'Ongkos kirim dihitung dari jarak titik lokasi toko ke titik lokasi alamat Anda di peta. Pembayaran dilakukan setelah pesanan dibuat.'));
  }

  async function placeOrder() {
    if (placing) return;
    placing = true;
    alertBox.classList.add('d-none');
    renderSummary();
    try {
      const res = await apiRequest('/checkout', {
        method: 'POST',
        body: { addressId: selectedId, notes: notesEl.value },
      });
      window.location.href = '/buyer/payment.html?orderId=' + res.data.order.id + '&new=1';
    } catch (err) {
      placing = false;
      if (err.status === 401) { Auth.clear(); window.location.replace('/pages/login.html'); return; }
      showAlert(alertBox, errorText(err));
      load(); // muat ulang data terbaru (stok, harga)
    }
  }

  addBtn.addEventListener('click', () => {
    addFormBox.textContent = '';
    addFormBox.appendChild(
      buildAddressForm({
        onSaved: (addr) => {
          addFormBox.textContent = '';
          selectedId = addr.id;
          load();
        },
        onCancel: () => { addFormBox.textContent = ''; },
      })
    );
  });

  function openEdit(a) {
    addFormBox.textContent = '';
    addFormBox.appendChild(
      buildAddressForm({
        initial: a,
        onSaved: (addr) => { addFormBox.textContent = ''; selectedId = addr.id; load(); },
        onCancel: () => { addFormBox.textContent = ''; },
      })
    );
    addFormBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Pratinjau (ongkir) bergantung pada alamat terpilih, jadi dimuat ulang tiap alamat berganti
  async function loadPreview() {
    try {
      const q = selectedId ? '?addressId=' + encodeURIComponent(selectedId) : '';
      preview = (await apiRequest('/checkout/preview' + q)).data;
      if (!preview.groups.length) {
        byId('checkoutBody').classList.add('d-none');
        showAlert(alertBox, 'Keranjang Anda kosong. Tambahkan produk terlebih dahulu.', 'warning');
        return;
      }
      if (preview.hasIssues) {
        showAlert(alertBox, 'Ada item di keranjang yang tidak tersedia atau stoknya kurang. Perbaiki di halaman keranjang.', 'warning');
      }
      renderSummary();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function load() {
    try {
      addresses = (await apiRequest('/addresses')).data.addresses;
      if (!addresses.some((x) => x.id === selectedId)) {
        const def = addresses.find((x) => x.isDefault) || addresses[0];
        selectedId = def ? def.id : null;
      }
      renderAddresses();
      await loadPreview();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  load();
})();
