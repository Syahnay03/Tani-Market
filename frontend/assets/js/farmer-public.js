Site.render('catalog');
(async () => {
  const id = new URLSearchParams(window.location.search).get('id');
  const head = byId('farmerHead');
  const grid = byId('grid');
  const pager = byId('pager');
  const alertBox = byId('alertBox');
  let page = 1;

  if (!id) { showAlert(alertBox, 'Petani tidak ditemukan'); return; }

  try {
    const f = (await apiRequest('/farmers/' + id, { auth: false })).data.farmer;
    document.title = f.farmName + ' - TaniMarket';
    head.appendChild(
      h('div', { class: 'panel d-flex gap-3 align-items-start flex-wrap' },
        f.photoUrl ? h('img', { src: f.photoUrl, alt: f.farmName, class: 'avatar', style: 'object-fit:cover' }) : h('div', { class: 'avatar' }, (f.farmName || '?').charAt(0).toUpperCase()),
        h('div', { class: 'flex-grow-1' },
          h('h4', { class: 'text-tc mb-1' }, f.farmName, ' ', h('span', { class: 'badge bg-success fs-6' }, 'Terverifikasi')),
          h('div', { class: 'small text-muted mb-2' }, [f.city, f.province].filter(Boolean).join(', ') || 'Lokasi belum diisi'),
          h('p', { class: 'mb-2' }, f.description || 'Petani belum menambahkan deskripsi toko.'),
          h('div', { class: 'small text-muted' }, f.productCount + ' produk aktif · Bergabung sejak ' + formatDate(f.createdAt))
        )
      )
    );
  } catch (err) {
    showAlert(alertBox, err.message);
    return;
  }

  async function loadProducts() {
    try {
      const res = await apiRequest('/products?farmerId=' + encodeURIComponent(id) + '&limit=12&page=' + page, { auth: false });
      grid.textContent = '';
      if (!res.data.products.length) {
        grid.appendChild(h('div', { class: 'col-12 text-muted' }, 'Belum ada produk aktif.'));
        pager.textContent = '';
        return;
      }
      res.data.products.forEach((p) => grid.appendChild(productCard(p)));
      renderPager(pager, res.meta, (pg) => { page = pg; loadProducts(); });
    } catch (err) {
      showAlert(alertBox, err.message);
    }
  }
  loadProducts();
})();
