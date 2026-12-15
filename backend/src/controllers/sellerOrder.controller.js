const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/sellerOrder.service');

const pid = (req) => parseInt(req.params.id, 10);

// ---- petani ----
exports.summary = asyncHandler(async (req, res) => {
  success(res, { counts: await service.summary(req.farmer.id) }, 'Ringkasan pesanan');
});

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await service.list(req.farmer.id, req.query);
  success(res, { orders: items }, 'Daftar pesanan', 200, meta);
});

exports.detail = asyncHandler(async (req, res) => {
  success(res, { order: await service.detail(req.farmer.id, pid(req)) }, 'Detail pesanan');
});

exports.process = asyncHandler(async (req, res) => {
  success(res, { order: await service.process(req.farmer.id, pid(req)) }, 'Pesanan diproses');
});

exports.ship = asyncHandler(async (req, res) => {
  success(res, { order: await service.ship(req.farmer.id, pid(req), req.body) }, 'Pesanan dikirim');
});

exports.shipmentUpdate = asyncHandler(async (req, res) => {
  success(res, { order: await service.shipmentUpdate(req.farmer.id, pid(req), req.body) }, 'Status pengiriman diperbarui');
});

// ---- pembeli ----
exports.receive = asyncHandler(async (req, res) => {
  success(res, await service.receive(req.user.id, parseInt(req.params.sid, 10)), 'Pesanan diterima');
});
