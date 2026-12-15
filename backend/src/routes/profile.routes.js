const router = require('express').Router();
const controller = require('../controllers/profile.controller');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { updateProfileRules, passwordRules } = require('../validators/profile.validator');

// Untuk semua role yang sudah login
router.use(authenticate);

router.get('/', controller.get);
router.put('/', updateProfileRules, validate, controller.update);
router.put('/password', passwordRules, validate, controller.changePassword);

module.exports = router;
