TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const tabsEl = byId('tabs');
  const searchInput = byId('search');
  const catSel = byId('filterCategory');
  const sortSel = byId('sort');
  const addWrap = byId('addWrap');

  const verified = user.farmerProfile && user.farmerProfile.verificationStatus === 'APPROVED';
  const qs = new URLSearchParams(window.location.search);

  const TABS = [
    ['all', 'Semua'],
    ['ACTIVE', 'Aktif'],
    ['INACTIVE', 'Nonaktif'],
    ['PENDING_REVIEW', 'Menunggu review'],
    ['REJECTED', 'Ditolak'],
    ['low', 'Stok menipis'],
  ];
  let tab = qs.get('lowStock') === 'true' ? 'low' : qs.get('status') || 'all';
  if (!TABS.some((t) => t[0] === tab)) tab = 'all';
  let counts = {};
  const state = { page: 1 };

  if (qs.get('saved')) showAlert(alertBox, 'Produk berhasil disimpan.', 'success');

  // Tombol tambah produk (hanya aktif untuk petani terverifikasi)
  if (verified) {
    addWrap.appendChild(h('a', { href: '/farmer/product-form.html', class: 'btn btn-tc' }, '+ Tambah Produk'));
  } else {
    addWrap.appendChild(h('button', { type: 'button', class: 'btn btn-tc', disabled: true }, '+ Tambah Produk'));
    addWrap.appendChild(h('div', { class: 'small text-muted mt-1' }, 'Tersedia setelah akun diverifikasi admin.'));
  }

  function renderTabs() {
    tabsEl.textContent = '';
    TABS.forEach(([key, label]) => {
      tabsEl.appendChild(
        h('button', {
          type: 'button',
          class: 'tab-btn' + (tab === key ? ' active' : ''),
          onClick: () => { tab = key; state.page = 1; renderTabs(); load(); },
        }, label, h('span', { class: 'tab-count' }, String(counts[key] || 0)))
      );
    });
  }

  async function loadCounts() {
    try {
      const p = (await apiRequest('/farmer/dashboard')).data.products;
      counts = {
        all: p.total, ACTIVE: p.active, INACTIVE: p.inactive,
        PENDING_REVIEW: p.pending, REJECTED: p.rejected, low: p.lowStock + p.outOfStock,
      };
      renderTabs();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function toggle(p) {
    const next = p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await apiRequest('/farmer/products/' + p.id + '/status', { method: 'PATCH', body: { status: next } });
      showAlert(alertBox, res.message, 'success');
      loadCounts();
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function remove(p) {
    if (!window.confirm('Hapus produk "' + p.name + '"? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await apiRequest('/farmer/products/' + p.id, { method: 'DELETE' });
      showAlert(alertBox, 'Produk dihapus', 'success');
      loadCounts();
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 5, class: 'text-center text-muted py-4' }, 'Tidak ada produk')));
      return;
    }
    items.forEach((p) => {
      const canToggle = p.status === 'ACTIVE' || p.status === 'INACTIVE';
      tbody.appendChild(
        h('tr', {},
          h('td', {},
            h('div', { class: 'd-flex gap-2 align-items-center' },
              productThumb(p.image),
              h('div', {},
                h('a', { class: 'p-name', href: '/farmer/product-form.html?id=' + p.id }, p.name),
                h('div', { class: 'small text-muted' }, p.category ? p.category.name : '-')
              )
            )
          ),
          h('td', {}, formatRupiah(p.price), h('div', { class: 'small text-muted' }, '/ ' + (UNIT_LABEL[p.unit] || p.unit))),
          h('td', {}, String(p.stock), ' ', stockBadge(p.stock, p.minStock)),
          h('td', {},
            productStatusBadge(p.status),
            p.rejectionReason ? h('div', { class: 'small text-danger mt-1' }, p.rejectionReason) : null
          ),
          h('td', { class: 'text-nowrap' },
            h('a', { class: 'btn btn-sm btn-outline-tc me-1', href: '/farmer/product-form.html?id=' + p.id }, 'Edit'),
            canToggle
              ? h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary me-1', onClick: () => toggle(p) },
                  p.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan')
              : null,
            h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => remove(p) }, 'Hapus')
          )
        )
      );
    });
  }

  async function load() {
    const [sortBy, order] = sortSel.value.split(':');
    const params = new URLSearchParams({ page: state.page, limit: 10, sortBy, order });
    if (tab === 'low') params.set('lowStock', 'true');
    else if (tab !== 'all') params.set('status', tab);
    if (catSel.value) params.set('categoryId', catSel.value);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    try {
      const res = await apiRequest('/farmer/products?' + params.toString());
      render(res.data.products);
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  try {
    const cats = (await apiRequest('/categories', { auth: false })).data.categories;
    cats.forEach((c) => catSel.appendChild(h('option', { value: c.id }, c.name)));
  } catch (err) { /* filter kategori opsional */ }

  catSel.addEventListener('change', () => { state.page = 1; load(); });
  sortSel.addEventListener('change', () => { state.page = 1; load(); });
  searchInput.addEventListener('input', debounce(() => { state.page = 1; load(); }));

  renderTabs();
  loadCounts();
  load();
});
