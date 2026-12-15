const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/publicFarmer.service');

exports.detail = asyncHandler(async (req, res) => {
  success(res, { farmer: await service.getPublic(parseInt(req.params.id, 10)) }, 'Profil petani');
});
