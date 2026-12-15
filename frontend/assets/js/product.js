Site.render('catalog');
(async () => {
  const id = new URLSearchParams(window.location.search).get('id');
  const view = byId('productView');
  const alertBox = byId('alertBox');

  if (!id) { showAlert(alertBox, 'Produk tidak ditemukan'); return; }

  let product;
  try {
    product = (await apiRequest('/products/' + id, { auth: false })).data.product;
  } catch (err) {
    showAlert(alertBox, err.message);
    return;
  }
  document.title = product.name + ' - TaniMarket';

  const imgs = product.images || [];
  let activeImg = 0;
  let qty = 1;
  const unit = UNIT_LABEL[product.unit] || product.unit;

  const main = h('div', { class: 'gallery-main' });
  const thumbs = h('div', { class: 'gallery-thumbs' });
  function renderGallery() {
    main.textContent = '';
    main.appendChild(imgs[activeImg] ? h('img', { src: imgs[activeImg].url, alt: product.name }) : h('div', { class: 'p-card-noimg' }, 'Tanpa foto'));
    thumbs.textContent = '';
    if (imgs.length > 1) {
      imgs.forEach((im, i) => thumbs.appendChild(
        h('img', { src: im.url, alt: '', class: i === activeImg ? 'active' : '', onClick: () => { activeImg = i; renderGallery(); } })
      ));
    }
  }
  renderGallery();

  const qtyInput = h('input', { type: 'number', class: 'form-control qty-input', min: 1, max: product.stock, value: 1 });
  const minus = h('button', { type: 'button', class: 'btn btn-outline-secondary', onClick: () => setQty(qty - 1) }, '−');
  const plus = h('button', { type: 'button', class: 'btn btn-outline-secondary', onClick: () => setQty(qty + 1) }, '+');
  function setQty(v) {
    qty = Math.min(Math.max(parseInt(v, 10) || 1, 1), Math.max(product.stock, 1));
    qtyInput.value = qty;
  }
  qtyInput.addEventListener('change', () => setQty(qtyInput.value));

  function goLogin() {
    window.location.href = '/pages/login.html?next=' + encodeURIComponent(window.location.pathname + window.location.search);
  }

  async function addToCart(buyNow) {
    alertBox.classList.add('d-none');
    const u = Auth.getToken() ? Auth.getUser() : null;
    if (!u) return goLogin();
    if (u.role !== 'BUYER') return showAlert(alertBox, 'Hanya akun pembeli yang dapat berbelanja.', 'warning');
    try {
      await apiRequest('/cart/items', { method: 'POST', body: { productId: product.id, quantity: qty } });
      Site.refreshCartCount();
      if (buyNow) window.location.href = '/pages/cart.html';
      else showAlert(alertBox, 'Ditambahkan ke keranjang.', 'success');
    } catch (err) {
      if (err.status === 401) return goLogin();
      showAlert(alertBox, err.message);
    }
  }

  const soldOut = product.stock <= 0;
  const addBtn = h('button', { type: 'button', class: 'btn btn-outline-tc btn-lg', disabled: soldOut, onClick: () => addToCart(false) }, 'Tambah ke Keranjang');
  const buyBtn = h('button', { type: 'button', class: 'btn btn-tc btn-lg', disabled: soldOut, onClick: () => addToCart(true) }, 'Beli Sekarang');

  const row = (label, value) => h('div', { class: 'info-row' }, h('span', {}, label), h('span', {}, value));
  const f = product.farmer;
  const reviewsPanel = h('div', { class: 'panel' });

  view.appendChild(
    h('div', { class: 'row g-4' },
      h('div', { class: 'col-md-5' }, main, thumbs),
      h('div', { class: 'col-md-7' },
        h('h3', { class: 'mb-1' }, product.name),
        product.reviewCount > 0
          ? h('div', { class: 'mb-2' }, h('span', { class: 'text-warning' }, stars(product.avgRating)), ' ',
              h('strong', {}, Number(product.avgRating).toFixed(1)), h('span', { class: 'text-muted small' }, ' (' + product.reviewCount + ' ulasan)'))
          : h('div', { class: 'small text-muted mb-2' }, 'Belum ada ulasan'),
        h('div', { class: 'price-big mb-3' }, formatRupiah(product.price), h('small', { class: 'fs-6 text-muted fw-normal' }, ' / ' + unit)),
        row('Kategori', product.category ? product.category.name : '-'),
        row('Stok', soldOut ? 'Habis' : product.stock + ' ' + unit),
        row('Lokasi', product.location || (f ? [f.city, f.province].filter(Boolean).join(', ') : '-') || '-'),
        row('Tanggal panen', product.harvestDate ? formatDate(product.harvestDate) : '-'),
        h('div', { class: 'd-flex align-items-center gap-2 my-4' },
          h('span', { class: 'text-muted' }, 'Jumlah'),
          h('div', { class: 'input-group', style: 'width:auto' }, minus, qtyInput, plus),
          h('span', { class: 'small text-muted' }, soldOut ? '' : 'Tersedia ' + product.stock + ' ' + unit)
        ),
        h('div', { class: 'd-flex gap-2 flex-wrap' }, addBtn, buyBtn),
        f ? h('a', { href: '/pages/farmer.html?id=' + f.id, class: 'd-flex align-items-center gap-3 mt-4 p-3 bg-white border rounded-3 text-decoration-none text-reset' },
          h('div', { class: 'avatar' }, (f.farmName || '?').charAt(0).toUpperCase()),
          h('div', {}, h('div', { class: 'fw-semibold text-tc' }, f.farmName), h('div', { class: 'small text-muted' }, [f.city, f.province].filter(Boolean).join(', ')))
        ) : null
      ),
      h('div', { class: 'col-12' },
        h('div', { class: 'panel' },
          h('h6', { class: 'text-tc' }, 'Deskripsi Produk'),
          h('p', { class: 'mb-0', style: 'white-space:pre-line' }, product.description || 'Belum ada deskripsi.')
        )
      ),
      h('div', { class: 'col-12' }, reviewsPanel)
    )
  );

  // ---------- Ulasan ----------
  let reviewPage = 1;
  async function loadReviews() {
    try {
      const res = await apiRequest('/products/' + product.id + '/reviews?limit=5&page=' + reviewPage, { auth: false });
      const { summary, reviews } = res.data;
      reviewsPanel.textContent = '';
      reviewsPanel.appendChild(h('h6', { class: 'text-tc' }, 'Ulasan Pembeli'));

      if (!summary.count) {
        reviewsPanel.appendChild(h('p', { class: 'text-muted mb-0' }, 'Belum ada ulasan untuk produk ini.'));
        return;
      }

      const bars = [5, 4, 3, 2, 1].map((n) => {
        const c = summary.distribution[n] || 0;
        const pct = Math.round((c / summary.count) * 100);
        return h('div', { class: 'd-flex align-items-center gap-2 small' },
          h('span', { style: 'width:28px' }, n + ' ★'),
          h('div', { class: 'progress flex-grow-1', style: 'height:8px' },
            h('div', { class: 'progress-bar bg-warning', style: 'width:' + pct + '%' })),
          h('span', { style: 'width:28px;text-align:right' }, String(c)));
      });
      reviewsPanel.appendChild(
        h('div', { class: 'row g-3 mb-3 align-items-center' },
          h('div', { class: 'col-md-3 text-center' },
            h('div', { class: 'display-6 fw-bold text-tc' }, summary.average.toFixed(1)),
            h('div', { class: 'text-warning' }, stars(summary.average)),
            h('div', { class: 'small text-muted' }, summary.count + ' ulasan')),
          h('div', { class: 'col-md-9' }, bars))
      );

      reviews.forEach((r) => {
        reviewsPanel.appendChild(
          h('div', { class: 'border-top pt-3 mt-3' },
            h('div', { class: 'd-flex justify-content-between' },
              h('strong', {}, r.buyerName),
              h('span', { class: 'small text-muted' }, formatDate(r.createdAt))),
            h('div', { class: 'text-warning' }, stars(r.rating)),
            r.comment ? h('p', { class: 'mb-0 mt-1', style: 'white-space:pre-line' }, r.comment) : null)
        );
      });

      const pager = h('div', { class: 'd-flex justify-content-between align-items-center mt-3' });
      reviewsPanel.appendChild(pager);
      renderPager(pager, res.meta, (pg) => { reviewPage = pg; loadReviews(); });
    } catch (err) {
      reviewsPanel.textContent = '';
      reviewsPanel.appendChild(h('p', { class: 'text-danger mb-0' }, err.message));
    }
  }
  loadReviews();
})();
