TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const listEl = byId('addressList');
  const formBox = byId('addressFormBox');
  const addBtn = byId('addAddressBtn');
  let editingId = null;

  async function setDefault(a) {
    try {
      await apiRequest('/addresses/' + a.id + '/default', { method: 'PATCH' });
      showAlert(alertBox, 'Alamat utama diubah', 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  async function remove(a) {
    if (!window.confirm('Hapus alamat "' + a.label + '"?')) return;
    try {
      await apiRequest('/addresses/' + a.id, { method: 'DELETE' });
      showAlert(alertBox, 'Alamat dihapus', 'success');
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function openForm(initial) {
    editingId = initial ? initial.id : null;
    formBox.textContent = '';
    formBox.appendChild(
      h('div', { class: 'panel mb-3' },
        h('h6', { class: 'text-tc' }, initial ? 'Edit Alamat' : 'Tambah Alamat'),
        buildAddressForm({
          initial,
          onSaved: () => {
            formBox.textContent = '';
            showAlert(alertBox, 'Alamat disimpan', 'success');
            load();
          },
          onCancel: () => { formBox.textContent = ''; },
        })
      )
    );
    formBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render(items) {
    listEl.textContent = '';
    if (!items.length) {
      listEl.appendChild(h('div', { class: 'panel text-center text-muted py-4' }, 'Belum ada alamat tersimpan.'));
      return;
    }
    items.forEach((a) => {
      listEl.appendChild(
        h('div', { class: 'col-md-6' },
          h('div', { class: 'panel h-100' },
            h('div', { class: 'd-flex justify-content-between' },
              h('div', { class: 'fw-semibold' }, a.label),
              a.isDefault ? h('span', { class: 'badge bg-success' }, 'Utama') : null
            ),
            h('div', {}, a.recipientName + ' · ' + a.phone),
            h('div', { class: 'small text-muted mb-2' }, a.street + ', ' + a.city + ', ' + a.province + ' ' + a.postalCode),
            h('div', { class: 'small mb-3' },
              a.hasPin
                ? [h('span', { class: 'badge bg-success pin-badge me-2' }, 'Lokasi peta tersimpan'), h('a', { href: a.mapsUrl, target: '_blank', rel: 'noopener' }, 'Lihat di Google Maps')]
                : h('span', { class: 'badge bg-warning text-dark pin-badge' }, 'Belum ada titik lokasi - edit alamat untuk menandainya')),
            h('div', { class: 'd-flex gap-2 flex-wrap' },
              h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc', onClick: () => openForm(a) }, 'Edit'),
              a.isDefault ? null : h('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', onClick: () => setDefault(a) }, 'Jadikan utama'),
              h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => remove(a) }, 'Hapus')
            )
          )
        )
      );
    });
  }

  async function load() {
    try {
      render((await apiRequest('/addresses')).data.addresses);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  addBtn.addEventListener('click', () => openForm(null));
  load();
});
