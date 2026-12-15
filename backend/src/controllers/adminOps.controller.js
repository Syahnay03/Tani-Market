const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const orders = require('../services/adminOrder.service');
const commissions = require('../services/commission.service');
const settings = require('../services/setting.service');
const { removeFiles } = require('../utils/files');

exports.listOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await orders.list(req.query);
  success(res, { orders: items }, 'Daftar pesanan', 200, meta);
});

exports.orderDetail = asyncHandler(async (req, res) => {
  success(res, { order: await orders.detail(parseInt(req.params.id, 10)) }, 'Detail pesanan');
});

exports.commissionSummary = asyncHandler(async (req, res) => {
  success(res, { summary: await commissions.summary() }, 'Ringkasan komisi');
});

exports.listCommissions = asyncHandler(async (req, res) => {
  const { items, meta } = await commissions.list(req.query);
  success(res, { commissions: items }, 'Daftar komisi', 200, meta);
});

exports.getSettings = asyncHandler(async (req, res) => {
  success(res, await settings.get(), 'Pengaturan website');
});

exports.updateSettings = asyncHandler(async (req, res) => {
  success(res, await settings.update(req.body), 'Pengaturan disimpan');
});

exports.uploadQris = asyncHandler(async (req, res) => {
  try {
    const url = await settings.setQrisImage(req.file);
    success(res, { qrisImageUrl: url }, 'Gambar QRIS disimpan');
  } catch (err) {
    removeFiles([req.file]);
    throw err;
  }
});

exports.removeQris = asyncHandler(async (req, res) => {
  await settings.removeQrisImage();
  success(res, { qrisImageUrl: null }, 'Gambar QRIS dihapus');
});
