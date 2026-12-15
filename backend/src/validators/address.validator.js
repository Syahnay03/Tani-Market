const { body } = require('express-validator');
const { ID_BOUNDS } = require('../utils/geo');

exports.addressRules = [
  body('label').trim().isLength({ min: 2, max: 50 }).withMessage('Label alamat harus 2-50 karakter'),
  body('recipientName').trim().isLength({ min: 2, max: 100 }).withMessage('Nama penerima harus 2-100 karakter'),
  body('phone').trim().matches(/^[0-9+\-\s]{8,20}$/).withMessage('Nomor telepon tidak valid (8-20 digit)'),
  body('street').trim().isLength({ min: 5, max: 500 }).withMessage('Alamat lengkap harus 5-500 karakter'),
  body('city').trim().isLength({ min: 2, max: 100 }).withMessage('Kota/kabupaten harus 2-100 karakter'),
  body('province').trim().isLength({ min: 2, max: 100 }).withMessage('Provinsi harus 2-100 karakter'),
  body('postalCode').trim().matches(/^[0-9]{5}$/).withMessage('Kode pos harus 5 digit angka'),
  body('latitude')
    .isFloat({ min: ID_BOUNDS.latMin, max: ID_BOUNDS.latMax })
    .withMessage('Titik lokasi belum dipilih di peta (atau di luar wilayah Indonesia)')
    .toFloat(),
  body('longitude')
    .isFloat({ min: ID_BOUNDS.lngMin, max: ID_BOUNDS.lngMax })
    .withMessage('Titik lokasi belum dipilih di peta (atau di luar wilayah Indonesia)')
    .toFloat(),
  body('isDefault').optional().isBoolean().withMessage('isDefault harus true atau false').toBoolean(),
];
