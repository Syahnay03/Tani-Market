const { query } = require('express-validator');

exports.notificationListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit harus 1-50'),
  query('unread').optional({ values: 'falsy' }).isBoolean().withMessage('unread harus true atau false'),
];
