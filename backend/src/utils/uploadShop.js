const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('./appError');
const { removeFiles } = require('./files');
const { sniff } = require('./upload');

const { UPLOAD_ROOT } = require('../config/paths');
const SHOP_DIR = path.join(UPLOAD_ROOT, 'shops');
fs.mkdirSync(SHOP_DIR, { recursive: true });

const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, SHOP_DIR),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + MIME_EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (MIME_EXT[file.mimetype]) return cb(null, true);
    return cb(new AppError('Foto toko harus berupa gambar JPG, PNG, atau WebP', 400));
  },
});

exports.uploadShopPhoto = (req, res, next) => {
  upload.single('photo')(req, res, (err) => {
    if (!err) return next();
    if (req.file) removeFiles([req.file]);
    if (err instanceof multer.MulterError) {
      return next(new AppError(err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB' : 'Upload foto gagal', 400));
    }
    return next(err);
  });
};

// Foto bersifat opsional. req.files diisi agar middleware validasi ikut membersihkan jika data tidak valid.
exports.verifyShopPhoto = (req, res, next) => {
  if (!req.file) return next();
  if (sniff(req.file.path) !== req.file.mimetype) {
    removeFiles([req.file]);
    return next(new AppError('File bukan gambar yang valid', 400));
  }
  req.files = [req.file];
  next();
};
