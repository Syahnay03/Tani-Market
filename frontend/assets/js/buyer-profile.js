TC_READY.then(async (user) => {
  if (!user) return;

  const alertBox = byId('alertBox');
  const form = byId('profileForm');
  const pwForm = byId('passwordForm');

  try {
    const u = (await apiRequest('/profile')).data.user;
    form.elements.name.value = u.name;
    form.elements.phone.value = u.phone || '';
    byId('emailInfo').textContent = u.email;
  } catch (err) {
    return handleApiError(err, alertBox);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    try {
      const u = (await apiRequest('/profile', { method: 'PUT', body: { name: form.elements.name.value, phone: form.elements.phone.value } })).data.user;
      const nameEl = byId('userName');
      if (nameEl) nameEl.textContent = u.name;
      showAlert(alertBox, 'Profil disimpan.', 'success');
    } catch (err) {
      handleApiError(err, alertBox);
    }
  });

  pwForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.classList.add('d-none');
    const f = pwForm.elements;
    if (f.newPassword.value !== f.confirmPassword.value) return showAlert(alertBox, 'Konfirmasi password baru tidak sama');
    try {
      await apiRequest('/profile/password', { method: 'PUT', body: { currentPassword: f.currentPassword.value, newPassword: f.newPassword.value } });
      pwForm.reset();
      showAlert(alertBox, 'Password berhasil diubah.', 'success');
    } catch (err) {
      handleApiError(err, alertBox);
    }
  });
});
