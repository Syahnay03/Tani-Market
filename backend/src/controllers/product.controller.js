const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/product.service');

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listPublic(req.query);
  success(res, { products: items }, 'Daftar produk', 200, meta);
});

exports.detail = asyncHandler(async (req, res) => {
  const product = await service.getPublic(parseInt(req.params.id, 10));
  success(res, { product }, 'Detail produk');
});
