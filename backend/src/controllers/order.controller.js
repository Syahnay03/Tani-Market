const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/order.service');

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await service.list(req.user.id, req.query);
  success(res, { orders: items }, 'Daftar pesanan', 200, meta);
});

exports.detail = asyncHandler(async (req, res) => {
  success(res, { order: await service.detail(req.user.id, parseInt(req.params.id, 10)) }, 'Detail pesanan');
});

exports.cancel = asyncHandler(async (req, res) => {
  success(res, { order: await service.cancel(req.user.id, parseInt(req.params.id, 10)) }, 'Pesanan dibatalkan');
});

exports.dashboard = asyncHandler(async (req, res) => {
  success(res, await service.buyerDashboard(req.user.id), 'Dashboard pembeli');
});
