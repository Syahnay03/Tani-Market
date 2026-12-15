TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const form = byId('profileForm');
  const saveBtn = byId('saveBtn');
  const photoBox = byId('photoBox');
  const photoInput = byId('photoInput');
  const removeBox = byId('removePhoto');
  const el = (n) => form.elements[n];
  let currentPhoto = null;
  let previewUrl = null;
  let picker = null;

  function renderPhoto() {
    photoBox.textContent = '';
    const src = previewUrl || (removeBox.checked ? null : currentPhoto);
    photoBox.appendChild(src
      ? h('img', { src, alt: 'Foto toko', class: 'p-thumb', style: 'width:96px;height:96px' })
      : h('div', { class: 'p-thumb p-thumb-empty', style: 'width:96px;height:96px' }, 'Belum ada foto'));
  }

  try {
    const p = (await apiRequest('/farmer/profile')).data.profile;
    el('farmName').value = p.farmName;
    el('description').value = p.description || '';
    el('address').value = p.address || '';
    el('city').value = p.city || '';
    el('province').value = p.province || '';
    currentPhoto = p.photoUrl;
    byId('verifInfo').textContent = { PENDING: 'Menunggu verifikasi admin', APPROVED: 'Terverifikasi', REJECTED: 'Ditolak' }[p.verificationStatus] || p.verificationStatus;
    renderPhoto();

    // Peta lokasi toko; alamat/kota/provinsi hanya diisi otomatis bila masih kosong
    picker = TCMaps.createPicker({
      initial: p.hasPin ? { lat: p.latitude, lng: p.longitude } : null,
      onPick: ({ address }) => {
        if (!address) return;
        if (!el('address').value) el('address').value = address.formatted;
        if (!el('city').value) el('city').value = address.city;
        if (!el('province').value) el('province').value = address.province;
      },
    });
    byId('mapBox').appendChild(picker.el);
  } catch (err) {
    return handleApiError(err, alertBox);
  }

  photoInput.addEventListener('change', () => {
    alertBox.classList.add('d-none');
    const f = photoInput.files[0];
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { photoInput.value = ''; return showAlert(alertBox, 'Foto harus berformat JPG, PNG, atau WebP'); }
    if (f.size > 2 * 1024 * 1024) { photoInput.value = ''; return showAlert(alertBox, 'Ukuran foto maksimal 2 MB'); }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(f);
    removeBox.checked = false;
    renderPhoto();
  });
  removeBox.addEventListener('change', () => {
    if (removeBox.checked) { photoInput.value = ''; if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; } }
    renderPhoto();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    const fd = new FormData();
    ['farmName', 'description', 'address', 'city', 'province'].forEach((n) => fd.append(n, el(n).value));
    const pt = picker && picker.getPoint();
    if (pt) { fd.append('latitude', pt.lat); fd.append('longitude', pt.lng); }
    if (photoInput.files[0]) fd.append('photo', photoInput.files[0]);
    if (removeBox.checked) fd.append('removePhoto', 'true');

    saveBtn.disabled = true;
    try {
      const p = (await apiRequest('/farmer/profile', { method: 'PUT', body: fd })).data.profile;
      currentPhoto = p.photoUrl;
      previewUrl = null;
      photoInput.value = '';
      removeBox.checked = false;
      renderPhoto();
      const nameEl = byId('farmName');
      if (nameEl) nameEl.textContent = p.farmName;
      showAlert(alertBox, 'Profil toko disimpan.', 'success');
    } catch (err) {
      handleApiError(err, alertBox);
    } finally {
      saveBtn.disabled = false;
    }
  });
});
