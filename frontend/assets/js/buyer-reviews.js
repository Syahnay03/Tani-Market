TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const listEl = byId('list');
  const pager = byId('pager');
  const tabsEl = byId('tabs');
  let tab = 'pending';
  const state = { page: 1 };

  const RATING_OPTIONS = [[5, '5 - Sangat baik'], [4, '4 - Baik'], [3, '3 - Cukup'], [2, '2 - Kurang'], [1, '1 - Buruk']];

  function renderTabs() {
    tabsEl.textContent = '';
    [['pending', 'Belum diulas'], ['done', 'Sudah diulas']].forEach(([key, label]) => {
      tabsEl.appendChild(
        h('button', {
          type: 'button', class: 'tab-btn' + (tab === key ? ' active' : ''),
          onClick: () => { tab = key; state.page = 1; renderTabs(); load(); },
        }, label)
      );
    });
  }

  // Form rating + komentar; onSubmit menerima { rating, comment }
  function reviewForm({ rating, comment, submitLabel, onSubmit, onCancel }) {
    const select = h('select', { class: 'form-select form-select-sm', style: 'max-width:200px' },
      RATING_OPTIONS.map(([v, l]) => h('option', { value: v, selected: v === (rating || 5) }, l)));
    const text = h('textarea', { class: 'form-control form-control-sm', rows: 2, maxlength: 1000, placeholder: 'Ceritakan pengalaman Anda (opsional)' });
    text.value = comment || '';
    const btn = h('button', { type: 'submit', class: 'btn btn-tc btn-sm' }, submitLabel);
    const form = h('form', { class: 'mt-2' },
      h('div', { class: 'mb-2' }, select),
      h('div', { class: 'mb-2' }, text),
      h('div', { class: 'd-flex gap-2' }, btn,
        onCancel ? h('button', { type: 'button', class: 'btn btn-outline-secondary btn-sm', onClick: onCancel }, 'Batal') : null)
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      btn.disabled = true;
      try {
        await onSubmit({ rating: parseInt(select.value, 10), comment: text.value });
      } catch (err) {
        btn.disabled = false;
        handleApiError(err, alertBox);
      }
    });
    return form;
  }

  function pendingCard(it) {
    return h('div', { class: 'panel mb-3' },
      h('div', { class: 'd-flex gap-2 align-items-center' },
        productThumb(it.image),
        h('div', {},
          h('a', { href: '/pages/product.html?id=' + it.productId, class: 'p-name' }, it.name),
          h('div', { class: 'small text-muted' }, it.invoiceNumber))),
      reviewForm({
        submitLabel: 'Kirim ulasan',
        onSubmit: async (body) => {
          await apiRequest('/reviews', { method: 'POST', body: { orderItemId: it.orderItemId, ...body } });
          showAlert(alertBox, 'Terima kasih! Ulasan Anda terkirim.', 'success');
          load();
        },
      })
    );
  }

  function doneCard(r) {
    const holder = h('div', {});
    function showView() {
      holder.textContent = '';
      holder.appendChild(h('div', { class: 'text-warning' }, stars(r.rating)));
      if (r.comment) holder.appendChild(h('p', { class: 'mb-1', style: 'white-space:pre-line' }, r.comment));
      holder.appendChild(h('div', { class: 'small text-muted' }, formatDate(r.createdAt)));
      holder.appendChild(h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc mt-2', onClick: showEdit }, 'Ubah ulasan'));
    }
    function showEdit() {
      holder.textContent = '';
      holder.appendChild(reviewForm({
        rating: r.rating,
        comment: r.comment,
        submitLabel: 'Simpan perubahan',
        onCancel: showView,
        onSubmit: async (body) => {
          const res = await apiRequest('/reviews/' + r.id, { method: 'PUT', body });
          r = { ...r, ...res.data.review };
          showAlert(alertBox, 'Ulasan diperbarui', 'success');
          showView();
        },
      }));
    }
    showView();
    return h('div', { class: 'panel mb-3' },
      h('div', { class: 'd-flex gap-2 align-items-center mb-2' },
        productThumb(r.product.image),
        h('a', { href: '/pages/product.html?id=' + r.product.id, class: 'p-name' }, r.product.name)),
      holder
    );
  }

  async function load() {
    const params = new URLSearchParams({ tab, page: state.page, limit: 10 });
    try {
      const res = await apiRequest('/reviews/mine?' + params.toString());
      listEl.textContent = '';
      if (!res.data.items.length) {
        listEl.appendChild(h('div', { class: 'panel text-center text-muted py-5' },
          tab === 'pending' ? 'Tidak ada produk yang menunggu ulasan. Ulasan dapat diberikan setelah pesanan selesai.' : 'Anda belum menulis ulasan.'));
        pager.textContent = '';
        return;
      }
      res.data.items.forEach((it) => listEl.appendChild(tab === 'pending' ? pendingCard(it) : doneCard(it)));
      renderPager(pager, res.meta, (pg) => { state.page = pg; load(); });
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  renderTabs();
  load();
});
