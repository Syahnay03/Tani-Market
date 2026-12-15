const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/category.service');

exports.listPublic = asyncHandler(async (req, res) => {
  success(res, { categories: await service.listPublic() }, 'Daftar kategori');
});

exports.listAdmin = asyncHandler(async (req, res) => {
  success(res, { categories: await service.listAdmin() }, 'Daftar kategori (admin)');
});

exports.create = asyncHandler(async (req, res) => {
  const category = await service.create(req.body);
  success(res, { category }, 'Kategori berhasil dibuat', 201);
});

exports.update = asyncHandler(async (req, res) => {
  const category = await service.update(parseInt(req.params.id, 10), req.body);
  success(res, { category }, 'Kategori berhasil diperbarui');
});

exports.remove = asyncHandler(async (req, res) => {
  await service.remove(parseInt(req.params.id, 10));
  success(res, null, 'Kategori berhasil dihapus');
});
