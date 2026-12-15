const router = require('express').Router();
const controller = require('../controllers/admin.controller');
const categoryController = require('../controllers/category.controller');
const productController = require('../controllers/adminProduct.controller');
const paymentController = require('../controllers/payment.controller');
const analyticsController = require('../controllers/analytics.controller');
const reportController = require('../controllers/report.controller');
const opsController = require('../controllers/adminOps.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { success } = require('../utils/apiResponse');
const { idParam } = require('../validators/common.validator');
const {
  listUsersRules,
  userStatusRules,
  listFarmersRules,
  verifyFarmerRules,
} = require('../validators/admin.validator');
const { adminProductListRules, moderateRules } = require('../validators/product.validator');
const { adminPaymentListRules, reviewPaymentRules } = require('../validators/payment.validator');
const { daysRules, rangeRules, adminOrderListRules, commissionListRules } = require('../validators/report.validator');
const { settingsRules } = require('../validators/setting.validator');
const { uploadQrisImage, verifyQrisImage } = require('../utils/uploadQris');

// Seluruh route di file ini khusus ADMIN
router.use(authenticate, authorize('ADMIN'));

router.get('/ping', (req, res) => success(res, { role: req.user.role }, 'Akses ADMIN diizinkan'));
router.get('/dashboard', daysRules, validate, analyticsController.admin);

router.get('/categories', categoryController.listAdmin);

router.get('/users', listUsersRules, validate, controller.listUsers);
router.patch('/users/:id/status', idParam, userStatusRules, validate, controller.setUserStatus);

router.get('/farmers', listFarmersRules, validate, controller.listFarmers);
router.patch('/farmers/:id/verify', idParam, verifyFarmerRules, validate, controller.verifyFarmer);

router.get('/products', adminProductListRules, validate, productController.list);
router.patch('/products/:id/moderate', idParam, moderateRules, validate, productController.moderate);

router.get('/payments', adminPaymentListRules, validate, paymentController.adminList);
router.patch('/payments/:id/review', idParam, reviewPaymentRules, validate, paymentController.adminReview);

router.get('/orders', adminOrderListRules, validate, opsController.listOrders);
router.get('/orders/:id', idParam, validate, opsController.orderDetail);

router.get('/commissions/summary', opsController.commissionSummary);
router.get('/commissions', commissionListRules, validate, opsController.listCommissions);

router.get('/reports/sales', rangeRules, validate, reportController.adminSales);
router.get('/reports/orders/export', rangeRules, validate, reportController.adminOrdersCsv);

router.get('/settings', opsController.getSettings);
router.put('/settings', settingsRules, validate, opsController.updateSettings);
router.post('/settings/qris', uploadQrisImage, verifyQrisImage, opsController.uploadQris);
router.delete('/settings/qris', opsController.removeQris);

module.exports = router;
