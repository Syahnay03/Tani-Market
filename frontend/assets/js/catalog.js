Site.render('catalog');
(async () => {
  const qs = new URLSearchParams(window.location.search);
  const state = {
    search: qs.get('search') || '',
    categoryId: qs.get('categoryId') || '',
    minPrice: qs.get('minPrice') || '',
    maxPrice: qs.get('maxPrice') || '',
    sort: qs.get('sort') || 'createdAt:desc',
    page: parseInt(qs.get('page'), 10) || 1,
  };

  const grid = byId('grid');
  const pager = byId('pager');
  const info = byId('resultInfo');
  const catList = byId('catList');
  const sortSel = byId('sort');
  const minEl = byId('minPrice');
  const maxEl = byId('maxPrice');
  const alertBox = byId('alertBox');

  sortSel.value = state.sort;
  if (!sortSel.value) { sortSel.value = 'createdAt:desc'; state.sort = 'createdAt:desc'; }
  minEl.value = state.minPrice;
  maxEl.value = state.maxPrice;

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.search) p.set('search', state.search);
    if (state.categoryId) p.set('categoryId', state.categoryId);
    if (state.minPrice) p.set('minPrice', state.minPrice);
    if (state.maxPrice) p.set('maxPrice', state.maxPrice);
    if (state.sort !== 'createdAt:desc') p.set('sort', state.sort);
    if (state.page > 1) p.set('page', state.page);
    const q = p.toString();
    window.history.replaceState(null, '', '/pages/catalog.html' + (q ? '?' + q : ''));
  }

  function renderCategories(cats) {
    catList.textContent = '';
    const option = (value, label) =>
      h('label', { class: 'd-block small mb-1', style: 'cursor:pointer' },
        h('input', {
          type: 'radio', name: 'cat', value, checked: String(state.categoryId) === String(value),
          onChange: () => { state.categoryId = String(value); state.page = 1; load(); },
        }), ' ' + label);
    catList.appendChild(option('', 'Semua kategori'));
    cats.forEach((c) => catList.appendChild(option(c.id, c.name)));
  }

  async function load() {
    alertBox.classList.add('d-none');
    syncUrl();
    const [sortBy, order] = state.sort.split(':');
    const params = new URLSearchParams({ page: state.page, limit: 12, sortBy, order });
    if (state.search) params.set('search', state.search);
    if (state.categoryId) params.set('categoryId', state.categoryId);
    if (state.minPrice) params.set('minPrice', state.minPrice);
    if (state.maxPrice) params.set('maxPrice', state.maxPrice);
    try {
      const res = await apiRequest('/products?' + params.toString(), { auth: false });
      grid.textContent = '';
      const items = res.data.products;
      info.textContent = res.meta.total + ' produk ditemukan' + (state.search ? ' untuk "' + state.search + '"' : '');
      if (!items.length) {
        grid.appendChild(h('div', { class: 'col-12 text-center text-muted py-5' }, 'Tidak ada produk yang cocok. Coba ubah kata kunci atau filter.'));
        pager.textContent = '';
        return;
      }
      items.forEach((p) => grid.appendChild(productCard(p)));
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    } catch (err) {
      showAlert(alertBox, err.message);
    }
  }

  byId('applyPrice').addEventListener('click', () => {
    state.minPrice = minEl.value.trim();
    state.maxPrice = maxEl.value.trim();
    state.page = 1;
    load();
  });
  byId('resetFilter').addEventListener('click', () => { window.location.href = '/pages/catalog.html'; });
  sortSel.addEventListener('change', () => { state.sort = sortSel.value; state.page = 1; load(); });

  try {
    renderCategories((await apiRequest('/categories', { auth: false })).data.categories);
  } catch (e) { /* filter kategori opsional */ }

  load();
})();
