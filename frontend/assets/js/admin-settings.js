TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const fieldsEl = byId('fields');
  const form = byId('settingsForm');
  const saveBtn = byId('saveBtn');
  let definitions = {};
  const inputs = {};

  let qrisUrl = null;
  let qrisMissing = false;

  function build(values) {
    fieldsEl.textContent = '';
    Object.keys(inputs).forEach((k) => delete inputs[k]);
    let lastGroup = null;
    Object.entries(definitions).forEach(([key, def]) => {
      if (def.group && def.group !== lastGroup) {
        lastGroup = def.group;
        fieldsEl.appendChild(h('div', { class: 'col-12 mt-4' }, h('h6', { class: 'text-tc border-bottom pb-1 mb-0' }, def.group)));
      }
      const input = h('input', {
        class: 'form-control',
        type: def.type === 'number' ? 'number' : 'text',
        min: def.type === 'number' ? def.min : null,
        max: def.type === 'number' ? def.max : null,
        step: def.type === 'number' ? 'any' : null,
        maxlength: def.type === 'string' ? def.max : null,
        required: !def.optional,
        value: values[key],
      });
      inputs[key] = input;
      fieldsEl.appendChild(
        h('div', { class: 'col-md-6' },
          h('label', { class: 'form-label w-100' }, def.label, input),
          def.hint ? h('div', { class: 'form-text' }, def.hint) : null)
      );
    });
    fieldsEl.appendChild(qrisPanel());
  }

  // Gambar QRIS statis toko: diunggah terpisah dari form (langsung tersimpan)
  function qrisPanel() {
    const fileInput = h('input', { type: 'file', class: 'form-control form-control-sm', accept: 'image/jpeg,image/png,image/webp' });
    const upBtn = h('button', { type: 'button', class: 'btn btn-sm btn-tc' }, qrisUrl ? 'Ganti gambar QRIS' : 'Unggah gambar QRIS');
    const rmBtn = qrisUrl ? h('button', { type: 'button', class: 'btn btn-sm btn-outline-danger' }, 'Hapus') : null;

    upBtn.addEventListener('click', async () => {
      alertBox.classList.add('d-none');
      const f = fileInput.files[0];
      if (!f) return showAlert(alertBox, 'Pilih gambar QRIS terlebih dahulu');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return showAlert(alertBox, 'Gambar QRIS harus berformat JPG, PNG, atau WebP');
      if (f.size > 2 * 1024 * 1024) return showAlert(alertBox, 'Ukuran gambar QRIS maksimal 2 MB');
      const fd = new FormData();
      fd.append('qris', f);
      upBtn.disabled = true;
      try {
        qrisUrl = (await apiRequest('/admin/settings/qris', { method: 'POST', body: fd })).data.qrisImageUrl;
        qrisMissing = false;
        const keep = {}; Object.entries(inputs).forEach(([k, el]) => { keep[k] = el.value; });
        build(keep);
        showAlert(alertBox, 'Gambar QRIS disimpan. Metode QRIS kini tersedia bagi pembeli.', 'success');
      } catch (err) {
        upBtn.disabled = false;
        handleApiError(err, alertBox);
      }
    });
    if (rmBtn) {
      rmBtn.addEventListener('click', async () => {
        if (!window.confirm('Hapus gambar QRIS? Metode QRIS tidak akan tampil bagi pembeli.')) return;
        try {
          await apiRequest('/admin/settings/qris', { method: 'DELETE' });
          qrisUrl = null;
          const keep = {}; Object.entries(inputs).forEach(([k, el]) => { keep[k] = el.value; });
          build(keep);
          showAlert(alertBox, 'Gambar QRIS dihapus.', 'success');
        } catch (err) {
          handleApiError(err, alertBox);
        }
      });
    }

    return h('div', { class: 'col-12' },
      h('div', { class: 'form-label mb-1' }, 'Gambar QRIS toko'),
      qrisMissing ? h('div', { class: 'alert alert-warning small' }, 'File gambar QRIS yang tersimpan tidak ditemukan di server (folder backend/uploads tidak ikut terbawa). Unggah ulang gambar QRIS.') : null,
      qrisUrl ? h('div', { class: 'mb-2' }, h('img', { src: qrisUrl, alt: 'QRIS', class: 'qris-img', style: 'max-width:200px' })) : h('div', { class: 'small text-muted mb-2' }, 'Belum ada gambar. Metode QRIS baru tampil bagi pembeli setelah gambar diunggah.'),
      h('div', { class: 'd-flex gap-2 flex-wrap align-items-center' }, h('div', { style: 'max-width:320px' }, fileInput), upBtn, rmBtn),
      h('div', { class: 'form-text' }, 'Unggah QRIS statis milik toko (JPG, PNG, atau WebP, maks. 2 MB). Berlaku langsung tanpa menekan "Simpan pengaturan".'));
  }

  try {
    const data = (await apiRequest('/admin/settings')).data;
    definitions = data.definitions;
    qrisUrl = data.qrisImageUrl;
    qrisMissing = Boolean(data.qrisImageMissing);
    build(data.values);
  } catch (err) {
    return handleApiError(err, alertBox);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    const body = {};
    Object.entries(inputs).forEach(([key, el]) => { body[key] = el.value; });
    saveBtn.disabled = true;
    try {
      const data = (await apiRequest('/admin/settings', { method: 'PUT', body })).data;
      qrisUrl = data.qrisImageUrl;
      qrisMissing = Boolean(data.qrisImageMissing);
      build(data.values);
      showAlert(alertBox, 'Pengaturan disimpan. Perubahan komisi dan ongkir berlaku untuk pesanan baru.', 'success');
    } catch (err) {
      handleApiError(err, alertBox);
    } finally {
      saveBtn.disabled = false;
    }
  });
});
