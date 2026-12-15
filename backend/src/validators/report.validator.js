const { query } = require('express-validator');

const dateOpts = { format: 'YYYY-MM-DD', strictMode: true, delimiters: ['-'] };

exports.rangeRules = [
  query('from').optional({ values: 'falsy' }).isDate(dateOpts).withMessage('Tanggal awal harus berformat YYYY-MM-DD'),
  query('to').optional({ values: 'falsy' }).isDate(dateOpts).withMessage('Tanggal akhir harus berformat YYYY-MM-DD'),
];

exports.reportListRules = [
  ...exports.rangeRules,
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
];

exports.daysRules = [query('days').optional().isIn(['7', '30', '90']).withMessage('days harus 7, 30, atau 90')];

exports.adminOrderListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED'])
    .withMessage('status tidak valid'),
  query('search').optional().isLength({ max: 60 }).withMessage('Kata kunci terlalu panjang'),
];

exports.commissionListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
  query('status').optional({ values: 'falsy' }).isIn(['PENDING', 'EARNED', 'CANCELLED']).withMessage('status tidak valid'),
];
