const fs = require('fs');
const path = require('path');

const { UPLOAD_ROOT } = require('../config/paths'); // sama dengan folder yang dipakai multer & express.static (mendukung DATA_DIR)

// Hapus file hasil upload multer (array objek file) tanpa melempar error
exports.removeFiles = (files) => {
  if (!files) return;
  const list = Array.isArray(files) ? files : Object.values(files).flat();
  list.forEach((f) => {
    if (f && f.path) fs.unlink(f.path, () => {});
  });
};

// Hapus file berdasarkan URL tersimpan, mis. /uploads/products/abc.jpg
exports.removeByUrl = (url) => {
  if (!url || !url.startsWith('/uploads/')) return;
  const rel = url.replace('/uploads/', '').split('/').map((p) => path.basename(p));
  fs.unlink(path.join(UPLOAD_ROOT, ...rel), () => {});
};

// Apakah file untuk URL tersimpan (mis. /uploads/qris/abc.png) benar-benar ada di server?
// Berguna bila folder uploads tidak ikut dipindah saat proyek disalin/diekstrak ulang.
exports.uploadExists = (url) => {
  if (!url || !url.startsWith('/uploads/')) return false;
  const rel = url.replace('/uploads/', '').split('/').map((p) => path.basename(p));
  return fs.existsSync(path.join(UPLOAD_ROOT, ...rel));
};
