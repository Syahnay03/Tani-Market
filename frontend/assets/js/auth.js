/* Logika halaman login dan register (mendukung ?next= untuk pembeli) */
(function () {
  // Tujuan setelah login: hanya path internal /pages/... atau /buyer/... dan hanya untuk pembeli
  function destination(role) {
    const next = new URLSearchParams(window.location.search).get('next');
    if (role === 'BUYER' && next && /^\/(pages|buyer)\/[A-Za-z0-9_\-./?=&%]*$/.test(next)) return next;
    return Auth.homeFor(role);
  }

  const existing = Auth.getUser();
  if (Auth.getToken() && existing) {
    window.location.replace(destination(existing.role));
    return;
  }

  // Teruskan ?next= ke tautan Daftar/Masuk
  const nextParam = new URLSearchParams(window.location.search).get('next');
  if (nextParam) {
    document.querySelectorAll('a[href="/pages/register.html"], a[href="/pages/login.html"]').forEach((a) => {
      a.href = a.getAttribute('href') + '?next=' + encodeURIComponent(nextParam);
    });
  }

  const alertBox = document.getElementById('alertBox');

  function setLoading(btn, loading, label) {
    btn.disabled = loading;
    btn.textContent = loading ? 'Memproses...' : label;
  }

  // ---------- LOGIN ----------
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    const btn = loginForm.querySelector('button[type="submit"]');
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.classList.add('d-none');
      setLoading(btn, true, 'Masuk');
      try {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          auth: false,
          body: { email: loginForm.email.value, password: loginForm.password.value },
        });
        Auth.save(res.data.token, res.data.user);
        window.location.href = destination(res.data.user.role);
      } catch (err) {
        showAlert(alertBox, err.message);
        setLoading(btn, false, 'Masuk');
      }
    });
  }

  // ---------- REGISTER ----------
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    const btn = registerForm.querySelector('button[type="submit"]');
    const farmGroup = document.getElementById('farmGroup');
    const roleInputs = registerForm.querySelectorAll('input[name="role"]');

    function currentRole() {
      return registerForm.querySelector('input[name="role"]:checked').value;
    }
    function toggleFarm() {
      const isFarmer = currentRole() === 'FARMER';
      farmGroup.classList.toggle('d-none', !isFarmer);
      registerForm.farmName.required = isFarmer;
    }
    roleInputs.forEach((r) => r.addEventListener('change', toggleFarm));
    toggleFarm();

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.classList.add('d-none');

      if (registerForm.password.value !== registerForm.confirmPassword.value) {
        showAlert(alertBox, 'Konfirmasi password tidak sama');
        return;
      }

      const role = currentRole();
      const body = {
        name: registerForm.name.value,
        email: registerForm.email.value,
        phone: registerForm.phone.value,
        password: registerForm.password.value,
        role,
      };
      if (role === 'FARMER') body.farmName = registerForm.farmName.value;

      setLoading(btn, true, 'Daftar');
      try {
        const res = await apiRequest('/auth/register', { method: 'POST', auth: false, body });
        Auth.save(res.data.token, res.data.user);
        window.location.href = destination(res.data.user.role);
      } catch (err) {
        showAlert(alertBox, err.message);
        setLoading(btn, false, 'Daftar');
      }
    });
  }
})();
