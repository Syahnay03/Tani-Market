/**
 * Uji logika ongkir per jarak, checkout, pengaturan, dan metode pembayaran.
 * Memakai prisma tiruan (tanpa database): jalankan dengan `npm test`.
 */
process.env.DATABASE_URL = 'mysql://x:x@localhost:3306/x';
process.env.JWT_SECRET = 'x'.repeat(40);

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const src = (p) => path.join(__dirname, '..', 'src', p);

// ---- prisma tiruan ----
const db = {
  settings: {},
  address: null,
  farmers: [],
  order: null,
  payments: [],
  created: [],
};
const fake = {
  siteSetting: {
    findMany: async ({ where }) => Object.entries(db.settings).filter(([k]) => where.key.in.includes(k)).map(([key, value]) => ({ key, value })),
    findUnique: async ({ where }) => (db.settings[where.key] !== undefined ? { key: where.key, value: db.settings[where.key] } : null),
    upsert: async ({ where, create }) => { db.settings[where.key] = create.value; },
    delete: async ({ where }) => { delete db.settings[where.key]; },
  },
  address: { findFirst: async () => db.address },
  farmerProfile: { findMany: async ({ where }) => db.farmers.filter((f) => where.id.in.includes(f.id)) },
  order: { findFirst: async () => db.order },
  payment: {
    findMany: async () => db.payments,
    updateMany: async () => ({ count: 0 }),
    create: async ({ data }) => { db.created.push(data); return { id: 1, createdAt: new Date(), paidAt: null, proofUrl: null, ...data }; },
  },
  $transaction: async (arg) => (typeof arg === 'function' ? arg(fake) : Promise.all(arg)),
};
require.cache[require.resolve(src('config/database'))] = { id: 'db', filename: 'db', loaded: true, exports: fake };

const geo = require(src('utils/geo'));
const shipping = require(src('services/shipping.service'));
const cartService = require(src('services/cart.service'));
const checkout = require(src('services/checkout.service'));
const settingService = require(src('services/setting.service'));
const payments = require(src('services/payment.service'));

const MEDAN = { lat: 3.5952, lng: 98.6722 };
const BINJAI = { lat: 3.6, lng: 98.4853 };
const JAKARTA = { lat: -6.2088, lng: 106.8456 };
const cfg = { flatPerSeller: 10000, baseFee: 8000, baseKm: 3, perKm: 2000, maxKm: 100, roadFactor: 1.3 };

test('haversine: Medan - Binjai sekitar 20,8 km, jarak titik sama = 0', () => {
  const km = geo.haversineKm(MEDAN, BINJAI);
  assert.ok(km > 20 && km < 21.6, `km=${km}`);
  assert.equal(geo.haversineKm(MEDAN, MEDAN), 0);
});

test('quote: titik sama -> tarif dasar', () => {
  const q = shipping.quote(MEDAN, MEDAN, cfg);
  assert.deepEqual([q.basis, q.distanceKm, q.cost, q.deliverable], ['DISTANCE', 0, 8000, true]);
});

test('quote: tarif naik sesuai jarak dan dibulatkan ke Rp500', () => {
  const q = shipping.quote(MEDAN, BINJAI, cfg);
  const road = q.distanceKm;
  const expected = Math.ceil((8000 + Math.ceil(road - 3) * 2000) / 500) * 500;
  assert.equal(q.cost, expected);
  assert.ok(q.cost > 8000 && q.cost % 500 === 0);
  // makin jauh makin mahal
  const near = shipping.quote(MEDAN, { lat: 3.62, lng: 98.68 }, cfg);
  assert.ok(near.cost < q.cost);
});

test('quote: melebihi jarak maksimum -> tidak dapat dikirim', () => {
  const q = shipping.quote(MEDAN, JAKARTA, cfg);
  assert.equal(q.deliverable, false);
  assert.match(q.note, /melebihi batas/);
});

test('quote: lokasi toko belum ada -> tarif flat cadangan', () => {
  const q = shipping.quote(null, BINJAI, cfg);
  assert.deepEqual([q.basis, q.cost, q.distanceKm], ['FLAT', 10000, null]);
});

test('toPoint menerima Decimal-like/string dan menolak nilai tidak valid', () => {
  assert.deepEqual(geo.toPoint('3.5952000', { toString: () => '98.6722' }), { lat: 3.5952, lng: 98.6722 });
  assert.equal(geo.toPoint(null, 1), null);
  assert.equal(geo.toPoint(95, 1), null);
  assert.equal(geo.inIndonesia({ lat: 0, lng: 0 }), false);
  assert.equal(geo.inIndonesia(MEDAN), true);
});

function stubCart(groups) {
  cartService.getCart = async () => ({
    groups,
    itemCount: 1,
    totalQuantity: 1,
    subtotal: groups.reduce((a, g) => a + g.subtotal, 0),
    hasIssues: false,
  });
}
const group = (id, subtotal = 50000) => ({ farmer: { id, farmName: 'Toko ' + id, city: 'Medan' }, items: [], subtotal });

test('preview: ongkir dihitung per toko dari jarak ke alamat terpilih', async () => {
  db.settings = {};
  db.address = { id: 1, latitude: '3.6000000', longitude: '98.4853000' };
  db.farmers = [
    { id: 1, latitude: '3.5952000', longitude: '98.6722000' },
    { id: 2, latitude: null, longitude: null },
  ];
  stubCart([group(1), group(2)]);
  const p = await checkout.preview(7, 1);
  assert.equal(p.groups[0].shippingBasis, 'DISTANCE');
  assert.ok(p.groups[0].distanceKm > 20);
  assert.equal(p.groups[1].shippingBasis, 'FLAT'); // toko tanpa titik -> flat
  assert.equal(p.groups[1].shippingCost, 10000);
  assert.equal(p.shippingTotal, p.groups[0].shippingCost + 10000);
  assert.equal(p.total, p.subtotal + p.shippingTotal);
  assert.deepEqual(p.blockers, []);
  assert.equal(p.address.hasPin, true);
});

test('preview: tanpa alamat / alamat tanpa titik -> ongkir 0 dan ada pemblokir', async () => {
  db.farmers = [{ id: 1, latitude: '3.5', longitude: '98.6' }];
  stubCart([group(1)]);
  let p = await checkout.preview(7, undefined);
  assert.equal(p.shippingTotal, 0);
  assert.equal(p.blockers.length, 1);

  db.address = { id: 2, latitude: null, longitude: null };
  p = await checkout.preview(7, 2);
  assert.equal(p.address.hasPin, false);
  assert.match(p.blockers[0], /titik lokasi/i);
});

test('preview: alamat terlalu jauh diblokir dengan nama toko', async () => {
  db.address = { id: 3, latitude: String(JAKARTA.lat), longitude: String(JAKARTA.lng) };
  db.farmers = [{ id: 1, latitude: String(MEDAN.lat), longitude: String(MEDAN.lng) }];
  stubCart([group(1)]);
  const p = await checkout.preview(7, 3);
  assert.match(p.blockers[0], /^Toko 1: .*melebihi batas/);
});

test('pengaturan: validasi ongkir, nomor e-wallet, dan Bank 2 harus lengkap', async () => {
  await assert.rejects(settingService.update({ shipping_road_factor: 0.5 }), /Faktor jarak jalan/);
  await assert.rejects(settingService.update({ ewallet_dana_number: 'abc' }), /DANA tidak valid/);
  await assert.rejects(settingService.update({ bank2_name: 'BNI' }), /Bank 2 harus diisi lengkap/);
  await assert.rejects(settingService.update({ bank_name: '' }), /wajib diisi/);
  const out = await settingService.update({
    shipping_per_km: 2500,
    ewallet_dana_number: '081234567890',
    ewallet_ovo_number: '', // opsional boleh kosong
    bank2_name: 'BNI', bank2_account_number: '123', bank2_account_name: 'TaniMarket',
  });
  assert.equal(out.values.shipping_per_km, 2500);
  assert.equal(out.values.ewallet_dana_number, '081234567890');
  assert.equal(out.values.ewallet_ovo_number, '');
});

test('methods(): bank, e-wallet aktif sesuai pengaturan; QRIS aktif bila gambar ada', async () => {
  let m = await payments.methods();
  assert.deepEqual(m.bankTransfer.banks.map((b) => b.code), ['BANK_1', 'BANK_2']);
  assert.deepEqual(m.ewallet.wallets.map((w) => w.code), ['DANA']);
  assert.equal(m.qris.enabled, false);
  assert.equal(m.bankTransfer.isSample, true);

  db.settings.qris_image_url = '/uploads/qris/abc.png';
  m = await payments.methods();
  assert.equal(m.qris.enabled, true);
});

test('create pembayaran: transfer bank / e-wallet / QRIS menyimpan kanal + snapshot tujuan', async () => {
  db.order = { id: 9, buyerId: 7, status: 'PENDING_PAYMENT', createdAt: new Date(), totalAmount: 75000, invoiceNumber: 'INV-1' };
  db.payments = [];
  const user = { id: 7 };

  const bank = await payments.create(user, { orderId: 9, method: 'BANK_TRANSFER', channel: 'BANK_2' });
  assert.equal(bank.channel, 'BANK_2');
  assert.equal(bank.destination.label, 'BNI');

  const ew = await payments.create(user, { orderId: 9, method: 'EWALLET', channel: 'DANA' });
  assert.deepEqual([ew.method, ew.channel, ew.channelLabel, ew.destination.number], ['EWALLET', 'DANA', 'DANA', '081234567890']);

  const qr = await payments.create(user, { orderId: 9, method: 'QRIS' });
  assert.deepEqual([qr.method, qr.channel, qr.destination.imageUrl], ['QRIS', 'QRIS', '/uploads/qris/abc.png']);
  assert.equal(db.created.length, 3);
  assert.equal(db.created[2].status, 'PENDING');
});

test('create pembayaran: kanal tidak valid / tidak tersedia ditolak', async () => {
  const user = { id: 7 };
  await assert.rejects(payments.create(user, { orderId: 9, method: 'BANK_TRANSFER' }), /Pilih bank/);
  await assert.rejects(payments.create(user, { orderId: 9, method: 'EWALLET', channel: 'OVO' }), /Pilih e-wallet/);
  delete db.settings.qris_image_url;
  await assert.rejects(payments.create(user, { orderId: 9, method: 'QRIS' }), /QRIS belum tersedia/);
});

// ---- validator ----
const { validationResult } = require('express-validator');
async function runRules(rules, body) {
  const req = { body, query: {}, params: {}, headers: {} };
  await Promise.all(rules.map((r) => r.run(req)));
  return validationResult(req).array().map((e) => e.path);
}
const addr = { label: 'Rumah', recipientName: 'Budi', phone: '0812345678', street: 'Jl. Gatot Subroto 1', city: 'Medan', province: 'Sumatera Utara', postalCode: '20112', latitude: 3.5952, longitude: 98.6722 };

test('validator alamat: titik lokasi wajib dan harus di Indonesia', async () => {
  const { addressRules } = require(src('validators/address.validator'));
  assert.deepEqual(await runRules(addressRules, addr), []);
  assert.deepEqual(await runRules(addressRules, { ...addr, latitude: undefined, longitude: undefined }), ['latitude', 'longitude']);
  assert.deepEqual(await runRules(addressRules, { ...addr, latitude: 0, longitude: 0 }), ['longitude']);
  assert.deepEqual(await runRules(addressRules, { ...addr, latitude: 51.5, longitude: -0.12 }), ['latitude', 'longitude']);
});

test('validator pembayaran: metode baru diterima, kanal harus kode valid', async () => {
  const { createPaymentRules } = require(src('validators/payment.validator'));
  assert.deepEqual(await runRules(createPaymentRules, { orderId: 1, method: 'QRIS' }), []);
  assert.deepEqual(await runRules(createPaymentRules, { orderId: 1, method: 'EWALLET', channel: 'GOPAY' }), []);
  assert.deepEqual(await runRules(createPaymentRules, { orderId: 1, method: 'CASH' }), ['method']);
  assert.deepEqual(await runRules(createPaymentRules, { orderId: 1, method: 'EWALLET', channel: 'dana; drop' }), ['channel']);
});

test('validator profil toko: koordinat opsional tetapi dibatasi wilayah Indonesia', async () => {
  const { farmerProfileRules } = require(src('validators/profile.validator'));
  const base = { farmName: 'Tani Jaya' };
  assert.deepEqual(await runRules(farmerProfileRules, base), []);
  assert.deepEqual(await runRules(farmerProfileRules, { ...base, latitude: '3.5952', longitude: '98.6722' }), []);
  assert.deepEqual(await runRules(farmerProfileRules, { ...base, latitude: '48.8', longitude: '2.3' }), ['latitude', 'longitude']);
});

// ---- HTTP: CSP mengizinkan tile OpenStreetMap + Nominatim ----
test('CSP mengizinkan tile OpenStreetMap dan Nominatim, tanpa domain Google Maps', async () => {
  const app = require(src('app'));
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    const csp = res.headers.get('content-security-policy');
    assert.match(csp, /img-src[^;]*https:\/\/tile\.openstreetmap\.org/);
    assert.match(csp, /connect-src[^;]*https:\/\/nominatim\.openstreetmap\.org/);
    assert.doesNotMatch(csp, /maps\.googleapis\.com/);
  } finally {
    server.close();
  }
});
