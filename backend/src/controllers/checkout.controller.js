const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/checkout.service');

exports.preview = asyncHandler(async (req, res) => {
  success(res, await service.preview(req.user.id, req.query.addressId), 'Pratinjau checkout');
});

exports.checkout = asyncHandler(async (req, res) => {
  const order = await service.checkout(req.user.id, req.body);
  success(res, { order }, 'Pesanan berhasil dibuat', 201);
});
