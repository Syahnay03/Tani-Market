const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('./appError');
const { removeFiles } = require('./files');
const { sniff } = require('./upload');

// Gambar QRIS toko bersifat publik (pembeli perlu memindainya), jadi disimpan di /uploads/qris
const { UPLOAD_ROOT } = require('../config/paths');
const QRIS_DIR = path.join(UPLOAD_ROOT, 'qris');
fs.mkdirSync(QRIS_DIR, { recursive: true });

const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, QRIS_DIR),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + MIME_EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (MIME_EXT[file.mimetype]) return cb(null, true);
    return cb(new AppError('Gambar QRIS harus berupa JPG, PNG, atau WebP', 400));
  },
});

exports.uploadQrisImage = (req, res, next) => {
  upload.single('qris')(req, res, (err) => {
    if (!err) return next();
    if (req.file) removeFiles([req.file]);
    if (err instanceof multer.MulterError) {
      return next(new AppError(err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran gambar QRIS maksimal 2 MB' : 'Upload gambar QRIS gagal', 400));
    }
    return next(err);
  });
};

exports.verifyQrisImage = (req, res, next) => {
  if (!req.file) return next(new AppError('Pilih gambar QRIS terlebih dahulu', 422));
  if (sniff(req.file.path) !== req.file.mimetype) {
    removeFiles([req.file]);
    return next(new AppError('File bukan gambar yang valid', 400));
  }
  next();
};
