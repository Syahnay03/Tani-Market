const prisma = require('../config/database');
const AppError = require('../utils/appError');

// Hanya pengaturan yang benar-benar dipakai sistem
// optional: boleh dikosongkan (mis. e-wallet yang tidak dipakai). group: pengelompokan tampilan.
const DEFINITIONS = {
  commission_rate: { group: 'Umum', type: 'number', min: 0, max: 50, default: 5, label: 'Komisi marketplace (%)', hint: 'Berlaku untuk pesanan baru. Pesanan lama tidak berubah.' },
  payment_expiry_hours: { group: 'Umum', type: 'number', min: 1, max: 168, default: 24, label: 'Batas waktu pembayaran (jam)', hint: 'Pesanan yang belum dibayar dibatalkan otomatis setelah batas ini.' },

  shipping_base_fee: { group: 'Ongkos kirim (berdasarkan jarak titik peta)', type: 'number', min: 0, max: 1000000, default: 8000, label: 'Tarif dasar (Rp)', hint: 'Biaya untuk jarak sampai batas "jarak tarif dasar".' },
  shipping_base_km: { group: 'Ongkos kirim (berdasarkan jarak titik peta)', type: 'number', min: 0, max: 100, default: 3, label: 'Jarak tarif dasar (km)', hint: 'Jarak yang sudah tercakup tarif dasar.' },
  shipping_per_km: { group: 'Ongkos kirim (berdasarkan jarak titik peta)', type: 'number', min: 0, max: 100000, default: 2000, label: 'Tarif per km berikutnya (Rp)', hint: 'Dikenakan untuk setiap km (dibulatkan ke atas) di atas jarak tarif dasar.' },
  shipping_max_km: { group: 'Ongkos kirim (berdasarkan jarak titik peta)', type: 'number', min: 1, max: 5000, default: 100, label: 'Jarak maksimum pengiriman (km)', hint: 'Pesanan dengan jarak lebih jauh ditolak saat checkout.' },
  shipping_road_factor: { group: 'Ongkos kirim (berdasarkan jarak titik peta)', type: 'number', min: 1, max: 3, default: 1.3, label: 'Faktor jarak jalan', hint: 'Jarak garis lurus dikali angka ini sebagai perkiraan jarak tempuh jalan (1,3 = 30% lebih jauh).' },
  shipping_flat_per_seller: { group: 'Ongkos kirim (berdasarkan jarak titik peta)', type: 'number', min: 0, max: 1000000, default: 10000, label: 'Ongkir flat cadangan per toko (Rp)', hint: 'Dipakai hanya bila toko belum menandai lokasinya di peta.' },

  bank_name: { group: 'Transfer bank', type: 'string', max: 80, default: 'Bank Contoh', label: 'Bank 1 - nama bank' },
  bank_account_number: { group: 'Transfer bank', type: 'string', max: 40, default: '0000000000', label: 'Bank 1 - nomor rekening' },
  bank_account_name: { group: 'Transfer bank', type: 'string', max: 100, default: 'TaniMarket (contoh)', label: 'Bank 1 - atas nama' },
  bank2_name: { group: 'Transfer bank', type: 'string', max: 80, default: '', optional: true, label: 'Bank 2 - nama bank', hint: 'Opsional. Isi ketiga kolom Bank 2 sekaligus bila ingin menambah pilihan bank.' },
  bank2_account_number: { group: 'Transfer bank', type: 'string', max: 40, default: '', optional: true, label: 'Bank 2 - nomor rekening' },
  bank2_account_name: { group: 'Transfer bank', type: 'string', max: 100, default: '', optional: true, label: 'Bank 2 - atas nama' },

  ewallet_account_name: { group: 'E-wallet', type: 'string', max: 100, default: '', optional: true, label: 'Atas nama akun e-wallet', hint: 'Dipakai untuk semua e-wallet di bawah. Kosongkan nomor e-wallet yang tidak dipakai.' },
  ewallet_dana_number: { group: 'E-wallet', type: 'string', max: 20, default: '', optional: true, label: 'Nomor DANA' },
  ewallet_ovo_number: { group: 'E-wallet', type: 'string', max: 20, default: '', optional: true, label: 'Nomor OVO' },
  ewallet_gopay_number: { group: 'E-wallet', type: 'string', max: 20, default: '', optional: true, label: 'Nomor GoPay' },
  ewallet_shopeepay_number: { group: 'E-wallet', type: 'string', max: 20, default: '', optional: true, label: 'Nomor ShopeePay' },

  qris_static_payload: { group: 'QRIS', type: 'string', max: 700, default: '', optional: true, label: 'Teks QRIS statis (agar nominal terisi otomatis saat dipindai)', hint: 'Opsional. Pindai gambar QRIS toko dengan aplikasi pembaca QR yang menampilkan teks (mis. Google Lens), lalu tempel teks panjang yang diawali 000201... di sini. Kosongkan bila ingin memakai gambar QRIS biasa.' },
  qris_merchant_name: { group: 'QRIS', type: 'string', max: 100, default: '', optional: true, label: 'Nama merchant QRIS', hint: 'Ditampilkan ke pembeli agar bisa mencocokkan nama saat memindai. Gambar QRIS diunggah di bawah.' },
};

// Format nomor e-wallet (nomor ponsel)
const PHONE_RE = /^[0-9+\-\s]{8,20}$/;
const PHONE_KEYS = ['ewallet_dana_number', 'ewallet_ovo_number', 'ewallet_gopay_number', 'ewallet_shopeepay_number'];
const BANK2_KEYS = ['bank2_name', 'bank2_account_number', 'bank2_account_name'];
const QRIS_IMAGE_KEY = 'qris_image_url';

async function get() {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: Object.keys(DEFINITIONS) } } });
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const values = {};
  for (const [key, def] of Object.entries(DEFINITIONS)) {
    if (stored[key] === undefined) values[key] = def.default;
    else values[key] = def.type === 'number' ? Number(stored[key]) : stored[key];
  }
  const img = await prisma.siteSetting.findUnique({ where: { key: QRIS_IMAGE_KEY } });
  const hasFile = img && img.value && uploadExists(img.value);
  return { values, definitions: DEFINITIONS, qrisImageUrl: hasFile ? img.value : null, qrisImageMissing: Boolean(img && img.value && !hasFile) };
}

async function update(input) {
  const errors = [];
  const clean = {};

  for (const [key, raw] of Object.entries(input)) {
    const def = DEFINITIONS[key];
    if (!def) { errors.push({ field: key, message: `Pengaturan "${key}" tidak dikenal` }); continue; }

    if (def.type === 'number') {
      const n = Number(raw);
      if (raw === '' || raw === null || !Number.isFinite(n) || n < def.min || n > def.max) {
        errors.push({ field: key, message: `${def.label} harus berupa angka ${def.min} - ${def.max}` });
      } else {
        clean[key] = String(n);
      }
    } else {
      const s = String(raw === null || raw === undefined ? '' : raw).trim();
      if (!s && def.optional) clean[key] = '';
      else if (!s || s.length > def.max) errors.push({ field: key, message: `${def.label} wajib diisi (maks. ${def.max} karakter)` });
      else if (key === 'qris_static_payload' && s) { try { clean[key] = qris.assertStatic(s); } catch (e) { errors.push({ field: key, message: e.message }); } }
      else if (PHONE_KEYS.includes(key) && !PHONE_RE.test(s)) errors.push({ field: key, message: `${def.label} tidak valid (8-20 digit)` });
      else clean[key] = s;
    }
  }
  // Bank 2: ketiga kolom diisi semua atau dikosongkan semua
  if (BANK2_KEYS.some((k) => k in clean)) {
    const stored = await prisma.siteSetting.findMany({ where: { key: { in: BANK2_KEYS } } });
    const merged = Object.fromEntries(stored.map((r) => [r.key, r.value]));
    Object.assign(merged, clean);
    const filled = BANK2_KEYS.filter((k) => merged[k]);
    if (filled.length && filled.length < BANK2_KEYS.length) {
      errors.push({ field: 'bank2_name', message: 'Data Bank 2 harus diisi lengkap (nama bank, nomor rekening, atas nama) atau dikosongkan semua' });
    }
  }
  if (errors.length) throw new AppError(errors[0].message, 422, errors);

  await prisma.$transaction(
    Object.entries(clean).map(([key, value]) =>
      prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } })
    )
  );
  return get();
}

const { removeByUrl, uploadExists } = require('../utils/files');
const qris = require('../utils/qris');

async function setQrisImage(file) {
  const old = await prisma.siteSetting.findUnique({ where: { key: QRIS_IMAGE_KEY } });
  const value = `/uploads/qris/${file.filename}`;
  await prisma.siteSetting.upsert({ where: { key: QRIS_IMAGE_KEY }, update: { value }, create: { key: QRIS_IMAGE_KEY, value } });
  if (old && old.value) removeByUrl(old.value);
  return value;
}

async function removeQrisImage() {
  const old = await prisma.siteSetting.findUnique({ where: { key: QRIS_IMAGE_KEY } });
  if (old) {
    await prisma.siteSetting.delete({ where: { key: QRIS_IMAGE_KEY } });
    if (old.value) removeByUrl(old.value);
  }
}

module.exports = { DEFINITIONS, QRIS_IMAGE_KEY, get, update, setQrisImage, removeQrisImage };
