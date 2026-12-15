const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('./appError');
const { removeFiles } = require('./files');

const { UPLOAD_ROOT } = require('../config/paths');

const UPLOAD_DIR = path.join(UPLOAD_ROOT, 'products');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const MAX_FILES = 5;
const MAX_SIZE = 2 * 1024 * 1024; // 2 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Nama acak + ekstensi dari mimetype (nama asli dari klien tidak dipakai)
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + MIME_EXT[file.mimetype]),
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    if (MIME_EXT[file.mimetype]) return cb(null, true);
    return cb(new AppError('Format foto harus JPG, PNG, atau WebP', 400));
  },
});

// Middleware upload dengan pesan error yang ramah
exports.uploadImages = (req, res, next) => {
  upload.array('images', MAX_FILES)(req, res, (err) => {
    if (!err) return next();
    removeFiles(req.files);
    if (err instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE: 'Ukuran foto maksimal 2 MB per file',
        LIMIT_FILE_COUNT: `Maksimal ${MAX_FILES} foto`,
        LIMIT_UNEXPECTED_FILE: `Maksimal ${MAX_FILES} foto (atau nama field salah)`,
      };
      return next(new AppError(messages[err.code] || 'Upload foto gagal', 400));
    }
    return next(err);
  });
};

// Periksa isi file (magic bytes), bukan hanya mimetype dari klien
function sniff(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

exports.sniff = sniff;

exports.verifyImageFiles = (req, res, next) => {
  const files = req.files || [];
  const bad = files.some((f) => sniff(f.path) !== f.mimetype);
  if (bad) {
    removeFiles(files);
    return next(new AppError('Salah satu file bukan gambar yang valid', 400));
  }
  next();
};

exports.MAX_FILES = MAX_FILES;
