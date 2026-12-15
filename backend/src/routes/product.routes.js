const router = require('express').Router();
const controller = require('../controllers/product.controller');
const reviewController = require('../controllers/review.controller');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');
const { publicListRules } = require('../validators/product.validator');
const { productReviewRules } = require('../validators/review.validator');

router.get('/', publicListRules, validate, controller.list);
router.get('/:id/reviews', idParam, productReviewRules, validate, reviewController.listForProduct);
router.get('/:id', idParam, validate, controller.detail);

module.exports = router;
