const { body } = require('express-validator');

exports.registerRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nama harus 2-100 karakter'),
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Format email tidak valid')
    .isLength({ max: 150 })
    .withMessage('Email maksimal 150 karakter'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s]{8,20}$/)
    .withMessage('Nomor telepon tidak valid (8-20 digit)'),
  body('password')
    .isLength({ min: 8, max: 72 })
    .withMessage('Password harus 8-72 karakter')
    .matches(/[A-Za-z]/)
    .withMessage('Password harus mengandung huruf')
    .matches(/[0-9]/)
    .withMessage('Password harus mengandung angka'),
  body('role').optional().isIn(['BUYER', 'FARMER']).withMessage('Role harus BUYER atau FARMER'),
  body('farmName')
    .if(body('role').equals('FARMER'))
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Nama usaha tani wajib diisi (3-150 karakter)'),
];

exports.loginRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('Format email tidak valid'),
  body('password').notEmpty().withMessage('Password wajib diisi'),
];
