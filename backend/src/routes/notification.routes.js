const router = require('express').Router();
const controller = require('../controllers/notification.controller');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { notificationListRules } = require('../validators/notification.validator');

router.use(authenticate);

router.get('/', notificationListRules, validate, controller.list);
router.get('/unread-count', controller.unreadCount);
router.post('/read-all', controller.readAll);
router.patch('/:id/read', idParam, validate, controller.markRead);

module.exports = router;
