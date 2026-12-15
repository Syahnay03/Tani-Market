const router = require('express').Router();
const controller = require('../controllers/order.controller');
const sellerOrderController = require('../controllers/sellerOrder.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { orderListRules } = require('../validators/order.validator');
const { sellerOrderParam } = require('../validators/sellerOrder.validator');

router.use(authenticate, authorize('BUYER'));

router.get('/', orderListRules, validate, controller.list);
router.post('/seller-orders/:sid/receive', sellerOrderParam, validate, sellerOrderController.receive);
router.get('/:id', idParam, validate, controller.detail);
router.post('/:id/cancel', idParam, validate, controller.cancel);

module.exports = router;
