const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { uploadExists } = require('../utils/files');
const qris = require('../utils/qris');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { getSettings, PAYMENT_DEFAULTS } = require('../utils/settings');
const { notifyUsers, adminIds } = require('../utils/notify');
const { PROOF_DIR } = require('../utils/uploadProof');
const { cancelOrder } = require('./orderLifecycle.service');
const gateway = require('./gateway.service');

const simulationEnabled = () => process.env.PAYMENT_SIMULATION !== 'false';

// Metode manual: pembeli membayar lalu mengunggah bukti, admin memverifikasi
const MANUAL_METHODS = ['BANK_TRANSFER', 'EWALLET', 'QRIS'];
const EWALLETS = [
  { code: 'DANA', name: 'DANA', key: 'ewallet_dana_number' },
  { code: 'OVO', name: 'OVO', key: 'ewallet_ovo_number' },
  { code: 'GOPAY', name: 'GoPay', key: 'ewallet_gopay_number' },
  { code: 'SHOPEEPAY', name: 'ShopeePay', key: 'ewallet_shopeepay_number' },
];
const CHANNEL_KEYS = [
  'bank_name', 'bank_account_number', 'bank_account_name',
  'bank2_name', 'bank2_account_number', 'bank2_account_name',
  'ewallet_account_name', ...EWALLETS.map((w) => w.key),
  'qris_merchant_name', 'qris_image_url', 'qris_static_payload',
];

function toPaymentDto(p) {
  const meta = p.gatewayPayload && typeof p.gatewayPayload === 'object' ? p.gatewayPayload : {};
  return {
    id: p.id,
    orderId: p.orderId,
    method: p.method,
    channel: p.channel || null,
    channelLabel: (meta.destination && meta.destination.label) || null,
    destination: MANUAL_METHODS.includes(p.method) ? meta.destination || null : null,
    status: p.status,
    amount: Number(p.amount),
    hasProof: Boolean(p.proofUrl),
    rejectionReason: meta.rejectionReason || null,
    redirectUrl: p.method === 'GATEWAY' && p.status === 'PENDING' ? meta.redirectUrl || null : null,
    paidAt: p.paidAt,
    createdAt: p.createdAt,
    expiredAt: p.expiredAt,
  };
}

// Tujuan pembayaran manual (bank, e-wallet, QRIS) dari pengaturan admin
async function loadChannels(db) {
  const rows = await db.siteSetting.findMany({ where: { key: { in: CHANNEL_KEYS } } });
  const v = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  const banks = [];
  const b1 = {
    name: v.bank_name || PAYMENT_DEFAULTS.bank_name,
    accountNumber: v.bank_account_number || PAYMENT_DEFAULTS.bank_account_number,
    accountName: v.bank_account_name || PAYMENT_DEFAULTS.bank_account_name,
  };
  banks.push({ code: 'BANK_1', ...b1 });
  if (v.bank2_name && v.bank2_account_number && v.bank2_account_name) {
    banks.push({ code: 'BANK_2', name: v.bank2_name, accountNumber: v.bank2_account_number, accountName: v.bank2_account_name });
  }
  const isSample =
    b1.name === PAYMENT_DEFAULTS.bank_name &&
    b1.accountNumber === PAYMENT_DEFAULTS.bank_account_number &&
    b1.accountName === PAYMENT_DEFAULTS.bank_account_name;

  const wallets = EWALLETS.filter((w) => v[w.key]).map((w) => ({
    code: w.code,
    name: w.name,
    number: v[w.key],
    accountName: v.ewallet_account_name || '',
  }));

  return {
    banks,
    isSample,
    wallets,
    // QRIS hanya aktif bila file gambarnya benar-benar ada di server
    qris: {
      imageUrl: uploadExists(v.qris_image_url) ? v.qris_image_url : null,
      merchantName: v.qris_merchant_name || '',
      staticPayload: v.qris_static_payload || null,
    },
  };
}

async function methods() {
  const s = await getSettings(prisma, PAYMENT_DEFAULTS);
  const ch = await loadChannels(prisma);
  return {
    simulation: { enabled: simulationEnabled() },
    bankTransfer: { enabled: ch.banks.length > 0, banks: ch.banks, isSample: ch.isSample },
    ewallet: { enabled: ch.wallets.length > 0, wallets: ch.wallets },
    qris: {
      enabled: Boolean(ch.qris.imageUrl || ch.qris.staticPayload),
      imageUrl: ch.qris.imageUrl,
      merchantName: ch.qris.merchantName,
      dynamic: Boolean(ch.qris.staticPayload), // nominal terisi otomatis saat dipindai
    },
    gateway: { enabled: gateway.isConfigured() },
    expiryHours: s.payment_expiry_hours,
  };
}

// Memilih tujuan pembayaran manual; snapshot disimpan di pembayaran agar tidak berubah bila pengaturan diubah
async function resolveManualChannel(method, channel, amount) {
  const ch = await loadChannels(prisma);

  if (method === 'BANK_TRANSFER') {
    const bank = ch.banks.find((b) => b.code === channel);
    if (!bank) throw new AppError('Pilih bank tujuan transfer yang tersedia', 422);
    return { code: bank.code, destination: { label: bank.name, number: bank.accountNumber, accountName: bank.accountName } };
  }
  if (method === 'EWALLET') {
    const w = ch.wallets.find((x) => x.code === channel);
    if (!w) throw new AppError('Pilih e-wallet tujuan yang tersedia', 422);
    return { code: w.code, destination: { label: w.name, number: w.number, accountName: w.accountName } };
  }
  // QRIS
  if (!ch.qris.imageUrl && !ch.qris.staticPayload) throw new AppError('Pembayaran QRIS belum tersedia', 400);
  const destination = { label: 'QRIS', imageUrl: ch.qris.imageUrl, merchantName: ch.qris.merchantName };
  // QRIS dinamis: nominal pesanan disisipkan ke payload; gagal -> kembali ke gambar QRIS statis bila ada
  if (ch.qris.staticPayload) {
    try { destination.qrisPayload = qris.toDynamic(ch.qris.staticPayload, amount); } catch (e) { if (!ch.qris.imageUrl) throw e; }
  }
  return { code: 'QRIS', destination };
}

// Menandai pesanan lunas dan memberi tahu petani + pembeli (di dalam transaksi)
async function markOrderPaid(tx, order) {
  const res = await tx.order.updateMany({ where: { id: order.id, status: 'PENDING_PAYMENT' }, data: { status: 'PAID' } });
  if (res.count !== 1) return false;

  const sellers = await tx.sellerOrder.findMany({ where: { orderId: order.id }, select: { farmer: { select: { userId: true } } } });
  await notifyUsers(tx, sellers.map((s) => s.farmer.userId), 'Pesanan dibayar', `Pesanan ${order.invoiceNumber} sudah dibayar dan siap diproses.`);
  await notifyUsers(tx, [order.buyerId], 'Pembayaran diterima', `Pembayaran pesanan ${order.invoiceNumber} berhasil.`);
  return true;
}

async function getOwnedOrder(userId, orderId) {
  const order = await prisma.order.findFirst({ where: { id: orderId, buyerId: userId } });
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
  return order;
}

async function forOrder(userId, orderId) {
  const order = await getOwnedOrder(userId, orderId);
  const payments = await prisma.payment.findMany({ where: { orderId }, orderBy: { id: 'desc' } });
  const s = await getSettings(prisma, PAYMENT_DEFAULTS);
  const dtos = payments.map(toPaymentDto);
  return {
    order: {
      id: order.id,
      invoiceNumber: order.invoiceNumber,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      createdAt: order.createdAt,
      expiresAt:
        order.status === 'PENDING_PAYMENT'
          ? new Date(order.createdAt.getTime() + s.payment_expiry_hours * 3600 * 1000)
          : null,
    },
    payments: dtos,
    active: dtos.find((p) => ['PENDING', 'WAITING_CONFIRMATION', 'PAID'].includes(p.status)) || dtos[0] || null,
  };
}

async function create(user, { orderId, method, channel }) {
  const order = await getOwnedOrder(user.id, orderId);
  if (order.status !== 'PENDING_PAYMENT') throw new AppError('Pesanan ini tidak sedang menunggu pembayaran', 409);

  const open = await prisma.payment.findMany({
    where: { orderId, status: { in: ['PENDING', 'WAITING_CONFIRMATION', 'PAID'] } },
  });
  if (open.some((p) => p.status === 'PAID')) throw new AppError('Pesanan sudah dibayar', 409);
  if (open.some((p) => p.status === 'WAITING_CONFIRMATION')) {
    throw new AppError('Pembayaran Anda sedang diverifikasi admin', 409);
  }

  const s = await getSettings(prisma, PAYMENT_DEFAULTS);
  const expiredAt = new Date(order.createdAt.getTime() + s.payment_expiry_hours * 3600 * 1000);
  const amount = order.totalAmount;

  if (method === 'SIMULATION') {
    if (!simulationEnabled()) throw new AppError('Mode pembayaran simulasi dinonaktifkan', 403);
    const payment = await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'EXPIRED' } });
      const ok = await markOrderPaid(tx, order);
      if (!ok) throw new AppError('Pesanan tidak lagi menunggu pembayaran', 409);
      return tx.payment.create({
        data: {
          orderId,
          method: 'SIMULATION',
          status: 'PAID',
          amount,
          paidAt: new Date(),
          gatewayRef: 'SIM-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
          gatewayPayload: { simulated: true },
        },
      });
    });
    return toPaymentDto(payment);
  }

  if (MANUAL_METHODS.includes(method)) {
    const target = await resolveManualChannel(method, channel, amount);
    const payment = await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'EXPIRED' } });
      return tx.payment.create({
        data: {
          orderId,
          method,
          channel: target.code,
          status: 'PENDING',
          amount,
          expiredAt,
          gatewayPayload: { destination: target.destination },
        },
      });
    });
    return toPaymentDto(payment);
  }

  // GATEWAY
  if (!gateway.isConfigured()) throw new AppError('Payment gateway belum dikonfigurasi', 400);
  await prisma.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'EXPIRED' } });
  const payment = await prisma.payment.create({ data: { orderId, method: 'GATEWAY', status: 'PENDING', amount, expiredAt } });
  const buyer = await prisma.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true } });
  try {
    const gwOrderId = `${order.invoiceNumber}-${payment.id}`;
    const tx = await gateway.createTransaction({ orderId: gwOrderId, amount: Number(amount), customer: buyer });
    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: { gatewayRef: gwOrderId, gatewayPayload: { token: tx.token, redirectUrl: tx.redirectUrl } },
    });
    return toPaymentDto(updated);
  } catch (err) {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
    throw err;
  }
}

async function uploadProof(userId, paymentId, file) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, order: { buyerId: userId } },
    include: { order: true },
  });
  if (!payment) throw new AppError('Pembayaran tidak ditemukan', 404);
  if (!MANUAL_METHODS.includes(payment.method)) throw new AppError('Bukti hanya untuk pembayaran transfer bank, e-wallet, atau QRIS', 409);
  if (payment.status !== 'PENDING') throw new AppError('Pembayaran ini tidak dapat menerima bukti lagi', 409);
  if (payment.order.status !== 'PENDING_PAYMENT') throw new AppError('Pesanan tidak sedang menunggu pembayaran', 409);

  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.update({
      where: { id: paymentId },
      data: { proofUrl: file.filename, status: 'WAITING_CONFIRMATION' },
    });
    await notifyUsers(tx, await adminIds(tx), 'Bukti pembayaran baru', `Pesanan ${payment.order.invoiceNumber} menunggu verifikasi pembayaran.`);
    return p;
  });

  if (payment.proofUrl) fs.unlink(path.join(PROOF_DIR, path.basename(payment.proofUrl)), () => {});
  return toPaymentDto(updated);
}

async function getOwned(userId, id) {
  const payment = await prisma.payment.findFirst({ where: { id, order: { buyerId: userId } } });
  if (!payment) throw new AppError('Pembayaran tidak ditemukan', 404);
  return toPaymentDto(payment);
}

// Path file bukti: hanya pemilik pesanan atau admin
async function proofPath(user, id) {
  const payment = await prisma.payment.findUnique({ where: { id }, include: { order: { select: { buyerId: true } } } });
  if (!payment || !payment.proofUrl) throw new AppError('Bukti pembayaran tidak ditemukan', 404);
  if (user.role !== 'ADMIN' && payment.order.buyerId !== user.id) throw new AppError('Bukti pembayaran tidak ditemukan', 404);

  const file = path.join(PROOF_DIR, path.basename(payment.proofUrl));
  if (!fs.existsSync(file)) throw new AppError('File bukti tidak ditemukan', 404);
  return file;
}

// ---------------- ADMIN ----------------
async function adminList(q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = {};
  if (q.status) where.status = q.status;
  if (q.method) where.method = q.method;

  const [total, items] = await prisma.$transaction([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { order: { select: { invoiceNumber: true, status: true, buyer: { select: { name: true, email: true } } } } },
    }),
  ]);

  return {
    items: items.map((p) => ({
      ...toPaymentDto(p),
      invoiceNumber: p.order.invoiceNumber,
      orderStatus: p.order.status,
      buyer: p.order.buyer,
    })),
    meta: buildMeta(page, limit, total),
  };
}

async function adminReview(adminId, paymentId, { action, reason }) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
  if (!payment) throw new AppError('Pembayaran tidak ditemukan', 404);
  if (!MANUAL_METHODS.includes(payment.method)) throw new AppError('Hanya pembayaran transfer bank, e-wallet, dan QRIS yang dikonfirmasi manual', 409);
  if (payment.status !== 'WAITING_CONFIRMATION') throw new AppError('Pembayaran ini tidak sedang menunggu konfirmasi', 409);

  const updated = await prisma.$transaction(async (tx) => {
    if (action === 'CONFIRM') {
      const ok = await markOrderPaid(tx, payment.order);
      if (!ok) throw new AppError('Pesanan tidak lagi menunggu pembayaran', 409);
      return tx.payment.update({
        where: { id: paymentId },
        data: { status: 'PAID', paidAt: new Date(), gatewayPayload: { ...(payment.gatewayPayload || {}), reviewedBy: adminId } },
      });
    }
    const p = await tx.payment.update({
      where: { id: paymentId },
      data: { status: 'FAILED', gatewayPayload: { ...(payment.gatewayPayload || {}), reviewedBy: adminId, rejectionReason: reason } },
    });
    await notifyUsers(tx, [payment.order.buyerId], 'Pembayaran ditolak', `Bukti pembayaran pesanan ${payment.order.invoiceNumber} ditolak. Alasan: ${reason}`);
    return p;
  });
  return toPaymentDto(updated);
}

// ---------------- WEBHOOK GATEWAY ----------------
async function handleWebhook(payload) {
  if (!gateway.isConfigured()) throw new AppError('Payment gateway tidak aktif', 400);
  if (!gateway.verifySignature(payload)) throw new AppError('Signature tidak valid', 403);

  const payment = await prisma.payment.findFirst({
    where: { gatewayRef: String(payload.order_id) },
    include: { order: true },
  });
  if (!payment) throw new AppError('Transaksi tidak ditemukan', 404);
  if (Math.round(Number(payload.gross_amount)) !== Math.round(Number(payment.amount))) {
    throw new AppError('Nominal pembayaran tidak sesuai', 400);
  }
  if (payment.status === 'PAID') return { ignored: true }; // idempoten

  const mapped = gateway.mapStatus(payload);

  if (mapped === 'PAID') {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'PAID', paidAt: new Date(), gatewayPayload: { ...(payment.gatewayPayload || {}), notification: payload } },
      });
      const ok = await markOrderPaid(tx, payment.order);
      if (!ok) {
        // Dana masuk untuk pesanan yang sudah tidak aktif: admin perlu refund manual
        await notifyUsers(tx, await adminIds(tx), 'Perlu refund manual', `Pembayaran masuk untuk pesanan ${payment.order.invoiceNumber} yang sudah ${payment.order.status}.`);
      }
    });
  } else if (['FAILED', 'EXPIRED'].includes(mapped) && payment.status === 'PENDING') {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: mapped } });
  }
  return { status: mapped };
}

// ---------------- KEDALUWARSA ----------------
async function expireOverdue() {
  const s = await getSettings(prisma, PAYMENT_DEFAULTS);
  const cutoff = new Date(Date.now() - s.payment_expiry_hours * 3600 * 1000);
  const orders = await prisma.order.findMany({
    where: {
      status: 'PENDING_PAYMENT',
      createdAt: { lt: cutoff },
      payments: { none: { status: 'WAITING_CONFIRMATION' } },
    },
    select: { id: true },
    take: 50,
  });

  let done = 0;
  for (const o of orders) {
    try {
      await cancelOrder(o.id, { reason: 'expired', paymentStatus: 'EXPIRED' });
      done += 1;
    } catch (err) {
      console.error(`[JOB] gagal membatalkan pesanan ${o.id}:`, err.message);
    }
  }
  return done;
}

module.exports = {
  methods,
  forOrder,
  create,
  uploadProof,
  getOwned,
  proofPath,
  adminList,
  adminReview,
  handleWebhook,
  expireOverdue,
};
