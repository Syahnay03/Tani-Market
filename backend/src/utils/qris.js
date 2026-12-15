/**
 * QRIS statis -> QRIS dinamis (nominal ikut terisi saat dipindai).
 *
 * Payload QRIS berformat EMV QR (TLV: 2 digit tag + 2 digit panjang + isi).
 * Perubahan yang dilakukan:
 *   - tag 01 (point of initiation) "11" (statis) -> "12" (dinamis)
 *   - tag 54 (nominal) disisipkan, urutan tag tetap menaik
 *   - tag 63 (CRC16-CCITT) dihitung ulang
 * Data merchant tidak diubah. Pembayaran tetap masuk ke merchant pemilik QRIS.
 */
const AppError = require('./appError');

function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function parseTlv(payload) {
  const out = [];
  let i = 0;
  while (i < payload.length) {
    if (i + 4 > payload.length) throw new Error('Format QRIS tidak valid (data terpotong)');
    const tag = payload.slice(i, i + 2);
    const len = Number(payload.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(tag) || !Number.isInteger(len) || i + 4 + len > payload.length) throw new Error('Format QRIS tidak valid');
    out.push({ tag, value: payload.slice(i + 4, i + 4 + len) });
    i += 4 + len;
  }
  return out;
}

const tlv = (tag, value) => tag + String(value.length).padStart(2, '0') + value;

// Validasi teks QRIS statis hasil pindai (CRC cocok, struktur benar, memang statis/umum)
function assertStatic(payload) {
  const p = String(payload || '').trim();
  if (p.length < 40 || p.length > 700) throw new AppError('Teks QRIS tidak valid (panjang tidak wajar)', 422);
  let items;
  try { items = parseTlv(p); } catch (e) { throw new AppError(e.message, 422); }
  const crcItem = items[items.length - 1];
  if (!crcItem || crcItem.tag !== '63' || crcItem.value.length !== 4) throw new AppError('Teks QRIS tidak valid (CRC tidak ditemukan)', 422);
  if (crc16(p.slice(0, -4)) !== crcItem.value.toUpperCase()) throw new AppError('Teks QRIS tidak valid (CRC tidak cocok). Salin ulang teks hasil pindai utuh.', 422);
  const get = (t) => (items.find((x) => x.tag === t) || {}).value;
  if (get('00') !== '01') throw new AppError('Teks QRIS tidak valid (bukan format QRIS)', 422);
  if (get('58') !== 'ID') throw new AppError('Teks ini bukan QRIS Indonesia', 422);
  if (!get('59')) throw new AppError('Teks QRIS tidak memuat nama merchant', 422);
  return p;
}

// amount: rupiah bulat
function toDynamic(staticPayload, amount) {
  const p = assertStatic(staticPayload);
  const n = Math.round(Number(amount));
  if (!Number.isFinite(n) || n <= 0) throw new AppError('Nominal QRIS tidak valid', 400);
  const items = parseTlv(p).filter((x) => !['01', '54', '63'].includes(x.tag));
  items.push({ tag: '01', value: '12' }, { tag: '54', value: String(n) });
  items.sort((a, b) => Number(a.tag) - Number(b.tag));
  const body = items.map((x) => tlv(x.tag, x.value)).join('') + '6304';
  return body + crc16(body);
}

module.exports = { crc16, parseTlv, assertStatic, toDynamic };
