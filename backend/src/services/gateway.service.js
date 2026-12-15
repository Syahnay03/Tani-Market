/**
 * Integrasi payment gateway Midtrans (Snap).
 * Aktif hanya jika MIDTRANS_SERVER_KEY diisi di .env.
 * CATATAN: bagian ini disiapkan sesuai dokumentasi Midtrans namun belum diuji
 * dengan akun Midtrans sungguhan. Uji dulu di sandbox sebelum dipakai.
 */
const crypto = require('crypto');
const AppError = require('../utils/appError');

const serverKey = () => process.env.MIDTRANS_SERVER_KEY || '';
const isProduction = () => process.env.MIDTRANS_IS_PRODUCTION === 'true';

exports.isConfigured = () => Boolean(serverKey());

exports.createTransaction = async ({ orderId, amount, customer }) => {
  const url = isProduction()
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: 'Basic ' + Buffer.from(serverKey() + ':').toString('base64'),
      },
      body: JSON.stringify({
        transaction_details: { order_id: orderId, gross_amount: Math.round(amount) },
        customer_details: { first_name: customer.name, email: customer.email, phone: customer.phone || undefined },
      }),
    });
  } catch (err) {
    throw new AppError('Tidak dapat menghubungi payment gateway', 502);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.redirect_url) throw new AppError('Payment gateway menolak pembuatan transaksi', 502);
  return { token: data.token, redirectUrl: data.redirect_url };
};

// signature_key = SHA512(order_id + status_code + gross_amount + serverKey)
exports.verifySignature = (payload) => {
  if (!payload || !payload.signature_key) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey()}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(payload.signature_key));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

exports.mapStatus = (payload) => {
  const s = payload.transaction_status;
  if (s === 'settlement') return 'PAID';
  if (s === 'capture') return payload.fraud_status === 'challenge' ? 'PENDING' : 'PAID';
  if (s === 'pending') return 'PENDING';
  if (s === 'expire') return 'EXPIRED';
  if (s === 'deny' || s === 'cancel' || s === 'failure') return 'FAILED';
  return 'PENDING';
};
