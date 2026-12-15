const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { parsePagination, buildMeta } = require('../utils/pagination');

// ---------- PENGGUNA ----------
async function listUsers(q) {
  const { page, limit, skip } = parsePagination(q);
  const where = {};

  if (q.search) {
    where.OR = [{ name: { contains: q.search } }, { email: { contains: q.search } }];
  }
  if (q.role) where.role = q.role;
  if (q.status) where.isActive = q.status === 'active';

  const sortBy = ['name', 'email', 'createdAt'].includes(q.sortBy) ? q.sortBy : 'createdAt';
  const order = q.order === 'asc' ? 'asc' : 'desc';

  const [total, items] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip,
      take: limit,
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    }),
  ]);

  return { items, meta: buildMeta(page, limit, total) };
}

async function setUserStatus(adminId, userId, isActive) {
  if (adminId === userId) throw new AppError('Anda tidak dapat mengubah status akun Anda sendiri', 400);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('Pengguna tidak ditemukan', 404);

  return prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
}

// ---------- PETANI ----------
function toFarmerDto(f) {
  return {
    id: f.id,
    farmName: f.farmName,
    city: f.city,
    province: f.province,
    verificationStatus: f.verificationStatus,
    rejectionReason: f.rejectionReason,
    verifiedAt: f.verifiedAt,
    createdAt: f.createdAt,
    owner: f.user
      ? { id: f.user.id, name: f.user.name, email: f.user.email, phone: f.user.phone, isActive: f.user.isActive }
      : null,
  };
}

async function listFarmers(q) {
  const { page, limit, skip } = parsePagination(q);
  const where = {};

  if (q.status) where.verificationStatus = q.status;
  if (q.search) {
    where.OR = [
      { farmName: { contains: q.search } },
      { user: { is: { name: { contains: q.search } } } },
      { user: { is: { email: { contains: q.search } } } },
    ];
  }

  const [total, items] = await prisma.$transaction([
    prisma.farmerProfile.count({ where }),
    prisma.farmerProfile.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { user: { select: { id: true, name: true, email: true, phone: true, isActive: true } } },
    }),
  ]);

  return { items: items.map(toFarmerDto), meta: buildMeta(page, limit, total) };
}

async function verifyFarmer(profileId, { status, reason }) {
  const profile = await prisma.farmerProfile.findUnique({ where: { id: profileId } });
  if (!profile) throw new AppError('Profil petani tidak ditemukan', 404);

  const approved = status === 'APPROVED';

  const [updated] = await prisma.$transaction([
    prisma.farmerProfile.update({
      where: { id: profileId },
      data: {
        verificationStatus: status,
        verifiedAt: approved ? new Date() : null,
        rejectionReason: approved ? null : reason,
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true, isActive: true } } },
    }),
    prisma.notification.create({
      data: {
        userId: profile.userId,
        title: approved ? 'Akun petani disetujui' : 'Verifikasi akun petani ditolak',
        message: approved
          ? 'Selamat! Akun petani Anda telah diverifikasi. Anda sudah dapat menambahkan produk.'
          : `Verifikasi akun Anda ditolak. Alasan: ${reason}`,
      },
    }),
  ]);

  return toFarmerDto(updated);
}

module.exports = { listUsers, setUserStatus, listFarmers, verifyFarmer };
