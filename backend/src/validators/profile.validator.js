const { body } = require('express-validator');
const { ID_BOUNDS } = require('../utils/geo');

exports.updateProfileRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Nama harus 2-100 karakter'),
  body('phone').optional({ values: 'falsy' }).trim().matches(/^[0-9+\-\s]{8,20}$/).withMessage('Nomor telepon tidak valid (8-20 digit)'),
];

exports.passwordRules = [
  body('currentPassword').notEmpty().withMessage('Password saat ini wajib diisi'),
  body('newPassword')
    .isLength({ min: 8, max: 72 })
    .withMessage('Password baru harus 8-72 karakter')
    .matches(/[A-Za-z]/)
    .withMessage('Password baru harus mengandung huruf')
    .matches(/[0-9]/)
    .withMessage('Password baru harus mengandung angka'),
];

exports.farmerProfileRules = [
  body('farmName').trim().isLength({ min: 3, max: 150 }).withMessage('Nama toko harus 3-150 karakter'),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }).withMessage('Deskripsi maksimal 2000 karakter'),
  body('address').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Alamat maksimal 500 karakter'),
  body('city').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Kota maksimal 100 karakter'),
  body('province').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Provinsi maksimal 100 karakter'),
  body('latitude').optional({ values: 'falsy' }).isFloat({ min: ID_BOUNDS.latMin, max: ID_BOUNDS.latMax }).withMessage('Latitude lokasi toko tidak valid (harus di wilayah Indonesia)'),
  body('longitude').optional({ values: 'falsy' }).isFloat({ min: ID_BOUNDS.lngMin, max: ID_BOUNDS.lngMax }).withMessage('Longitude lokasi toko tidak valid (harus di wilayah Indonesia)'),
  body('removePhoto').optional().isIn(['true', 'false']).withMessage('removePhoto tidak valid'),
];
