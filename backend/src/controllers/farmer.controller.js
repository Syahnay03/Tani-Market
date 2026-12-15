const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { removeFiles } = require('../utils/files');
const service = require('../services/product.service');

const pid = (req) => parseInt(req.params.id, 10);

exports.dashboard = asyncHandler(async (req, res) => {
  success(res, await service.farmerDashboard(req.farmer), 'Dashboard petani');
});

exports.listProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listFarmer(req.farmer.id, req.query);
  success(res, { products: items }, 'Daftar produk Anda', 200, meta);
});

exports.getProduct = asyncHandler(async (req, res) => {
  const product = await service.getFarmerProduct(req.farmer.id, pid(req));
  success(res, { product }, 'Detail produk');
});

exports.createProduct = asyncHandler(async (req, res) => {
  try {
    const product = await service.createProduct(req.farmer, req.user.id, req.body, req.files || []);
    success(res, { product }, 'Produk dibuat dan menunggu review admin', 201);
  } catch (err) {
    removeFiles(req.files);
    throw err;
  }
});

exports.updateProduct = asyncHandler(async (req, res) => {
  try {
    const product = await service.updateProduct(req.farmer, pid(req), req.body, req.files || []);
    success(res, { product }, 'Produk diperbarui');
  } catch (err) {
    removeFiles(req.files);
    throw err;
  }
});

exports.setStatus = asyncHandler(async (req, res) => {
  const product = await service.setStatus(req.farmer.id, pid(req), req.body.status);
  success(res, { product }, product.status === 'ACTIVE' ? 'Produk diaktifkan' : 'Produk dinonaktifkan');
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  await service.deleteProduct(req.farmer.id, pid(req));
  success(res, null, 'Produk dihapus');
});

exports.adjustStock = asyncHandler(async (req, res) => {
  const result = await service.adjustStock(req.farmer.id, pid(req), req.user.id, req.body);
  success(res, result, 'Stok diperbarui');
});

exports.stockLogs = asyncHandler(async (req, res) => {
  const { items, meta } = await service.listStockLogs(req.farmer.id, req.query);
  success(res, { logs: items }, 'Riwayat stok', 200, meta);
});
