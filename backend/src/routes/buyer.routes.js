const router = require('express').Router();
const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const { success } = require('../utils/apiResponse');

router.use(authenticate, authorize('BUYER'));

router.get('/ping', (req, res) => success(res, { role: req.user.role }, 'Akses BUYER diizinkan'));
router.get('/dashboard', orderController.dashboard);

module.exports = router;
