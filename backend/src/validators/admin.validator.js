const { body, query } = require('express-validator');

const pagingRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
];

exports.listUsersRules = [
  ...pagingRules,
  query('role').optional({ values: 'falsy' }).isIn(['ADMIN', 'FARMER', 'BUYER']).withMessage('role tidak valid'),
  query('status').optional({ values: 'falsy' }).isIn(['active', 'inactive']).withMessage('status harus active atau inactive'),
  query('sortBy').optional().isIn(['name', 'email', 'createdAt']).withMessage('sortBy tidak valid'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order harus asc atau desc'),
];

exports.userStatusRules = [
  body('isActive').isBoolean().withMessage('isActive harus true atau false').toBoolean(),
];

exports.listFarmersRules = [
  ...pagingRules,
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['PENDING', 'APPROVED', 'REJECTED'])
    .withMessage('status harus PENDING, APPROVED, atau REJECTED'),
];

exports.verifyFarmerRules = [
  body('status').isIn(['APPROVED', 'REJECTED']).withMessage('status harus APPROVED atau REJECTED'),
  body('reason')
    .if(body('status').equals('REJECTED'))
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Alasan penolakan wajib diisi (3-255 karakter)'),
];
