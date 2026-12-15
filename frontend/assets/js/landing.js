/* Jika sudah login, tombol navbar berubah menjadi Dashboard */
(function () {
  const user = Auth.getUser();
  if (!Auth.getToken() || !user) return;
  const box = document.getElementById('navActions');
  box.textContent = '';
  const a = document.createElement('a');
  a.href = Auth.homeFor(user.role);
  a.className = 'btn btn-tc btn-sm';
  a.textContent = 'Dashboard';
  box.appendChild(a);
})();
