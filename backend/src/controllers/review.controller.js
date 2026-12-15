const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/review.service');

exports.create = asyncHandler(async (req, res) => {
  success(res, { review: await service.create(req.user.id, req.body) }, 'Ulasan terkirim', 201);
});

exports.update = asyncHandler(async (req, res) => {
  success(res, { review: await service.update(req.user.id, parseInt(req.params.id, 10), req.body) }, 'Ulasan diperbarui');
});

exports.mine = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listMine(req.user.id, req.query);
  success(res, { items }, 'Ulasan saya', 200, meta);
});

exports.listForProduct = asyncHandler(async (req, res) => {
  const { summary, items, meta } = await service.listForProduct(parseInt(req.params.id, 10), req.query);
  success(res, { summary, reviews: items }, 'Ulasan produk', 200, meta);
});
