TC_READY.then(async (user) => {
  if (!user) return;

  const form = byId('productForm');
  const alertBox = byId('alertBox');
  const submitBtn = byId('submitBtn');
  const grid = byId('imageGrid');
  const imageInput = byId('imageInput');
  const el = (name) => form.elements[name];

  const id = new URLSearchParams(window.location.search).get('id');
  const isEdit = !!id;
  const verified = user.farmerProfile && user.farmerProfile.verificationStatus === 'APPROVED';

  const MAX_FILES = 5;
  const MAX_SIZE = 2 * 1024 * 1024;
  const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  let existingImages = [];
  const removeIds = new Set();
  let primaryId = null;
  let newFiles = []; // { file, url }

  // Menu aktif: edit -> Produk Saya, tambah -> Tambah Produk
  if (isEdit) {
    byId('navAdd').classList.remove('active');
    byId('navList').classList.add('active');
    byId('pageTitle').textContent = 'Edit Produk';
    byId('stockGroup').classList.add('d-none');
  }

  Object.entries(UNIT_LABEL).forEach(([v, l]) => el('unit').appendChild(h('option', { value: v }, l)));

  try {
    const cats = (await apiRequest('/categories', { auth: false })).data.categories;
    cats.forEach((c) => el('categoryId').appendChild(h('option', { value: c.id }, c.name)));
  } catch (err) {
    handleApiError(err, alertBox);
  }

  function keptCount() {
    return existingImages.filter((i) => !removeIds.has(i.id)).length + newFiles.length;
  }

  function renderImages() {
    grid.textContent = '';
    existingImages.forEach((img) => {
      const removed = removeIds.has(img.id);
      grid.appendChild(
        h('div', { class: 'img-card' + (removed ? ' removed' : '') },
          h('img', { src: img.url, alt: '' }),
          h('label', { class: 'd-block mt-1' },
            h('input', {
              type: 'radio', name: 'primary', checked: primaryId === img.id, disabled: removed,
              onChange: () => { primaryId = img.id; },
            }), ' Foto utama'
          ),
          h('button', {
            type: 'button', class: 'btn btn-sm btn-outline-danger mt-1',
            onClick: () => {
              if (removed) removeIds.delete(img.id); else removeIds.add(img.id);
              if (primaryId === img.id && !removed) primaryId = null;
              renderImages();
            },
          }, removed ? 'Batalkan' : 'Hapus')
        )
      );
    });
    newFiles.forEach((n, idx) => {
      grid.appendChild(
        h('div', { class: 'img-card' },
          h('img', { src: n.url, alt: '' }),
          h('div', { class: 'text-success mt-1' }, 'Foto baru'),
          h('button', {
            type: 'button', class: 'btn btn-sm btn-outline-danger mt-1',
            onClick: () => { URL.revokeObjectURL(n.url); newFiles.splice(idx, 1); renderImages(); },
          }, 'Hapus')
        )
      );
    });
    if (!grid.children.length) grid.appendChild(h('div', { class: 'small text-muted' }, 'Belum ada foto.'));
  }

  imageInput.addEventListener('change', () => {
    alertBox.classList.add('d-none');
    for (const file of imageInput.files) {
      if (!TYPES.includes(file.type)) { showAlert(alertBox, '"' + file.name + '": format harus JPG, PNG, atau WebP'); continue; }
      if (file.size > MAX_SIZE) { showAlert(alertBox, '"' + file.name + '": ukuran maksimal 2 MB'); continue; }
      if (keptCount() >= MAX_FILES) { showAlert(alertBox, 'Maksimal ' + MAX_FILES + ' foto per produk'); break; }
      newFiles.push({ file, url: URL.createObjectURL(file) });
    }
    imageInput.value = '';
    renderImages();
  });

  // Mode edit: isi form dari data produk
  if (isEdit) {
    try {
      const p = (await apiRequest('/farmer/products/' + id)).data.product;
      el('name').value = p.name;
      if (!Array.from(el('categoryId').options).some((o) => Number(o.value) === p.category.id)) {
        el('categoryId').appendChild(h('option', { value: p.category.id }, p.category.name + ' (nonaktif)'));
      }
      el('categoryId').value = p.category.id;
      el('description').value = p.description || '';
      el('price').value = p.price;
      el('unit').value = p.unit;
      el('minStock').value = p.minStock;
      el('location').value = p.location || '';
      el('harvestDate').value = p.harvestDate ? String(p.harvestDate).slice(0, 10) : '';
      existingImages = p.images || [];
      const prim = existingImages.find((i) => i.isPrimary);
      primaryId = prim ? prim.id : null;

      byId('stockInfo').textContent = 'Stok saat ini: ' + p.stock + ' ' + (UNIT_LABEL[p.unit] || '') + '. Ubah stok lewat menu Inventaris & Stok.';
      byId('stockInfo').classList.remove('d-none');

      if (p.status === 'REJECTED') {
        showAlert(alertBox, 'Produk ditolak admin. Alasan: ' + (p.rejectionReason || '-') + '. Perbaiki lalu simpan untuk mengajukan ulang.', 'warning');
      }
    } catch (err) {
      handleApiError(err, alertBox);
      submitBtn.disabled = true;
    }
  } else {
    el('minStock').value = 5;
    el('stock').value = 0;
    if (user.farmerProfile && user.farmerProfile.farmName) el('location').value = '';
    if (!verified) {
      showAlert(alertBox, 'Akun toko Anda belum diverifikasi admin, sehingga belum dapat menambah produk.', 'warning');
      submitBtn.disabled = true;
    }
  }

  renderImages();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');

    if (keptCount() < 1) return showAlert(alertBox, 'Unggah minimal 1 foto produk');

    const fd = new FormData();
    fd.append('name', el('name').value);
    fd.append('categoryId', el('categoryId').value);
    fd.append('description', el('description').value);
    fd.append('price', el('price').value);
    fd.append('unit', el('unit').value);
    fd.append('minStock', el('minStock').value);
    fd.append('location', el('location').value);
    fd.append('harvestDate', el('harvestDate').value);
    if (!isEdit) fd.append('stock', el('stock').value);
    newFiles.forEach((n) => fd.append('images', n.file));
    removeIds.forEach((rid) => fd.append('removeImageIds', rid));
    if (isEdit && primaryId) fd.append('primaryImageId', primaryId);

    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';
    try {
      await apiRequest(isEdit ? '/farmer/products/' + id : '/farmer/products', {
        method: isEdit ? 'PUT' : 'POST',
        body: fd,
      });
      window.location.href = '/farmer/products.html?saved=1';
    } catch (err) {
      handleApiError(err, alertBox);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Simpan Produk';
    }
  });
});
