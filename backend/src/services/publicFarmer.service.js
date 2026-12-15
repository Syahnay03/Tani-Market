const prisma = require('../config/database');
const AppError = require('../utils/appError');

async function getPublic(id) {
  const f = await prisma.farmerProfile.findFirst({
    where: { id, verificationStatus: 'APPROVED', user: { isActive: true } },
    select: {
      id: true,
      farmName: true,
      description: true,
      city: true,
      province: true,
      photoUrl: true,
      verifiedAt: true,
      createdAt: true,
    },
  });
  if (!f) throw new AppError('Petani tidak ditemukan', 404);

  const productCount = await prisma.product.count({
    where: { farmerId: id, status: 'ACTIVE', category: { isActive: true } },
  });
  return { ...f, productCount };
}

module.exports = { getPublic };
