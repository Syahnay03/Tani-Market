/* Helper UI: membuat elemen DOM dengan aman (tanpa innerHTML) */
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs || {})) {
    if (val === null || val === undefined || val === false) continue;
    if (key === 'class') el.className = val;
    else if (key.startsWith('on') && typeof val === 'function') el.addEventListener(key.slice(2).toLowerCase(), val);
    else el.setAttribute(key, val === true ? '' : val);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.appendChild(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return el;
}

const byId = (id) => document.getElementById(id);

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatRupiah(n) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms || 350);
  };
}

// Error API: sesi habis -> ke login, selain itu tampilkan pesan
function handleApiError(err, alertEl) {
  if (err.status === 401) {
    Auth.clear();
    window.location.replace('/pages/login.html');
    return;
  }
  showAlert(alertEl, err.message);
}

function renderPager(container, meta, onPage) {
  container.textContent = '';
  const info = h('span', { class: 'small text-muted' }, `Halaman ${meta.page} dari ${meta.totalPages} (${meta.total} data)`);
  const prev = h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc', disabled: meta.page <= 1, onClick: () => onPage(meta.page - 1) }, 'Sebelumnya');
  const next = h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc', disabled: meta.page >= meta.totalPages, onClick: () => onPage(meta.page + 1) }, 'Berikutnya');
  container.appendChild(info);
  container.appendChild(h('div', { class: 'd-flex gap-2' }, prev, next));
}

/* ---------- Khusus produk ---------- */
const UNIT_LABEL = { KG: 'kg', GRAM: 'gram', ONS: 'ons', LITER: 'liter', ML: 'ml', IKAT: 'ikat', BUAH: 'buah', BUTIR: 'butir', PACK: 'pack' };

const PRODUCT_STATUS = {
  ACTIVE: ['Aktif', 'bg-success'],
  INACTIVE: ['Nonaktif', 'bg-secondary'],
  PENDING_REVIEW: ['Menunggu review', 'bg-warning text-dark'],
  REJECTED: ['Ditolak', 'bg-danger'],
};

function productStatusBadge(status) {
  const [label, cls] = PRODUCT_STATUS[status] || [status, 'bg-secondary'];
  return h('span', { class: 'badge ' + cls }, label);
}

function stockBadge(stock, minStock) {
  if (stock <= 0) return h('span', { class: 'badge bg-danger' }, 'Habis');
  if (stock <= minStock) return h('span', { class: 'badge bg-warning text-dark' }, 'Menipis');
  return h('span', { class: 'badge bg-success' }, 'Aman');
}

function productThumb(url) {
  return url
    ? h('img', { src: url, alt: '', class: 'p-thumb' })
    : h('div', { class: 'p-thumb p-thumb-empty' }, 'Tanpa foto');
}
