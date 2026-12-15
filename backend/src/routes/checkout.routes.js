const router = require('express').Router();
const controller = require('../controllers/checkout.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { checkoutRules, previewRules } = require('../validators/order.validator');

router.use(authenticate, authorize('BUYER'));

router.get('/preview', previewRules, validate, controller.preview);
router.post('/', checkoutRules, validate, controller.checkout);

module.exports = router;
