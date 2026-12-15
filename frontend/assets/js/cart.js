Site.render('cart');
(async () => {
  const user = await Site.requireBuyer();
  if (!user) return;

  const alertBox = byId('alertBox');
  const listEl = byId('cartList');
  const sumEl = byId('summary');

  async function load() {
    try {
      render((await apiRequest('/cart')).data);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function setQty(item, qty) {
    alertBox.classList.add('d-none');
    try {
      const res = await apiRequest('/cart/items/' + item.id, { method: 'PUT', body: { quantity: qty } });
      render(res.data);
    } catch (err) {
      showAlert(alertBox, err.message);
      load();
    }
  }

  async function removeItem(item) {
    try {
      const res = await apiRequest('/cart/items/' + item.id, { method: 'DELETE' });
      render(res.data);
      Site.refreshCartCount();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function itemRow(item) {
    const p = item.product;
    const minus = h('button', { type: 'button', class: 'btn btn-outline-secondary btn-sm', disabled: item.quantity <= 1, onClick: () => setQty(item, item.quantity - 1) }, '−');
    const plus = h('button', { type: 'button', class: 'btn btn-outline-secondary btn-sm', disabled: item.quantity >= p.stock, onClick: () => setQty(item, item.quantity + 1) }, '+');
    const input = h('input', {
      type: 'number', class: 'form-control form-control-sm qty-input', min: 1, max: p.stock, value: item.quantity,
      onChange: (e) => {
        const v = parseInt(e.target.value, 10);
        if (v >= 1) setQty(item, v); else e.target.value = item.quantity;
      },
    });
    return h('div', { class: 'cart-row' + (item.available ? '' : ' has-issue') },
      productThumb(p.image),
      h('div', { class: 'grow' },
        h('a', { href: '/pages/product.html?id=' + p.id, class: 'p-name' }, p.name),
        h('div', { class: 'small text-muted' }, formatRupiah(p.price) + ' / ' + (UNIT_LABEL[p.unit] || p.unit)),
        item.issue ? h('div', { class: 'small text-danger fw-semibold' }, item.issue) : null
      ),
      h('div', { class: 'input-group input-group-sm', style: 'width:auto' }, minus, input, plus),
      h('div', { class: 'fw-semibold', style: 'min-width:100px;text-align:right' }, formatRupiah(item.lineTotal)),
      h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => removeItem(item) }, 'Hapus')
    );
  }

  function render(data) {
    listEl.textContent = '';
    sumEl.textContent = '';

    if (!data.groups.length) {
      listEl.appendChild(
        h('div', { class: 'panel text-center py-5' },
          h('p', { class: 'text-muted' }, 'Keranjang Anda masih kosong.'),
          h('a', { href: '/pages/catalog.html', class: 'btn btn-tc' }, 'Mulai belanja')
        )
      );
      return;
    }

    data.groups.forEach((g) => {
      listEl.appendChild(
        h('div', { class: 'cart-group' },
          h('div', { class: 'cart-group-head' },
            h('a', { href: '/pages/farmer.html?id=' + g.farmer.id, class: 'text-decoration-none text-tc' }, g.farmer.farmName),
            g.farmer.city ? h('span', { class: 'small text-muted fw-normal' }, ' · ' + g.farmer.city) : null
          ),
          g.items.map(itemRow)
        )
      );
    });

    const canCheckout = !data.hasIssues && data.totalQuantity > 0;
    sumEl.appendChild(h('h6', { class: 'text-tc mb-3' }, 'Ringkasan Belanja'));
    sumEl.appendChild(h('div', { class: 'summary-line' }, h('span', {}, 'Total barang'), h('span', {}, String(data.totalQuantity))));
    sumEl.appendChild(h('div', { class: 'summary-line summary-total' }, h('span', {}, 'Subtotal'), h('span', {}, formatRupiah(data.subtotal))));
    sumEl.appendChild(h('p', { class: 'small text-muted mt-2' }, 'Ongkos kirim dihitung pada halaman checkout.'));
    if (canCheckout) {
      sumEl.appendChild(h('a', { href: '/pages/checkout.html', class: 'btn btn-tc w-100' }, 'Lanjut ke Checkout'));
    } else {
      sumEl.appendChild(h('button', { type: 'button', class: 'btn btn-tc w-100', disabled: true }, 'Lanjut ke Checkout'));
      if (data.hasIssues) {
        sumEl.appendChild(h('p', { class: 'small text-danger mt-2 mb-0' }, 'Perbaiki atau hapus item yang ditandai merah sebelum checkout.'));
      }
    }
  }

  load();
})();
