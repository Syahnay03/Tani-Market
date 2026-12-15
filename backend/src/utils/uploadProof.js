const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('./appError');
const { removeFiles } = require('./files');
const { sniff } = require('./upload');

// Bukti pembayaran disimpan di luar folder publik /uploads dan hanya
// dapat diambil lewat endpoint yang terautentikasi.
const { STORAGE_ROOT } = require('../config/paths');
const PROOF_DIR = path.join(STORAGE_ROOT, 'payments');
fs.mkdirSync(PROOF_DIR, { recursive: true });

const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, PROOF_DIR),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + MIME_EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (MIME_EXT[file.mimetype]) return cb(null, true);
    return cb(new AppError('Bukti pembayaran harus berupa gambar JPG, PNG, atau WebP', 400));
  },
});

exports.uploadProof = (req, res, next) => {
  upload.single('proof')(req, res, (err) => {
    if (!err) return next();
    if (req.file) removeFiles([req.file]);
    if (err instanceof multer.MulterError) {
      return next(new AppError(err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran bukti maksimal 2 MB' : 'Upload bukti gagal', 400));
    }
    return next(err);
  });
};

exports.verifyProofFile = (req, res, next) => {
  if (!req.file) return next(new AppError('Pilih file bukti pembayaran', 422));
  if (sniff(req.file.path) !== req.file.mimetype) {
    removeFiles([req.file]);
    return next(new AppError('File bukan gambar yang valid', 400));
  }
  next();
};

exports.PROOF_DIR = PROOF_DIR;
