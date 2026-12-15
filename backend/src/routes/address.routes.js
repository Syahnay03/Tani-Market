const router = require('express').Router();
const controller = require('../controllers/address.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { addressRules } = require('../validators/address.validator');

router.use(authenticate, authorize('BUYER'));

router.get('/', controller.list);
router.post('/', addressRules, validate, controller.create);
router.put('/:id', idParam, addressRules, validate, controller.update);
router.patch('/:id/default', idParam, validate, controller.setDefault);
router.delete('/:id', idParam, validate, controller.remove);

module.exports = router;
