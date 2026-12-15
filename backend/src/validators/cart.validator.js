const { body } = require('express-validator');

exports.addItemRules = [
  body('productId').isInt({ min: 1 }).withMessage('Produk tidak valid').toInt(),
  body('quantity').optional().isInt({ min: 1, max: 9999 }).withMessage('Jumlah minimal 1').toInt(),
];

exports.updateItemRules = [
  body('quantity').isInt({ min: 1, max: 9999 }).withMessage('Jumlah minimal 1').toInt(),
];
