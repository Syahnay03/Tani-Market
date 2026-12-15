const { body, param, query } = require('express-validator');

const TABS = ['all', 'unpaid', 'toProcess', 'processing', 'shipped', 'completed', 'cancelled'];

exports.TABS = TABS;

exports.farmerOrderListRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
  query('tab').optional({ values: 'falsy' }).isIn(TABS).withMessage('tab tidak valid'),
  query('search').optional().isLength({ max: 60 }).withMessage('Kata kunci terlalu panjang'),
];

exports.shipRules = [
  body('courier').trim().isLength({ min: 2, max: 50 }).withMessage('Pilih atau isi nama kurir'),
  body('trackingNumber').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Nomor resi maksimal 80 karakter'),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 255 }).withMessage('Catatan maksimal 255 karakter'),
];

exports.shipmentUpdateRules = [
  body('status').isIn(['IN_TRANSIT', 'DELIVERED']).withMessage('status harus IN_TRANSIT atau DELIVERED'),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 255 }).withMessage('Catatan maksimal 255 karakter'),
];

exports.sellerOrderParam = [param('sid').isInt({ min: 1 }).withMessage('ID pesanan toko tidak valid')];
