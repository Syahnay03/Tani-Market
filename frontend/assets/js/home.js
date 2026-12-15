Site.render('home');
(async () => {
  const chips = byId('catChips');
  const grid = byId('grid');

  try {
    const cats = (await apiRequest('/categories', { auth: false })).data.categories;
    cats.forEach((c) => chips.appendChild(h('a', { class: 'chip', href: '/pages/catalog.html?categoryId=' + c.id }, c.name)));
  } catch (e) { /* kategori opsional */ }

  try {
    const res = await apiRequest('/products?limit=8', { auth: false });
    const items = res.data.products;
    if (!items.length) {
      grid.appendChild(h('div', { class: 'col-12 text-muted' }, 'Belum ada produk yang tersedia.'));
    } else {
      items.forEach((p) => grid.appendChild(productCard(p)));
    }
  } catch (e) {
    grid.appendChild(h('div', { class: 'col-12 text-danger' }, e.message));
  }
})();
