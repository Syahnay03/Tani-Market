TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const statusSel = byId('filterStatus');
  const methodSel = byId('filterMethod');
  const state = { page: 1 };

  async function review(p, action) {
    let reason;
    if (action === 'REJECT') {
      reason = window.prompt('Alasan menolak pembayaran ' + p.invoiceNumber + ' (min. 3 karakter):');
      if (reason === null) return;
    } else if (!window.confirm('Konfirmasi pembayaran ' + p.invoiceNumber + ' sebesar ' + formatRupiah(p.amount) + '? Pastikan dana sudah masuk ke rekening.')) {
      return;
    }
    try {
      const res = await apiRequest('/admin/payments/' + p.id + '/review', { method: 'PATCH', body: { action, reason } });
      showAlert(alertBox, res.message, 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 7, class: 'text-center text-muted py-4' }, 'Tidak ada pembayaran')));
      return;
    }
    items.forEach((p) => {
      const actions = [];
      if (p.hasProof) {
        actions.push(h('button', {
          type: 'button', class: 'btn btn-sm btn-outline-secondary me-1',
          onClick: async () => { try { await openProof(p.id); } catch (e) { handleApiError(e, alertBox); } },
        }, 'Lihat bukti'));
      }
      if (p.status === 'WAITING_CONFIRMATION') {
        actions.push(h('button', { type: 'button', class: 'btn btn-sm btn-tc me-1', onClick: () => review(p, 'CONFIRM') }, 'Konfirmasi'));
        actions.push(h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => review(p, 'REJECT') }, 'Tolak'));
      }
      tbody.appendChild(
        h('tr', {},
          h('td', {}, p.invoiceNumber, h('div', { class: 'small text-muted' }, formatDateTime(p.createdAt))),
          h('td', {}, p.buyer ? p.buyer.name : '-', h('div', { class: 'small text-muted' }, p.buyer ? p.buyer.email : '')),
          h('td', {}, methodText(p.method, p.channelLabel)),
          h('td', {}, formatRupiah(p.amount)),
          h('td', {}, paymentStatusBadge(p.status), p.rejectionReason ? h('div', { class: 'small text-danger mt-1' }, p.rejectionReason) : null),
          h('td', {}, orderStatusBadge(p.orderStatus)),
          h('td', { class: 'text-nowrap' }, actions)
        )
      );
    });
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (statusSel.value) params.set('status', statusSel.value);
    if (methodSel.value) params.set('method', methodSel.value);
    try {
      const res = await apiRequest('/admin/payments?' + params.toString());
      render(res.data.payments);
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  statusSel.addEventListener('change', () => { state.page = 1; load(); });
  methodSel.addEventListener('change', () => { state.page = 1; load(); });
  load();
});
