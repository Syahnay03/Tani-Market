const { body, query } = require('express-validator');

const UNITS = ['KG', 'GRAM', 'ONS', 'LITER', 'ML', 'IKAT', 'BUAH', 'BUTIR', 'PACK'];

const productFields = [
  body('name').trim().isLength({ min: 3, max: 150 }).withMessage('Nama produk harus 3-150 karakter'),
  body('categoryId').isInt({ min: 1 }).withMessage('Pilih kategori produk').toInt(),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 5000 }).withMessage('Deskripsi maksimal 5000 karakter'),
  body('price')
    .isInt({ min: 1, max: 99999999 })
    .withMessage('Harga harus bilangan bulat rupiah (1 - 99.999.999)')
    .toInt(),
  body('unit').isIn(UNITS).withMessage('Satuan tidak valid'),
  body('minStock').optional({ values: 'falsy' }).isInt({ min: 0, max: 999999 }).withMessage('Stok minimum harus 0 - 999999'),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 150 }).withMessage('Lokasi maksimal 150 karakter'),
  body('harvestDate').optional({ values: 'falsy' }).isISO8601().withMessage('Format tanggal panen tidak valid'),
  body('primaryImageId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Foto utama tidak valid'),
  body('removeImageIds')
    .optional()
    .custom((v) => [].concat(v).every((x) => /^[0-9]+$/.test(String(x))))
    .withMessage('Daftar foto yang dihapus tidak valid'),
];

exports.createProductRules = [
  ...productFields,
  body('stock').isInt({ min: 0, max: 999999 }).withMessage('Stok awal harus 0 - 999999').toInt(),
];

exports.updateProductRules = productFields;

exports.productStatusRules = [
  body('status').isIn(['ACTIVE', 'INACTIVE']).withMessage('status harus ACTIVE atau INACTIVE'),
];

exports.stockRules = [
  body('mode').isIn(['add', 'reduce', 'set']).withMessage('mode harus add, reduce, atau set'),
  body('quantity').isInt({ min: 0, max: 999999 }).withMessage('Jumlah harus 0 - 999999').toInt(),
  body('note').optional({ values: 'falsy' }).trim().isLength({ max: 255 }).withMessage('Catatan maksimal 255 karakter'),
];

const paging = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus angka >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus 1-100'),
];

exports.publicListRules = [
  ...paging,
  query('categoryId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('categoryId tidak valid'),
  query('farmerId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('farmerId tidak valid'),
  query('minPrice').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('minPrice tidak valid'),
  query('maxPrice').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('maxPrice tidak valid'),
  query('sortBy').optional().isIn(['createdAt', 'price', 'name']).withMessage('sortBy tidak valid'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order harus asc atau desc'),
];

exports.farmerListRules = [
  ...paging,
  query('status').optional({ values: 'falsy' }).isIn(['ACTIVE', 'INACTIVE', 'PENDING_REVIEW', 'REJECTED']).withMessage('status tidak valid'),
  query('categoryId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('categoryId tidak valid'),
  query('lowStock').optional({ values: 'falsy' }).isBoolean().withMessage('lowStock harus true atau false'),
  query('sortBy').optional().isIn(['createdAt', 'price', 'name', 'stock']).withMessage('sortBy tidak valid'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order harus asc atau desc'),
];

exports.stockLogRules = [
  ...paging,
  query('productId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('productId tidak valid'),
  query('type')
    .optional({ values: 'falsy' })
    .isIn(['INITIAL', 'RESTOCK', 'ADJUSTMENT', 'SALE', 'CANCEL_RETURN'])
    .withMessage('type tidak valid'),
];

exports.adminProductListRules = [
  ...paging,
  query('status').optional({ values: 'falsy' }).isIn(['ACTIVE', 'INACTIVE', 'PENDING_REVIEW', 'REJECTED']).withMessage('status tidak valid'),
  query('categoryId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('categoryId tidak valid'),
];

exports.moderateRules = [
  body('status').isIn(['ACTIVE', 'REJECTED']).withMessage('status harus ACTIVE atau REJECTED'),
  body('reason')
    .if(body('status').equals('REJECTED'))
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Alasan penolakan wajib diisi (3-255 karakter)'),
];
