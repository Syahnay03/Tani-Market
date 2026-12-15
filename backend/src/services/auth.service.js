const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const env = require('../config/env');
const AppError = require('../utils/appError');
const { signToken } = require('../utils/jwt');

// Hash palsu agar waktu respons login tidak membocorkan apakah email terdaftar
const DUMMY_HASH = bcrypt.hashSync('dummy-password-taniconnect', 10);

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    farmerProfile: user.farmerProfile
      ? {
          id: user.farmerProfile.id,
          farmName: user.farmerProfile.farmName,
          verificationStatus: user.farmerProfile.verificationStatus,
        }
      : null,
  };
}

async function register({ name, email, phone, password, role, farmName }) {
  // Registrasi publik hanya boleh BUYER atau FARMER, tidak pernah ADMIN
  const safeRole = role === 'FARMER' ? 'FARMER' : 'BUYER';

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError('Email sudah terdaftar', 409);

  const passwordHash = await bcrypt.hash(password, env.saltRounds);

  const data = { name, email, phone: phone || null, passwordHash, role: safeRole };
  if (safeRole === 'FARMER') {
    data.farmerProfile = { create: { farmName } }; // status verifikasi default: PENDING
  } else {
    data.cart = { create: {} };
  }

  let user;
  try {
    user = await prisma.user.create({ data, include: { farmerProfile: true } });
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('Email sudah terdaftar', 409);
    throw err;
  }

  return { token: signToken(user), user: toPublicUser(user) };
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { farmerProfile: true },
  });

  const valid = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !valid) throw new AppError('Email atau password salah', 401);
  if (!user.isActive) throw new AppError('Akun Anda dinonaktifkan. Hubungi administrator.', 403);

  return { token: signToken(user), user: toPublicUser(user) };
}

async function getMe(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { farmerProfile: true },
  });
  if (!user || !user.isActive) throw new AppError('Akun tidak ditemukan', 401);
  return toPublicUser(user);
}

module.exports = { register, login, getMe };
