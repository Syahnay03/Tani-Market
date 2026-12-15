require('dotenv').config();
const path = require('path');

// Secara bawaan file disimpan di folder backend (sama seperti sebelumnya).
// Di hosting, isi DATA_DIR dengan lokasi volume permanen (mis. /data)
// agar foto produk, QRIS, dan bukti bayar tidak hilang saat redeploy.
const BACKEND_ROOT = path.join(__dirname, '..', '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : BACKEND_ROOT;

module.exports = {
  UPLOAD_ROOT: path.join(DATA_DIR, 'uploads'),
  STORAGE_ROOT: path.join(DATA_DIR, 'storage'),
};
