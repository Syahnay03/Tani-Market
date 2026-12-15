const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/admin.service');

exports.listUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listUsers(req.query);
  success(res, { users: items }, 'Daftar pengguna', 200, meta);
});

exports.setUserStatus = asyncHandler(async (req, res) => {
  const user = await service.setUserStatus(req.user.id, parseInt(req.params.id, 10), req.body.isActive);
  success(res, { user }, user.isActive ? 'Akun diaktifkan' : 'Akun dinonaktifkan');
});

exports.listFarmers = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listFarmers(req.query);
  success(res, { farmers: items }, 'Daftar petani', 200, meta);
});

exports.verifyFarmer = asyncHandler(async (req, res) => {
  const farmer = await service.verifyFarmer(parseInt(req.params.id, 10), req.body);
  success(res, { farmer }, req.body.status === 'APPROVED' ? 'Petani disetujui' : 'Petani ditolak');
});
