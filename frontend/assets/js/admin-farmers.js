TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const pager = byId('pager');
  const statusSel = byId('filterStatus');
  const searchInput = byId('search');
  const state = { page: 1 };

  const STATUS = {
    PENDING: ['Menunggu', 'bg-warning text-dark'],
    APPROVED: ['Disetujui', 'bg-success'],
    REJECTED: ['Ditolak', 'bg-danger'],
  };

  async function verify(farmer, status) {
    let reason;
    if (status === 'REJECTED') {
      reason = window.prompt('Alasan penolakan untuk "' + farmer.farmName + '" (min. 3 karakter):');
      if (reason === null) return;
    } else if (!window.confirm('Setujui petani "' + farmer.farmName + '"?')) {
      return;
    }
    try {
      const res = await apiRequest('/admin/farmers/' + farmer.id + '/verify', {
        method: 'PATCH',
        body: { status, reason },
      });
      showAlert(alertBox, res.message, 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 7, class: 'text-center text-muted' }, 'Tidak ada data petani')));
      return;
    }
    items.forEach((f) => {
      const [label, cls] = STATUS[f.verificationStatus] || [f.verificationStatus, 'bg-secondary'];
      const actions = [];
      if (f.verificationStatus !== 'APPROVED') {
        actions.push(h('button', { type: 'button', class: 'btn btn-sm btn-tc me-1', onClick: () => verify(f, 'APPROVED') }, 'Setujui'));
      }
      if (f.verificationStatus !== 'REJECTED') {
        actions.push(h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => verify(f, 'REJECTED') }, 'Tolak'));
      }
      tbody.appendChild(
        h('tr', {},
          h('td', {}, f.farmName),
          h('td', {}, f.owner ? f.owner.name : '-'),
          h('td', {}, f.owner ? f.owner.email : '-'),
          h('td', {}, [f.city, f.province].filter(Boolean).join(', ') || '-'),
          h('td', {},
            h('span', { class: 'badge ' + cls }, label),
            f.rejectionReason ? h('div', { class: 'small text-muted mt-1' }, f.rejectionReason) : null
          ),
          h('td', {}, formatDate(f.createdAt)),
          h('td', { class: 'text-nowrap' }, actions)
        )
      );
    });
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: 10 });
    if (statusSel.value) params.set('status', statusSel.value);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    try {
      const res = await apiRequest('/admin/farmers?' + params.toString());
      render(res.data.farmers);
      renderPager(pager, res.meta, (p) => { state.page = p; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  statusSel.addEventListener('change', () => { state.page = 1; load(); });
  searchInput.addEventListener('input', debounce(() => { state.page = 1; load(); }));

  load();
});
