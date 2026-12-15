TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const listEl = byId('orderList');
  const pager = byId('pager');
  const tabsEl = byId('tabs');
  const searchInput = byId('search');
  const qs = new URLSearchParams(window.location.search);

  const TABS = [
    ['all', 'Semua'],
    ['unpaid', 'Belum bayar'],
    ['toProcess', 'Perlu diproses'],
    ['processing', 'Siap dikirim'],
    ['shipped', 'Dikirim'],
    ['completed', 'Selesai'],
    ['cancelled', 'Dibatalkan'],
  ];
  let tab = qs.get('tab') || 'all';
  if (!TABS.some((t) => t[0] === tab)) tab = 'all';
  let counts = {};
  const state = { page: 1 };

  const navOrders = byId('navOrders');
  const navShip = byId('navShip');
  function syncNav() {
    const ship = tab === 'processing' || tab === 'shipped';
    navOrders.classList.toggle('active', !ship);
    navShip.classList.toggle('active', ship);
  }

  function renderTabs() {
    syncNav();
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
      counts = (await apiRequest('/farmer/orders/summary')).data.counts;
      renderTabs();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function processOrder(o) {
    try {
      await apiRequest('/farmer/orders/' + o.id + '/process', { method: 'POST' });
      showAlert(alertBox, 'Pesanan ' + o.invoiceNumber + ' sedang diproses. Siapkan dan kirim barangnya.', 'success');
      loadCounts();
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function orderCard(o) {
    const canProcess = o.status === 'PENDING' && o.orderStatus !== 'PENDING_PAYMENT';
    return h('div', { class: 'panel mb-3' },
      h('div', { class: 'd-flex justify-content-between flex-wrap gap-2 mb-2' },
        h('div', {},
          h('a', { href: '/farmer/order-detail.html?id=' + o.id, class: 'fw-semibold' }, o.invoiceNumber),
          h('div', { class: 'small text-muted' }, formatDateTime(o.createdAt) + ' · ' + o.buyerName)),
        sellerStatusBadge(o)
      ),
      o.items.map((it) =>
        h('div', { class: 'd-flex gap-2 align-items-center mb-2' },
          productThumb(it.image),
          h('div', { class: 'flex-grow-1' },
            h('div', {}, it.name),
            h('div', { class: 'small text-muted' }, it.quantity + ' × ' + formatRupiah(it.price))),
          h('div', {}, formatRupiah(it.subtotal)))
      ),
      o.shipment && o.shipment.courier
        ? h('div', { class: 'small text-muted' }, 'Kurir: ' + o.shipment.courier + (o.shipment.trackingNumber ? ' · Resi: ' + o.shipment.trackingNumber : ''))
        : null,
      h('div', { class: 'd-flex justify-content-between align-items-center border-top pt-2 mt-2 flex-wrap gap-2' },
        h('div', { class: 'small' }, 'Penghasilan bersih: ', h('strong', {}, formatRupiah(o.netAmount)),
          h('span', { class: 'text-muted' }, ' (setelah komisi ' + formatRupiah(o.commissionAmount) + ')')),
        h('div', { class: 'd-flex gap-2' },
          canProcess ? h('button', { type: 'button', class: 'btn btn-sm btn-tc', onClick: () => processOrder(o) }, 'Proses pesanan') : null,
          o.status === 'PROCESSING' ? h('a', { href: '/farmer/order-detail.html?id=' + o.id, class: 'btn btn-sm btn-tc' }, 'Kirim pesanan') : null,
          h('a', { href: '/farmer/order-detail.html?id=' + o.id, class: 'btn btn-sm btn-outline-tc' }, 'Lihat detail'))
      )
    );
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 5, tab });
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    try {
      const res = await apiRequest('/farmer/orders?' + params.toString());
      listEl.textContent = '';
      if (!res.data.orders.length) {
        listEl.appendChild(h('div', { class: 'text-center text-muted py-5' }, 'Tidak ada pesanan pada kategori ini.'));
        pager.textContent = '';
        return;
      }
      res.data.orders.forEach((o) => listEl.appendChild(orderCard(o)));
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  searchInput.addEventListener('input', debounce(() => { state.page = 1; load(); }));

  renderTabs();
  loadCounts();
  load();
});
