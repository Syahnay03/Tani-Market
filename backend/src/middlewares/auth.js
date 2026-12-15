const prisma = require('../config/database');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/jwt');

// Memverifikasi JWT dan memuat user dari database (status aktif selalu dicek ulang)
exports.authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Anda belum login', 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new AppError('Sesi berakhir, silakan login kembali', 401);
    throw new AppError('Token tidak valid', 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!user || !user.isActive) throw new AppError('Akun tidak ditemukan atau dinonaktifkan', 401);

  req.user = user;
  next();
});

// Role-Based Access Control: authorize('ADMIN') atau authorize('ADMIN', 'FARMER')
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AppError('Anda belum login', 401));
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Anda tidak memiliki akses ke fitur ini', 403));
  }
  next();
};
