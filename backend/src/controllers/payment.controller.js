const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { removeFiles } = require('../utils/files');
const service = require('../services/payment.service');

const pid = (req) => parseInt(req.params.id, 10);

exports.methods = asyncHandler(async (req, res) => {
  success(res, await service.methods(), 'Metode pembayaran');
});

exports.forOrder = asyncHandler(async (req, res) => {
  success(res, await service.forOrder(req.user.id, parseInt(req.params.orderId, 10)), 'Pembayaran pesanan');
});

exports.create = asyncHandler(async (req, res) => {
  const payment = await service.create(req.user, req.body);
  success(res, { payment }, 'Pembayaran dibuat', 201);
});

exports.uploadProof = asyncHandler(async (req, res) => {
  try {
    const payment = await service.uploadProof(req.user.id, pid(req), req.file);
    success(res, { payment }, 'Bukti pembayaran dikirim, menunggu verifikasi admin');
  } catch (err) {
    removeFiles(req.file ? [req.file] : []);
    throw err;
  }
});

exports.get = asyncHandler(async (req, res) => {
  success(res, { payment: await service.getOwned(req.user.id, pid(req)) }, 'Detail pembayaran');
});

exports.proof = asyncHandler(async (req, res) => {
  const file = await service.proofPath(req.user, pid(req));
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(file);
});

exports.webhook = asyncHandler(async (req, res) => {
  const result = await service.handleWebhook(req.body);
  success(res, result, 'Notifikasi diproses');
});

// ---- admin ----
exports.adminList = asyncHandler(async (req, res) => {
  const { items, meta } = await service.adminList(req.query);
  success(res, { payments: items }, 'Daftar pembayaran', 200, meta);
});

exports.adminReview = asyncHandler(async (req, res) => {
  const payment = await service.adminReview(req.user.id, pid(req), req.body);
  success(res, { payment }, req.body.action === 'CONFIRM' ? 'Pembayaran dikonfirmasi' : 'Pembayaran ditolak');
});
