/* Helper API + penyimpanan sesi. Dimuat di semua halaman. */
class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || [];
  }
}

const Auth = {
  getToken() { return localStorage.getItem('tc_token'); },
  getUser() {
    try { return JSON.parse(localStorage.getItem('tc_user')); } catch (e) { return null; }
  },
  save(token, user) {
    localStorage.setItem('tc_token', token);
    localStorage.setItem('tc_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('tc_token');
    localStorage.removeItem('tc_user');
  },
  homeFor(role) {
    return { ADMIN: '/admin/dashboard.html', FARMER: '/farmer/dashboard.html', BUYER: '/buyer/dashboard.html' }[role]
      || '/pages/login.html';
  },
};

// body boleh objek biasa (JSON) atau FormData (upload file)
async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isForm) headers['Content-Type'] = 'application/json';
  const token = Auth.getToken();
  if (auth && token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (e) {
    throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend berjalan.', 0);
  }

  let data = null;
  try { data = await res.json(); } catch (e) { /* respons bukan JSON */ }

  if (!res.ok) {
    throw new ApiError((data && data.message) || 'Terjadi kesalahan', res.status, data && data.errors);
  }
  return data;
}

// Ambil file yang dilindungi (mis. bukti pembayaran) dengan token
async function apiBlob(path) {
  const headers = {};
  const token = Auth.getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    res = await fetch('/api' + path, { headers });
  } catch (e) {
    throw new ApiError('Tidak dapat terhubung ke server.', 0);
  }
  if (!res.ok) {
    let msg = 'Gagal memuat file';
    try { msg = (await res.json()).message || msg; } catch (e) { /* abaikan */ }
    throw new ApiError(msg, res.status);
  }
  return res.blob();
}

async function openProof(paymentId) {
  const blob = await apiBlob('/payments/' + paymentId + '/proof');
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
}

function showAlert(el, message, type) {
  el.className = 'alert alert-' + (type || 'danger');
  el.textContent = message; // textContent mencegah XSS
  el.classList.remove('d-none');
}
