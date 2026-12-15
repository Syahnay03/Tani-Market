const prisma = require('../config/database');

(async () => {
  try {
    const [row] = await prisma.$queryRaw`SELECT DATABASE() AS db, VERSION() AS version`;
    console.log('Koneksi berhasil.');
    console.log('Database :', row.db);
    console.log('Versi    :', row.version);

    const tables = await prisma.$queryRaw`SHOW TABLES`;
    console.log('Jumlah tabel:', tables.length);
  } catch (err) {
    console.error('Koneksi GAGAL:', err.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
