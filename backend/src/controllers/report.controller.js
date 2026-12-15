const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/report.service');

function sendCsv(res, { csv, filename }) {
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  });
  res.send(csv);
}

exports.farmerSales = asyncHandler(async (req, res) => {
  const { items, meta, range, summary } = await service.farmerSales(req.farmer.id, req.query);
  success(res, { range, summary, sales: items }, 'Laporan penjualan', 200, meta);
});

exports.farmerSalesCsv = asyncHandler(async (req, res) => {
  sendCsv(res, await service.farmerSalesCsv(req.farmer.id, req.query));
});

exports.adminSales = asyncHandler(async (req, res) => {
  success(res, await service.adminSales(req.query), 'Laporan penjualan platform');
});

exports.adminOrdersCsv = asyncHandler(async (req, res) => {
  sendCsv(res, await service.adminOrdersCsv(req.query));
});
