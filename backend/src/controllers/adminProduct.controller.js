const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/product.service');

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listAdmin(req.query);
  success(res, { products: items }, 'Daftar produk (admin)', 200, meta);
});

exports.moderate = asyncHandler(async (req, res) => {
  const product = await service.moderate(parseInt(req.params.id, 10), req.body);
  success(res, { product }, req.body.status === 'ACTIVE' ? 'Produk disetujui' : 'Produk ditolak');
});
