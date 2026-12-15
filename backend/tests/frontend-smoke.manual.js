// Uji manual UI: npm i -D jsdom && node tests/frontend-smoke.manual.js
const { JSDOM } = require('jsdom');
const fs = require('fs');
const FE = '' + require('path').join(__dirname, '..', '..', 'frontend', 'assets', 'js') + '/';
const assert = require('assert');

function makeWindow(fetchImpl) {
  const dom = new JSDOM('<!doctype html><body><div id="alertBox" class="alert d-none"></div><div id="root"></div><div id="payView"></div></body>', { runScripts: 'dangerously', url: 'http://localhost:5000/' });
  const w = dom.window;
  w.fetch = fetchImpl;
  w.localStorage.setItem('tc_token', 't');
  w.localStorage.setItem('tc_user', JSON.stringify({ name: 'Budi', phone: '0812345678' }));
  w.load = (f) => { const el = w.document.createElement('script'); el.textContent = fs.readFileSync(FE + f, 'utf8'); w.document.body.appendChild(el); };
  w.run = (code) => { const el = w.document.createElement('script'); el.textContent = code; w.document.body.appendChild(el); };
  for (const f of ['api.js', 'ui.js']) w.load(f);
  return w;
}
const json = (data, ok = true, status = 200) => Promise.resolve({ ok, status, json: async () => data });

(async () => {
  // ---- 1) Form alamat tanpa Google Maps (key kosong): koordinat manual -> body POST memuat lat/lng
  const calls = [];
  const w = makeWindow((url, opts) => {
    calls.push({ url, opts });
    if (url === '/api/addresses') return json({ success: true, data: { address: { id: 5 } } }, true, 201);
    return json({ success: false, message: 'x' }, false, 404);
  });
  w.load('maps.js');
  w.load('address-form.js');
  let saved = null;
  w.run('window.__form = buildAddressForm({ onSaved: (a) => { window.__saved = a; } }); document.getElementById("root").appendChild(window.__form);');
  await new Promise((r) => setTimeout(r, 30));
  const doc = w.document;
  assert.ok(doc.querySelector('.map-picker'), 'picker dirender');
  const leafletScript = doc.querySelector('script[src*="leaflet"]');
  assert.ok(leafletScript, 'Leaflet dimuat dari folder lokal');
  leafletScript.dispatchEvent(new w.Event('error')); // simulasi gagal memuat peta
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(/Gagal memuat peta/.test(doc.querySelector('.map-picker').textContent), 'pesan gagal muat tampil');
  assert.ok(!doc.querySelector('.map-picker .row').classList.contains('d-none'), 'input manual terbuka saat peta gagal');

  // submit tanpa titik -> ditolak di sisi klien
  const form = w.__form;
  const set = (name, val) => { const el = [...form.querySelectorAll('input,textarea')].find((i) => i.getAttribute('placeholder') === name || i.maxLength === val.len); };
  const inputs = form.querySelectorAll('input.form-control, textarea.form-control');
  inputs[0].value = 'Rumah'; // label
  form.dispatchEvent(new w.Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(/Tandai lokasi/.test(doc.querySelector('#root .alert').textContent), 'submit tanpa titik ditolak');
  assert.ok(!calls.some((c) => c.url === '/api/addresses'), 'tidak ada request tanpa titik');

  // isi koordinat manual
  const manual = doc.querySelectorAll('.map-picker .row input');
  manual[0].value = '3.5952'; manual[0].dispatchEvent(new w.Event('change'));
  manual[1].value = '98.6722'; manual[1].dispatchEvent(new w.Event('change'));
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(/Titik lokasi dipilih: 3.595200, 98.672200/.test(doc.querySelector('.map-picker').textContent), 'titik terpilih ditampilkan');
  form.dispatchEvent(new w.Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 20));
  const post = calls.find((c) => c.url === '/api/addresses');
  assert.ok(post, 'POST alamat terkirim');
  const body = JSON.parse(post.opts.body);
  assert.strictEqual(body.latitude, 3.5952);
  assert.strictEqual(body.longitude, 98.6722);
  console.log('OK form alamat: koordinat manual terkirim', body.latitude, body.longitude);

  // ---- 2) parseGeocode
  w.run(`window.__geo = TCMaps.parseNominatim({ display_name: 'x', address: { road: 'Jl. Gatot Subroto', house_number: '1', suburb: 'Petisah Tengah', county: 'Kota Medan', state: 'Sumatera Utara', postcode: '20112', country: 'Indonesia' } })`);
  const res = w.__geo;
  assert.strictEqual(res.city, 'Kota Medan');
  assert.strictEqual(res.province, 'Sumatera Utara');
  assert.strictEqual(res.postalCode, '20112');
  assert.strictEqual(res.formatted, 'Jl. Gatot Subroto 1, Petisah Tengah');
  console.log('OK parseNominatim:', JSON.stringify(res));

  // ---- 3) Halaman pembayaran: QRIS / e-wallet / bank
  const methods = {
    simulation: { enabled: false },
    bankTransfer: { enabled: true, isSample: false, banks: [{ code: 'BANK_1', name: 'BCA', accountNumber: '111', accountName: 'TaniMarket' }, { code: 'BANK_2', name: 'BNI', accountNumber: '222', accountName: 'TaniMarket' }] },
    ewallet: { enabled: true, wallets: [{ code: 'DANA', name: 'DANA', number: '0812', accountName: 'TaniMarket' }] },
    qris: { enabled: true, imageUrl: '/uploads/qris/a.png', merchantName: 'TaniMarket Medan' },
    gateway: { enabled: false },
  };
  let active = null;
  const posts = [];
  const w2 = makeWindow((url, opts) => {
    if (url.startsWith('/api/payments/order/')) return json({ success: true, data: { order: { id: 9, invoiceNumber: 'INV-1', status: 'PENDING_PAYMENT', totalAmount: 75000, expiresAt: null }, payments: active ? [active] : [], active } });
    if (url === '/api/payments/methods') return json({ success: true, data: methods });
    if (url === '/api/payments' && opts.method === 'POST') {
      const b = JSON.parse(opts.body); posts.push(b);
      const dest = b.method === 'QRIS' ? { label: 'QRIS', imageUrl: '/uploads/qris/a.png', merchantName: 'TaniMarket Medan' }
        : b.method === 'EWALLET' ? { label: 'DANA', number: '0812', accountName: 'TaniMarket' } : { label: 'BNI', number: '222', accountName: 'TaniMarket' };
      active = { id: 3, method: b.method, channel: b.channel || 'QRIS', status: 'PENDING', destination: dest, hasProof: false };
      return json({ success: true, data: { payment: active } }, true, 201);
    }
    return json({ success: false, message: 'x' }, false, 404);
  });
  w2.history.pushState({}, '', '/buyer/payment.html?orderId=9');
  w2.run('window.TC_READY = Promise.resolve({ name: "Budi" });');
  w2.load('shop.js');
  w2.load('buyer-payment.js');
  await new Promise((r) => setTimeout(r, 50));
  const txt = () => w2.document.getElementById('payView').textContent;
  assert.ok(/Transfer bank/.test(txt()) && /E-wallet/.test(txt()) && /QRIS/.test(txt()), 'tiga metode tampil');
  const btn = (label) => [...w2.document.querySelectorAll('#payView button')].find((b) => b.textContent === label);
  console.log([...w2.document.querySelectorAll('#payView button')].map(b=>JSON.stringify(b.textContent)).join(' ')); assert.ok(btn('BCA') && btn('BNI') && btn('DANA') && btn('Bayar dengan QRIS'), 'tombol kanal tampil');

  btn('Bayar dengan QRIS').click();
  await new Promise((r) => setTimeout(r, 50));
  assert.deepStrictEqual(posts[0], { orderId: 9, method: 'QRIS' });
  assert.ok(w2.document.querySelector('#payView img.qris-img'), 'gambar QRIS tampil');
  assert.ok(/Rp\s?75\.000/.test(txt()), 'nominal tampil');
  console.log('OK pembayaran QRIS: panel + gambar + nominal');

  active = null; posts.length = 0;
  btn('Pilih metode lain').click();
  await new Promise((r) => setTimeout(r, 50));
  btn('DANA').click();
  await new Promise((r) => setTimeout(r, 50));
  assert.deepStrictEqual(posts[0], { orderId: 9, method: 'EWALLET', channel: 'DANA' });
  assert.ok(/Nomor/.test(txt()) && /0812/.test(txt()), 'detail e-wallet tampil');
  console.log('OK pembayaran e-wallet: kanal DANA terkirim');

  btn('Pilih metode lain').click();
  await new Promise((r) => setTimeout(r, 50));
  btn('BNI').click();
  await new Promise((r) => setTimeout(r, 50));
  assert.deepStrictEqual(posts[1], { orderId: 9, method: 'BANK_TRANSFER', channel: 'BANK_2' });
  assert.ok(/No\. rekening/.test(txt()) && /222/.test(txt()));
  console.log('OK pembayaran transfer bank: BANK_2 terkirim');
})().catch((e) => { console.error('GAGAL', e); process.exit(1); });

// ---- 4) Checkout: ongkir mengikuti alamat terpilih, alamat tanpa titik diblokir
(async () => {
  const calls = [];
  const addrs = [
    { id: 1, label: 'Rumah', recipientName: 'Budi', phone: '0812', street: 'Jl. A 1', city: 'Medan', province: 'Sumut', postalCode: '20112', isDefault: true, hasPin: true, latitude: 3.6, longitude: 98.48 },
    { id: 2, label: 'Kantor', recipientName: 'Budi', phone: '0812', street: 'Jl. B 2', city: 'Medan', province: 'Sumut', postalCode: '20113', isDefault: false, hasPin: false },
  ];
  const grp = (cost, km, basis, note) => ({ farmer: { id: 1, farmName: 'Tani Jaya' }, subtotal: 50000, items: [{ available: true, quantity: 2, lineTotal: 50000, product: { name: 'Tomat' } }], shippingCost: cost, distanceKm: km, shippingBasis: basis, shippingNote: note });
  const w = makeWindow((url) => {
    calls.push(url);
    if (url === '/api/addresses') return json({ success: true, data: { addresses: addrs } });
    if (url.startsWith('/api/checkout/preview')) {
      const id = new URL(url, 'http://x').searchParams.get('addressId');
      if (id === '2') return json({ success: true, data: { groups: [grp(0, null, 'PENDING', null)], subtotal: 50000, shippingTotal: 0, total: 50000, totalQuantity: 2, hasIssues: false, blockers: ['Tandai titik lokasi alamat di peta (edit alamat) agar ongkir dapat dihitung'] } });
      return json({ success: true, data: { groups: [grp(14000, 22.4, 'DISTANCE', null)], subtotal: 50000, shippingTotal: 14000, total: 64000, totalQuantity: 2, hasIssues: false, blockers: [] } });
    }
    return json({ success: false, message: 'x' }, false, 404);
  });
  w.document.body.insertAdjacentHTML('beforeend', '<div id="checkoutBody"></div><div id="addressList"></div><div id="addressFormBox"></div><button id="addAddressBtn"></button><div id="summary"></div><textarea id="notes"></textarea>');
  w.run('window.Site = { render(){}, requireBuyer: async () => ({ name: "Budi" }) };');
  w.load('maps.js'); w.load('address-form.js'); w.load('checkout.js');
  await new Promise((r) => setTimeout(r, 60));
  const sum = () => w.document.getElementById('summary').textContent;
  assert.ok(calls.includes('/api/checkout/preview?addressId=1'), 'preview memakai alamat utama');
  assert.ok(/22,4 km/.test(sum()) && /Rp\s?14\.000/.test(sum()), 'jarak + ongkir tampil: ' + sum());
  const orderBtn = () => [...w.document.querySelectorAll('#summary button')].find((b) => /Buat Pesanan/.test(b.textContent));
  assert.ok(!orderBtn().disabled, 'tombol pesan aktif');
  assert.ok(/Belum ada titik lokasi/.test(w.document.getElementById('addressList').textContent), 'badge alamat tanpa titik');

  w.document.querySelectorAll('#addressList input[type=radio]')[1].dispatchEvent(new w.Event('change'));
  await new Promise((r) => setTimeout(r, 40));
  assert.ok(calls.includes('/api/checkout/preview?addressId=2'), 'preview dimuat ulang saat alamat berganti');
  assert.ok(orderBtn().disabled, 'tombol pesan nonaktif untuk alamat tanpa titik');
  assert.ok(/Tandai titik lokasi/.test(sum()), 'pemblokir tampil');
  console.log('OK checkout: ongkir per jarak + pemblokir alamat tanpa titik');
})().catch((e) => { console.error('GAGAL checkout', e); process.exit(1); });
