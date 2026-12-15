const router = require('express').Router();
const controller = require('../controllers/category.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { createCategoryRules, updateCategoryRules } = require('../validators/category.validator');

router.get('/', controller.listPublic); // publik

router.post('/', authenticate, authorize('ADMIN'), createCategoryRules, validate, controller.create);
router.put('/:id', authenticate, authorize('ADMIN'), idParam, updateCategoryRules, validate, controller.update);
router.delete('/:id', authenticate, authorize('ADMIN'), idParam, validate, controller.remove);

module.exports = router;
