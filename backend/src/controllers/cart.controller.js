const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/cart.service');

exports.get = asyncHandler(async (req, res) => {
  success(res, await service.getCart(req.user.id), 'Keranjang');
});

exports.count = asyncHandler(async (req, res) => {
  success(res, { count: await service.countItems(req.user.id) }, 'Jumlah item keranjang');
});

exports.addItem = asyncHandler(async (req, res) => {
  success(res, await service.addItem(req.user.id, req.body), 'Ditambahkan ke keranjang', 201);
});

exports.updateItem = asyncHandler(async (req, res) => {
  success(res, await service.updateItem(req.user.id, parseInt(req.params.id, 10), req.body.quantity), 'Jumlah diperbarui');
});

exports.removeItem = asyncHandler(async (req, res) => {
  success(res, await service.removeItem(req.user.id, parseInt(req.params.id, 10)), 'Item dihapus');
});

exports.clear = asyncHandler(async (req, res) => {
  success(res, await service.clear(req.user.id), 'Keranjang dikosongkan');
});
