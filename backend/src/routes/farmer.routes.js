const router = require('express').Router();
const controller = require('../controllers/farmer.controller');
const orderController = require('../controllers/sellerOrder.controller');
const analyticsController = require('../controllers/analytics.controller');
const reportController = require('../controllers/report.controller');
const profileController = require('../controllers/profile.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { loadFarmerProfile, requireVerified } = require('../middlewares/farmer');
const { uploadImages, verifyImageFiles } = require('../utils/upload');
const { uploadShopPhoto, verifyShopPhoto } = require('../utils/uploadShop');
const { success } = require('../utils/apiResponse');
const { idParam } = require('../validators/common.validator');
const {
  createProductRules,
  updateProductRules,
  productStatusRules,
  stockRules,
  farmerListRules,
  stockLogRules,
} = require('../validators/product.validator');
const { farmerOrderListRules, shipRules, shipmentUpdateRules } = require('../validators/sellerOrder.validator');
const { daysRules, rangeRules, reportListRules } = require('../validators/report.validator');
const { farmerProfileRules } = require('../validators/profile.validator');

// Seluruh route di file ini khusus petani; req.farmer berisi profil petani
router.use(authenticate, authorize('FARMER'), loadFarmerProfile);

router.get('/ping', (req, res) => success(res, { role: req.user.role }, 'Akses FARMER diizinkan'));
router.get('/dashboard', controller.dashboard);
router.get('/analytics', daysRules, validate, analyticsController.farmer);

// ---- profil toko ----
router.get('/profile', profileController.getFarmer);
router.put('/profile', uploadShopPhoto, verifyShopPhoto, farmerProfileRules, validate, profileController.updateFarmer);

// ---- produk ----
router.get('/products', farmerListRules, validate, controller.listProducts);
router.get('/products/:id', idParam, validate, controller.getProduct);
router.post(
  '/products',
  requireVerified,
  uploadImages,
  verifyImageFiles,
  createProductRules,
  validate,
  controller.createProduct
);
router.put(
  '/products/:id',
  idParam,
  validate,
  uploadImages,
  verifyImageFiles,
  updateProductRules,
  validate,
  controller.updateProduct
);
router.patch('/products/:id/status', idParam, productStatusRules, validate, controller.setStatus);
router.delete('/products/:id', idParam, validate, controller.deleteProduct);

// ---- inventaris ----
router.post('/products/:id/stock', idParam, stockRules, validate, controller.adjustStock);
router.get('/inventory/logs', stockLogRules, validate, controller.stockLogs);

// ---- pesanan dan pengiriman ----
router.get('/orders/summary', orderController.summary);
router.get('/orders', farmerOrderListRules, validate, orderController.list);
router.get('/orders/:id', idParam, validate, orderController.detail);
router.post('/orders/:id/process', idParam, validate, orderController.process);
router.post('/orders/:id/ship', idParam, shipRules, validate, orderController.ship);
router.post('/orders/:id/shipment', idParam, shipmentUpdateRules, validate, orderController.shipmentUpdate);

// ---- laporan penjualan ----
router.get('/reports/sales/export', rangeRules, validate, reportController.farmerSalesCsv);
router.get('/reports/sales', reportListRules, validate, reportController.farmerSales);

module.exports = router;
