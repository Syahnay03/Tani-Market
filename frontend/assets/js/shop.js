/* Komponen belanja bersama (halaman publik, area pembeli, petani, admin) */
const ORDER_STATUS = {
  PENDING_PAYMENT: ['Menunggu pembayaran', 'bg-warning text-dark'],
  PAID: ['Dibayar', 'bg-info text-dark'],
  PROCESSING: ['Diproses', 'bg-primary'],
  SHIPPED: ['Dikirim', 'bg-primary'],
  COMPLETED: ['Selesai', 'bg-success'],
  CANCELLED: ['Dibatalkan', 'bg-secondary'],
};

const SELLER_STATUS = {
  PENDING: 'Menunggu',
  PROCESSING: 'Diproses',
  SHIPPED: 'Dikirim',
  DELIVERED: 'Tiba',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

const PAYMENT_STATUS = {
  PENDING: ['Belum dibayar', 'bg-warning text-dark'],
  WAITING_CONFIRMATION: ['Menunggu verifikasi', 'bg-info text-dark'],
  PAID: ['Lunas', 'bg-success'],
  FAILED: ['Ditolak / gagal', 'bg-danger'],
  EXPIRED: ['Kedaluwarsa', 'bg-secondary'],
  REFUNDED: ['Dikembalikan', 'bg-secondary'],
};

const METHOD_LABEL = { SIMULATION: 'Simulasi', BANK_TRANSFER: 'Transfer bank', EWALLET: 'E-wallet', QRIS: 'QRIS', GATEWAY: 'Payment gateway' };

// Label metode + kanal, mis. "Transfer bank - BCA"
const methodText = (m, channelLabel) => (METHOD_LABEL[m] || m) + (channelLabel && channelLabel !== METHOD_LABEL[m] ? ' - ' + channelLabel : '');

const COURIERS = ['JNE', 'J&T', 'SiCepat', 'Pos Indonesia', 'TIKI', 'AnterAja', 'Kurir Toko'];

function orderStatusBadge(status) {
  const [label, cls] = ORDER_STATUS[status] || [status, 'bg-secondary'];
  return h('span', { class: 'badge ' + cls }, label);
}

function paymentStatusBadge(status) {
  const [label, cls] = PAYMENT_STATUS[status] || [status, 'bg-secondary'];
  return h('span', { class: 'badge ' + cls }, label);
}

// Badge status pesanan toko untuk tampilan petani
function sellerStatusBadge(o) {
  if (o.status === 'PENDING' && o.orderStatus === 'PENDING_PAYMENT') return h('span', { class: 'badge bg-secondary' }, 'Belum dibayar');
  const map = {
    PENDING: ['Perlu diproses', 'bg-warning text-dark'],
    PROCESSING: ['Siap dikirim', 'bg-primary'],
    SHIPPED: ['Dikirim', 'bg-primary'],
    DELIVERED: ['Tiba', 'bg-info text-dark'],
    COMPLETED: ['Selesai', 'bg-success'],
    CANCELLED: ['Dibatalkan', 'bg-secondary'],
  };
  const [label, cls] = map[o.status] || [o.status, 'bg-secondary'];
  return h('span', { class: 'badge ' + cls }, label);
}

function stars(avg) {
  const n = Math.max(0, Math.min(5, Math.round(avg)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

// Pesan error lengkap, termasuk daftar masalah (mis. item keranjang)
function errorText(err) {
  const extra = (err.errors || []).map((e) => e.message).filter(Boolean);
  return extra.length ? err.message + ' ' + extra.join('; ') : err.message;
}

function productCard(p) {
  const out = p.stock <= 0;
  const place = p.farmer ? p.farmer.farmName + (p.farmer.city ? ' · ' + p.farmer.city : '') : '';
  return h('div', { class: 'col-6 col-md-4 col-lg-3' },
    h('a', { href: '/pages/product.html?id=' + p.id, class: 'p-card' },
      h('div', { class: 'p-card-img' },
        p.image ? h('img', { src: p.image, alt: p.name, loading: 'lazy' }) : h('div', { class: 'p-card-noimg' }, 'Tanpa foto'),
        out ? h('span', { class: 'p-card-sold' }, 'Stok habis') : null
      ),
      h('div', { class: 'p-card-body' },
        h('div', { class: 'p-card-name' }, p.name),
        h('div', { class: 'p-card-price' }, formatRupiah(p.price), h('small', {}, ' / ' + (UNIT_LABEL[p.unit] || p.unit))),
        p.reviewCount > 0
          ? h('div', { class: 'small' }, h('span', { class: 'text-warning' }, '★'), ' ' + Number(p.avgRating).toFixed(1) + ' (' + p.reviewCount + ')')
          : null,
        h('div', { class: 'small text-muted' }, place)
      )
    )
  );
}
