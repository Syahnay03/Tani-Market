const router = require('express').Router();
const controller = require('../controllers/cart.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { addItemRules, updateItemRules } = require('../validators/cart.validator');

router.use(authenticate, authorize('BUYER'));

router.get('/', controller.get);
router.get('/count', controller.count);
router.post('/items', addItemRules, validate, controller.addItem);
router.put('/items/:id', idParam, updateItemRules, validate, controller.updateItem);
router.delete('/items/:id', idParam, validate, controller.removeItem);
router.delete('/', controller.clear);

module.exports = router;
