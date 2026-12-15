const { body } = require('express-validator');

exports.createCategoryRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nama kategori harus 2-100 karakter'),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 255 }).withMessage('Deskripsi maksimal 255 karakter'),
  body('isActive').optional().isBoolean().withMessage('isActive harus true atau false').toBoolean(),
];

exports.updateCategoryRules = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Nama kategori harus 2-100 karakter'),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 255 }).withMessage('Deskripsi maksimal 255 karakter'),
  body('isActive').optional().isBoolean().withMessage('isActive harus true atau false').toBoolean(),
];
