const prisma = require('../config/database');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');

// Memuat profil petani milik user yang login ke req.farmer
exports.loadFarmerProfile = asyncHandler(async (req, res, next) => {
  const profile = await prisma.farmerProfile.findUnique({
    where: { userId: req.user.id },
    select: { id: true, farmName: true, city: true, province: true, verificationStatus: true },
  });
  if (!profile) throw new AppError('Profil petani tidak ditemukan', 404);
  req.farmer = profile;
  next();
});

// Hanya petani yang sudah diverifikasi admin yang boleh menambah produk
exports.requireVerified = (req, res, next) => {
  if (req.farmer.verificationStatus !== 'APPROVED') {
    return next(new AppError('Akun petani Anda belum diverifikasi admin, sehingga belum dapat menambah produk.', 403));
  }
  next();
};
