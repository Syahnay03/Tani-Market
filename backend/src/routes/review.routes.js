const router = require('express').Router();
const controller = require('../controllers/review.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { createReviewRules, updateReviewRules, myReviewRules } = require('../validators/review.validator');

router.use(authenticate, authorize('BUYER'));

router.get('/mine', myReviewRules, validate, controller.mine);
router.post('/', createReviewRules, validate, controller.create);
router.put('/:id', idParam, updateReviewRules, validate, controller.update);

module.exports = router;
