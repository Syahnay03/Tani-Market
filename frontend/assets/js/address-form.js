/* Form alamat (dipakai di halaman Alamat dan Checkout) */
function buildAddressForm({ initial, onSaved, onCancel }) {
  const init = initial || {};
  const me = Auth.getUser() || {};
  const alertBox = h('div', { class: 'alert alert-danger d-none', role: 'alert' });

  const field = (label, input, col) =>
    h('div', { class: col || 'col-md-6' }, h('label', { class: 'form-label w-100' }, label, input));

  const inputs = {
    label: h('input', { class: 'form-control', maxlength: 50, placeholder: 'Rumah / Kantor', required: true, value: init.label || '' }),
    recipientName: h('input', { class: 'form-control', maxlength: 100, required: true, value: init.recipientName || me.name || '' }),
    phone: h('input', { class: 'form-control', type: 'tel', maxlength: 20, required: true, value: init.phone || me.phone || '' }),
    street: h('textarea', { class: 'form-control', rows: 2, maxlength: 500, required: true }),
    city: h('input', { class: 'form-control', maxlength: 100, required: true, value: init.city || '' }),
    province: h('input', { class: 'form-control', maxlength: 100, required: true, value: init.province || '' }),
    postalCode: h('input', { class: 'form-control', maxlength: 5, inputmode: 'numeric', required: true, value: init.postalCode || '' }),
  };
  inputs.street.value = init.street || '';

  // Alamat yang terisi otomatis dari peta masih boleh diedit; kolom yang sudah diubah manual tidak ditimpa lagi
  const touched = new Set();
  Object.entries(inputs).forEach(([k, el]) => el.addEventListener('input', () => touched.add(k)));
  if (init.id && init.street) touched.add('street'); // saat edit, detail alamat tulisan pengguna (RT/RW, patokan) tidak ditimpa
  const setAuto = (k, v) => { if (v && !touched.has(k)) inputs[k].value = v; };

  const picker = TCMaps.createPicker({
    initial: init.hasPin ? { lat: init.latitude, lng: init.longitude } : null,
    onPick: ({ address }) => {
      alertBox.classList.add('d-none');
      if (!address) return;
      // alamat lama (mode edit) tidak ditimpa kecuali pengguna memindahkan pin
      setAuto('street', address.formatted);
      setAuto('city', address.city);
      setAuto('province', address.province);
      setAuto('postalCode', address.postalCode);
    },
  });
  const defaultBox = h('input', { type: 'checkbox', class: 'form-check-input', checked: !!init.isDefault });

  const saveBtn = h('button', { type: 'submit', class: 'btn btn-tc btn-sm' }, 'Simpan alamat');
  const buttons = h('div', { class: 'col-12 d-flex gap-2' }, saveBtn);
  if (onCancel) buttons.appendChild(h('button', { type: 'button', class: 'btn btn-outline-secondary btn-sm', onClick: onCancel }, 'Batal'));

  const form = h('form', { novalidate: true },
    alertBox,
    h('div', { class: 'row g-2' },
      field('Label alamat', inputs.label),
      field('Nama penerima', inputs.recipientName),
      field('No. telepon penerima', inputs.phone),
      field('Kode pos', inputs.postalCode),
      h('div', { class: 'col-12' },
        h('div', { class: 'form-label mb-1' }, 'Tandai lokasi di peta ', h('span', { class: 'text-danger' }, '*')),
        h('div', { class: 'form-text mb-2' }, 'Titik ini dipakai untuk menghitung ongkos kirim dan membantu kurir menemukan alamat.'),
        picker.el),
      field('Alamat lengkap (jalan, nomor, RT/RW, kelurahan)', inputs.street, 'col-12'),
      field('Kota / Kabupaten', inputs.city),
      field('Provinsi', inputs.province),
      h('div', { class: 'col-12' }, h('label', { class: 'form-check' }, defaultBox, ' Jadikan alamat utama')),
      buttons
    )
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    const pt = picker.getPoint();
    if (!pt) { showAlert(alertBox, 'Tandai lokasi alamat di peta terlebih dahulu (cari alamat, klik peta, atau isi koordinat).'); return; }
    const body = {
      latitude: pt.lat,
      longitude: pt.lng,
      label: inputs.label.value,
      recipientName: inputs.recipientName.value,
      phone: inputs.phone.value,
      street: inputs.street.value,
      city: inputs.city.value,
      province: inputs.province.value,
      postalCode: inputs.postalCode.value,
      isDefault: defaultBox.checked,
    };
    saveBtn.disabled = true;
    try {
      const res = await apiRequest(init.id ? '/addresses/' + init.id : '/addresses', {
        method: init.id ? 'PUT' : 'POST',
        body,
      });
      onSaved(res.data.address);
    } catch (err) {
      if (err.status === 401) { Auth.clear(); window.location.replace('/pages/login.html'); return; }
      showAlert(alertBox, err.message);
    } finally {
      saveBtn.disabled = false;
    }
  });

  return form;
}
