const { body, param, query } = require('express-validator');

const PAYMENT_METHODS = ['SIMULATION', 'BANK_TRANSFER', 'EWALLET', 'QRIS', 'GATEWAY'];

exports.orderIdParam = [param('orderId').isInt({ min: 1 }).withMessage('ID pesanan tidak valid')];

exports.createPaymentRules = [
  body('orderId').isInt({ min: 1 }).withMessage('Pesanan tidak valid').toInt(),
  body('method').isIn(PAYMENT_METHODS).withMessage('Metode pembayaran tidak valid'),
  body('channel').optional({ values: 'falsy' }).matches(/^[A-Z0-9_]{2,30}$/).withMessage('Kanal pembayaran tidak valid'),
];

exports.adminPaymentListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['PENDING', 'WAITING_CONFIRMATION', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED'])
    .withMessage('status tidak valid'),
  query('method').optional({ values: 'falsy' }).isIn(PAYMENT_METHODS).withMessage('method tidak valid'),
];

exports.reviewPaymentRules = [
  body('action').isIn(['CONFIRM', 'REJECT']).withMessage('action harus CONFIRM atau REJECT'),
  body('reason')
    .if(body('action').equals('REJECT'))
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Alasan penolakan wajib diisi (3-255 karakter)'),
];
