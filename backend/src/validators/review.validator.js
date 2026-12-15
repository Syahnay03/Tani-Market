const { body, query } = require('express-validator');

const ratingRule = body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating harus 1-5').toInt();
const commentRule = body('comment').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Ulasan maksimal 1000 karakter');

exports.createReviewRules = [
  body('orderItemId').isInt({ min: 1 }).withMessage('Item pesanan tidak valid').toInt(),
  ratingRule,
  commentRule,
];

exports.updateReviewRules = [ratingRule, commentRule];

exports.productReviewRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit harus 1-50'),
];

exports.myReviewRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit harus 1-50'),
  query('tab').optional({ values: 'falsy' }).isIn(['pending', 'done']).withMessage('tab harus pending atau done'),
];
