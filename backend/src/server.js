const env = require('./config/env');
const prisma = require('./config/database');
const app = require('./app');
const { expireOverdue } = require('./services/payment.service');

async function runExpiryJob() {
  try {
    const n = await expireOverdue();
    if (n > 0) console.log(`[JOB] ${n} pesanan kedaluwarsa dibatalkan dan stok dikembalikan`);
  } catch (err) {
    console.error('[JOB] Pembatalan otomatis gagal:', err.message);
  }
}

async function start() {
  try {
    await prisma.$connect();
    console.log('[DB] Terhubung ke MySQL');
  } catch (err) {
    console.error('[DB] Gagal terhubung ke MySQL:', err.message);
    console.error('     Pastikan MySQL berjalan dan DATABASE_URL benar.');
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`[SERVER] TaniConnect berjalan di port ${env.port}`);
    console.log(`[SERVER] Cek: /api/health`);
  });

  // Pembatalan otomatis pesanan yang melewati batas waktu pembayaran
  const first = setTimeout(runExpiryJob, 15 * 1000);
  const timer = setInterval(runExpiryJob, 5 * 60 * 1000);
  first.unref();
  timer.unref();

  const shutdown = async () => {
    console.log('\n[SERVER] Menutup server...');
    clearInterval(timer);
    clearTimeout(first);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
