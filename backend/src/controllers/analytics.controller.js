const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/analytics.service');

const days = (req) => parseInt(req.query.days, 10) || 30;

exports.admin = asyncHandler(async (req, res) => {
  success(res, await service.adminDashboard(days(req)), 'Dashboard admin');
});

exports.farmer = asyncHandler(async (req, res) => {
  success(res, await service.farmerAnalytics(req.farmer.id, days(req)), 'Analitik petani');
});
