const { body, query } = require('express-validator');

const ORDER_STATUSES = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED'];

exports.ORDER_STATUSES = ORDER_STATUSES;

exports.checkoutRules = [
  body('addressId').isInt({ min: 1 }).withMessage('Pilih alamat pengiriman').toInt(),
  body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 255 }).withMessage('Catatan maksimal 255 karakter'),
];

exports.previewRules = [
  query('addressId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('addressId tidak valid').toInt(),
];

exports.orderListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
  query('status')
    .optional({ values: 'falsy' })
    .custom((v) => String(v).split(',').every((s) => ORDER_STATUSES.includes(s)))
    .withMessage('status tidak valid'),
];
