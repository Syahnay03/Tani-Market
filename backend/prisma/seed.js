require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();
const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10;

async function createUser({ name, email, password, role, phone }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash, role, phone },
  });
}

async function main() {
  const categories = [
    ['Sayuran', 'sayuran', 'Sayuran segar langsung dari kebun'],
    ['Buah-buahan', 'buah-buahan', 'Buah segar musiman'],
    ['Beras & Serealia', 'beras-serealia', 'Beras, jagung, dan serealia lain'],
    ['Rempah & Bumbu', 'rempah-bumbu', 'Cabai, jahe, kunyit, dan bumbu dapur'],
    ['Umbi-umbian', 'umbi-umbian', 'Singkong, ubi, kentang'],
    ['Hasil Ternak & Telur', 'ternak-telur', 'Telur dan hasil ternak'],
  ];
  for (const [name, slug, description] of categories) {
    await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { name, slug, description },
    });
  }

  const settings = [
    ['site_name', 'TaniConnect'],
    ['site_tagline', 'Connecting Farmers to Consumers'],
    ['commission_rate', '5'],
  ];
  for (const [key, value] of settings) {
    await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  const isProd = process.env.NODE_ENV === 'production';
  // Akun demo: bawaan aktif di lokal, nonaktif di produksi (kecuali SEED_DEMO=true)
  const seedDemo = process.env.SEED_DEMO ? process.env.SEED_DEMO === 'true' : !isProd;
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@taniconnect.test';
  // Di produksi password admin WAJIB dari environment, tidak ada password bawaan
  const adminPassword = process.env.ADMIN_PASSWORD || (isProd ? null : 'Admin123!');

  if (adminPassword) {
    await createUser({
      name: 'Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'ADMIN',
      phone: '081200000001',
    });
  } else {
    console.warn('[SEED] ADMIN_PASSWORD belum diisi: akun admin TIDAK dibuat.');
  }

  if (seedDemo) {
    const farmer = await createUser({
      name: 'Pak Budi Santoso',
      email: 'petani@taniconnect.test',
      password: 'Petani123!',
      role: 'FARMER',
      phone: '081200000002',
    });
    await prisma.farmerProfile.upsert({
      where: { userId: farmer.id },
      update: {},
      create: {
        userId: farmer.id,
        farmName: 'Kebun Sayur Berastagi',
        description: 'Petani sayuran dataran tinggi, hasil panen segar setiap hari.',
        city: 'Karo',
        province: 'Sumatera Utara',
        verificationStatus: 'APPROVED',
        verifiedAt: new Date(),
      },
    });

    await createUser({
      name: 'Siti Rahmawati',
      email: 'pembeli@taniconnect.test',
      password: 'Pembeli123!',
      role: 'BUYER',
      phone: '081200000003',
    });
  }

  console.log('Seed selesai.');
  if (!isProd) {
    console.log(`Admin   : ${adminEmail} / ${adminPassword}`);
    if (seedDemo) {
      console.log('Petani  : petani@taniconnect.test  / Petani123!');
      console.log('Pembeli : pembeli@taniconnect.test / Pembeli123!');
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
