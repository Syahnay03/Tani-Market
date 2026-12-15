TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const qs = new URLSearchParams(window.location.search);

  const TYPE = { INITIAL: 'Stok awal', RESTOCK: 'Tambah stok', ADJUSTMENT: 'Penyesuaian', SALE: 'Penjualan', CANCEL_RETURN: 'Pembatalan' };

  // ---------- Tab ----------
  const tabStock = byId('tabStock');
  const tabLogs = byId('tabLogs');
  const viewStock = byId('viewStock');
  const viewLogs = byId('viewLogs');

  function showTab(name) {
    const stock = name === 'stock';
    tabStock.classList.toggle('active', stock);
    tabLogs.classList.toggle('active', !stock);
    viewStock.classList.toggle('d-none', !stock);
    viewLogs.classList.toggle('d-none', stock);
    if (!stock) loadLogs();
  }
  tabStock.addEventListener('click', () => showTab('stock'));
  tabLogs.addEventListener('click', () => showTab('logs'));

  // ---------- Stok produk ----------
  const rows = byId('rows');
  const pager = byId('pager');
  const search = byId('search');
  const lowOnly = byId('lowOnly');
  const panel = byId('adjustPanel');
  const adjForm = byId('adjustForm');
  const state = { page: 1 };
  let selected = null;

  lowOnly.checked = qs.get('lowStock') === 'true';

  function openAdjust(p) {
    selected = p;
    byId('adjName').textContent = p.name;
    byId('adjCurrent').textContent = p.stock + ' ' + (UNIT_LABEL[p.unit] || '');
    adjForm.reset();
    adjForm.elements.mode.value = 'add';
    panel.classList.remove('d-none');
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    adjForm.elements.quantity.focus();
  }

  function closeAdjust() {
    selected = null;
    panel.classList.add('d-none');
  }
  byId('adjCancel').addEventListener('click', closeAdjust);

  adjForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selected) return;
    alertBox.classList.add('d-none');
    try {
      await apiRequest('/farmer/products/' + selected.id + '/stock', {
        method: 'POST',
        body: {
          mode: adjForm.elements.mode.value,
          quantity: parseInt(adjForm.elements.quantity.value, 10),
          note: adjForm.elements.note.value,
        },
      });
      showAlert(alertBox, 'Stok "' + selected.name + '" diperbarui', 'success');
      closeAdjust();
      loadStock();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  });

  function renderStock(items) {
    rows.textContent = '';
    if (!items.length) {
      rows.appendChild(h('tr', {}, h('td', { colspan: 5, class: 'text-center text-muted py-4' }, 'Tidak ada produk')));
      return;
    }
    items.forEach((p) => {
      rows.appendChild(
        h('tr', {},
          h('td', {},
            h('div', { class: 'd-flex gap-2 align-items-center' },
              productThumb(p.image),
              h('div', {}, h('div', { class: 'p-name' }, p.name), h('div', { class: 'small' }, productStatusBadge(p.status)))
            )
          ),
          h('td', {}, String(p.stock) + ' ' + (UNIT_LABEL[p.unit] || '')),
          h('td', {}, String(p.minStock)),
          h('td', {}, stockBadge(p.stock, p.minStock)),
          h('td', {}, h('button', { type: 'button', class: 'btn btn-sm btn-tc', onClick: () => openAdjust(p) }, 'Atur stok'))
        )
      );
    });
  }

  async function loadStock() {
    const params = new URLSearchParams({ page: state.page, limit: 10, sortBy: 'stock', order: 'asc' });
    if (lowOnly.checked) params.set('lowStock', 'true');
    if (search.value.trim()) params.set('search', search.value.trim());
    try {
      const res = await apiRequest('/farmer/products?' + params.toString());
      renderStock(res.data.products);
      renderPager(pager, res.meta, (pg) => { state.page = pg; loadStock(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  lowOnly.addEventListener('change', () => { state.page = 1; loadStock(); });
  search.addEventListener('input', debounce(() => { state.page = 1; loadStock(); }));

  // ---------- Riwayat stok ----------
  const logRows = byId('logRows');
  const logPager = byId('logPager');
  const typeSel = byId('logType');
  const logState = { page: 1 };

  function renderLogs(items) {
    logRows.textContent = '';
    if (!items.length) {
      logRows.appendChild(h('tr', {}, h('td', { colspan: 5, class: 'text-center text-muted py-4' }, 'Belum ada riwayat stok')));
      return;
    }
    items.forEach((l) => {
      logRows.appendChild(
        h('tr', {},
          h('td', {}, formatDateTime(l.createdAt)),
          h('td', {}, l.product.name),
          h('td', {}, TYPE[l.type] || l.type),
          h('td', { class: l.quantityChange >= 0 ? 'text-success fw-semibold' : 'text-danger fw-semibold' },
            (l.quantityChange > 0 ? '+' : '') + l.quantityChange),
          h('td', {}, l.stockBefore + ' → ' + l.stockAfter, l.note ? h('div', { class: 'small text-muted' }, l.note) : null)
        )
      );
    });
  }

  async function loadLogs() {
    const params = new URLSearchParams({ page: logState.page, limit: 10 });
    if (typeSel.value) params.set('type', typeSel.value);
    try {
      const res = await apiRequest('/farmer/inventory/logs?' + params.toString());
      renderLogs(res.data.logs);
      renderPager(logPager, res.meta, (pg) => { logState.page = pg; loadLogs(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }
  typeSel.addEventListener('change', () => { logState.page = 1; loadLogs(); });

  showTab('stock');
  loadStock();
});
