TC_READY.then((user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const tbody = byId('rows');
  const form = byId('catForm');
  const formTitle = byId('formTitle');
  const cancelBtn = byId('cancelBtn');
  let editingId = null;

  function resetForm() {
    editingId = null;
    form.reset();
    form.isActive.checked = true;
    formTitle.textContent = 'Tambah Kategori';
    cancelBtn.classList.add('d-none');
  }

  function startEdit(c) {
    editingId = c.id;
    form.name.value = c.name;
    form.description.value = c.description || '';
    form.isActive.checked = c.isActive;
    formTitle.textContent = 'Edit Kategori';
    cancelBtn.classList.remove('d-none');
    form.name.focus();
  }

  async function remove(c) {
    if (!window.confirm('Hapus kategori "' + c.name + '"?')) return;
    try {
      await apiRequest('/categories/' + c.id, { method: 'DELETE' });
      showAlert(alertBox, 'Kategori dihapus', 'success');
      if (editingId === c.id) resetForm();
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  function render(items) {
    tbody.textContent = '';
    if (!items.length) {
      tbody.appendChild(h('tr', {}, h('td', { colspan: 6, class: 'text-center text-muted' }, 'Belum ada kategori')));
      return;
    }
    items.forEach((c) => {
      tbody.appendChild(
        h('tr', {},
          h('td', {}, c.name),
          h('td', {}, h('code', {}, c.slug)),
          h('td', {}, c.description || '-'),
          h('td', {}, String(c.productCount)),
          h('td', {}, h('span', { class: 'badge ' + (c.isActive ? 'bg-success' : 'bg-secondary') }, c.isActive ? 'Aktif' : 'Nonaktif')),
          h('td', { class: 'text-nowrap' },
            h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc me-1', onClick: () => startEdit(c) }, 'Edit'),
            h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger', onClick: () => remove(c) }, 'Hapus')
          )
        )
      );
    });
  }

  async function load() {
    try {
      const res = await apiRequest('/admin/categories');
      render(res.data.categories);
    } catch (err) {
      handleApiError(err, alertBox);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    const body = {
      name: form.name.value,
      description: form.description.value,
      isActive: form.isActive.checked,
    };
    try {
      if (editingId) {
        await apiRequest('/categories/' + editingId, { method: 'PUT', body });
        showAlert(alertBox, 'Kategori diperbarui', 'success');
      } else {
        await apiRequest('/categories', { method: 'POST', body });
        showAlert(alertBox, 'Kategori ditambahkan', 'success');
      }
      resetForm();
      load();
    } catch (err) {
      handleApiError(err, alertBox);
    }
  });

  cancelBtn.addEventListener('click', resetForm);

  resetForm();
  load();
});
