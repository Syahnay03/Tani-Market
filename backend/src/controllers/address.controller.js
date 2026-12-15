const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/address.service');

const aid = (req) => parseInt(req.params.id, 10);

exports.list = asyncHandler(async (req, res) => {
  success(res, { addresses: await service.list(req.user.id) }, 'Daftar alamat');
});

exports.create = asyncHandler(async (req, res) => {
  success(res, { address: await service.create(req.user.id, req.body) }, 'Alamat ditambahkan', 201);
});

exports.update = asyncHandler(async (req, res) => {
  success(res, { address: await service.update(req.user.id, aid(req), req.body) }, 'Alamat diperbarui');
});

exports.setDefault = asyncHandler(async (req, res) => {
  success(res, { addresses: await service.setDefault(req.user.id, aid(req)) }, 'Alamat utama diubah');
});

exports.remove = asyncHandler(async (req, res) => {
  success(res, { addresses: await service.remove(req.user.id, aid(req)) }, 'Alamat dihapus');
});
