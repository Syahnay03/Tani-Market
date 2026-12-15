const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const prisma = require('./config/database');
const routes = require('./routes');
const { UPLOAD_ROOT } = require('./config/paths');

const app = express();

// Di belakang proxy hosting (Railway/Render): agar IP asli & HTTPS terbaca benar,
// dan rate limit tidak menganggap semua pengunjung satu IP.
app.set('trust proxy', 1);

app.use(
  helmet({
    // agar gambar di /uploads bisa ditampilkan oleh halaman frontend
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // tile OpenStreetMap menolak permintaan tanpa Referer (helmet bawaan: no-referrer)
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        // tile peta OpenStreetMap
        imgSrc: ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org', 'https://*.tile.openstreetmap.org'],
        // pencarian alamat Nominatim
        connectSrc: ["'self'", 'https://nominatim.openstreetmap.org'],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        // dimatikan agar localhost (http) tidak dipaksa menjadi https
        upgradeInsecureRequests: null,
      },
    },
  })
);
app.use(cors());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Terlalu banyak permintaan, coba lagi nanti.' },
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv === 'development') app.use(morgan('dev'));

// File statis: unggahan dan frontend
app.use('/uploads', express.static(UPLOAD_ROOT));
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));
app.get('/', (req, res) => res.redirect('/pages/index.html'));

// Health check: memastikan API hidup DAN database MySQL XAMPP terhubung
app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      app: 'TaniConnect API',
      database: 'connected',
      time: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      app: 'TaniConnect API',
      database: 'disconnected',
      message: 'Tidak dapat terhubung ke database MySQL.',
    });
  }
});

// Route modul
app.use('/api', routes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Format JSON tidak valid' });
  }
  if (err.isOperational) {
    return res.status(err.status).json({ success: false, message: err.message, errors: err.errors });
  }
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: env.nodeEnv === 'development' ? err.message : 'Terjadi kesalahan pada server',
  });
});

module.exports = app;
