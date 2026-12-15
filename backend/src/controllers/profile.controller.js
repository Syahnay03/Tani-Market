const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { removeFiles } = require('../utils/files');
const service = require('../services/profile.service');

exports.get = asyncHandler(async (req, res) => {
  success(res, { user: await service.getProfile(req.user.id) }, 'Profil');
});

exports.update = asyncHandler(async (req, res) => {
  success(res, { user: await service.updateProfile(req.user.id, req.body) }, 'Profil diperbarui');
});

exports.changePassword = asyncHandler(async (req, res) => {
  await service.changePassword(req.user.id, req.body);
  success(res, null, 'Password berhasil diubah');
});

exports.getFarmer = asyncHandler(async (req, res) => {
  success(res, { profile: await service.getFarmerProfile(req.farmer.id) }, 'Profil toko');
});

exports.updateFarmer = asyncHandler(async (req, res) => {
  try {
    const profile = await service.updateFarmerProfile(req.farmer.id, req.body, req.file);
    success(res, { profile }, 'Profil toko diperbarui');
  } catch (err) {
    removeFiles(req.files);
    throw err;
  }
});
