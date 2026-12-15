const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const env = require('../config/env');
const AppError = require('../utils/appError');
const { removeByUrl } = require('../utils/files');
const { num, mapsUrl } = require('../utils/geo');

const farmerSelect = {
  id: true,
  farmName: true,
  description: true,
  address: true,
  city: true,
  province: true,
  latitude: true,
  longitude: true,
  photoUrl: true,
  verificationStatus: true,
};

const farmerDto = (f) => ({
  ...f,
  latitude: num(f.latitude),
  longitude: num(f.longitude),
  hasPin: num(f.latitude) !== null && num(f.longitude) !== null,
  mapsUrl: mapsUrl(f.latitude, f.longitude),
});

async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
  });
  if (!user) throw new AppError('Akun tidak ditemukan', 404);
  return user;
}

async function updateProfile(userId, { name, phone }) {
  return prisma.user.update({
    where: { id: userId },
    data: { name, phone: phone || null },
    select: { id: true, name: true, email: true, phone: true, role: true },
  });
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('Akun tidak ditemukan', 404);

  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new AppError('Password saat ini salah', 422);
  if (currentPassword === newPassword) throw new AppError('Password baru harus berbeda dari password saat ini', 422);

  const passwordHash = await bcrypt.hash(newPassword, env.saltRounds);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

async function getFarmerProfile(farmerId) {
  const f = await prisma.farmerProfile.findUnique({ where: { id: farmerId }, select: farmerSelect });
  if (!f) throw new AppError('Profil petani tidak ditemukan', 404);
  return farmerDto(f);
}

async function updateFarmerProfile(farmerId, body, file) {
  const existing = await prisma.farmerProfile.findUnique({ where: { id: farmerId } });
  if (!existing) throw new AppError('Profil petani tidak ditemukan', 404);

  const data = {
    farmName: body.farmName,
    description: body.description || null,
    address: body.address || null,
    city: body.city || null,
    province: body.province || null,
    // titik lokasi toko; dikosongkan bila tidak dikirim
    latitude: num(body.latitude),
    longitude: num(body.longitude),
  };
  if ((data.latitude === null) !== (data.longitude === null)) {
    throw new AppError('Latitude dan longitude lokasi toko harus diisi bersamaan', 422);
  }
  let oldPhoto = null;
  if (file) {
    data.photoUrl = `/uploads/shops/${file.filename}`;
    oldPhoto = existing.photoUrl;
  } else if (body.removePhoto === 'true') {
    data.photoUrl = null;
    oldPhoto = existing.photoUrl;
  }

  const updated = await prisma.farmerProfile.update({ where: { id: farmerId }, data, select: farmerSelect });
  if (oldPhoto) removeByUrl(oldPhoto);
  return farmerDto(updated);
}

module.exports = { getProfile, updateProfile, changePassword, getFarmerProfile, updateFarmerProfile };
