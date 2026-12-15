const prisma = require('../config/database');
const AppError = require('../utils/appError');
const slugify = require('../utils/slug');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { removeByUrl } = require('../utils/files');

const MAX_IMAGES = 5;
const IMG_PRIMARY_FIRST = [{ isPrimary: 'desc' }, { id: 'asc' }];

const toInt = (v, def) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? def : n;
};

function mapProduct(p) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: Number(p.price),
    stock: p.stock,
    minStock: p.minStock,
    unit: p.unit,
    location: p.location,
    harvestDate: p.harvestDate,
    status: p.status,
    rejectionReason: p.rejectionReason,
    avgRating: Number(p.avgRating),
    reviewCount: p.reviewCount,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    image: p.images && p.images[0] ? p.images[0].url : null,
    images: p.images ? p.images.map((i) => ({ id: i.id, url: i.url, isPrimary: i.isPrimary })) : undefined,
    category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : undefined,
    farmer: p.farmer
      ? {
          id: p.farmer.id,
          farmName: p.farmer.farmName,
          city: p.farmer.city,
          province: p.farmer.province,
          ownerName: p.farmer.user ? p.farmer.user.name : undefined,
        }
      : undefined,
  };
}

async function assertActiveCategory(categoryId) {
  const cat = await prisma.category.findFirst({ where: { id: categoryId, isActive: true } });
  if (!cat) throw new AppError('Kategori tidak valid atau tidak aktif', 422);
}

const publicVisibility = {
  status: 'ACTIVE',
  category: { isActive: true },
  farmer: { verificationStatus: 'APPROVED', user: { isActive: true } },
};

// ---------------- PUBLIK ----------------
async function listPublic(q) {
  const { page, limit, skip } = parsePagination(q, 12);
  const where = { ...publicVisibility };

  if (q.search) where.OR = [{ name: { contains: q.search } }, { description: { contains: q.search } }];
  if (q.categoryId) where.categoryId = toInt(q.categoryId);
  if (q.farmerId) where.farmerId = toInt(q.farmerId);
  if (q.minPrice || q.maxPrice) {
    where.price = {};
    if (q.minPrice) where.price.gte = toInt(q.minPrice);
    if (q.maxPrice) where.price.lte = toInt(q.maxPrice);
  }

  const sortBy = ['createdAt', 'price', 'name'].includes(q.sortBy) ? q.sortBy : 'createdAt';
  const order = q.order === 'asc' ? 'asc' : 'desc';

  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip,
      take: limit,
      include: {
        category: true,
        farmer: { select: { id: true, farmName: true, city: true, province: true } },
        images: { orderBy: IMG_PRIMARY_FIRST, take: 1 },
      },
    }),
  ]);

  return { items: items.map(mapProduct), meta: buildMeta(page, limit, total) };
}

async function getPublic(id) {
  const p = await prisma.product.findFirst({
    where: { id, ...publicVisibility },
    include: {
      category: true,
      farmer: { select: { id: true, farmName: true, city: true, province: true, description: true } },
      images: { orderBy: IMG_PRIMARY_FIRST },
    },
  });
  if (!p) throw new AppError('Produk tidak ditemukan', 404);
  return mapProduct(p);
}

// ---------------- PETANI ----------------
async function lowStockIds(farmerId) {
  const rows = await prisma.$queryRaw`
    SELECT id FROM products
    WHERE farmerId = ${farmerId} AND status <> 'REJECTED' AND stock <= minStock`;
  return rows.map((r) => Number(r.id));
}

async function listFarmer(farmerId, q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = { farmerId };

  if (q.status) where.status = q.status;
  if (q.categoryId) where.categoryId = toInt(q.categoryId);
  if (q.search) where.name = { contains: q.search };
  if (q.lowStock === 'true') {
    const ids = await lowStockIds(farmerId);
    where.id = { in: ids.length ? ids : [0] };
  }

  const sortBy = ['createdAt', 'price', 'name', 'stock'].includes(q.sortBy) ? q.sortBy : 'createdAt';
  const order = q.order === 'asc' ? 'asc' : 'desc';

  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip,
      take: limit,
      include: { category: true, images: { orderBy: IMG_PRIMARY_FIRST, take: 1 } },
    }),
  ]);

  return { items: items.map(mapProduct), meta: buildMeta(page, limit, total) };
}

async function getFarmerProduct(farmerId, id) {
  const p = await prisma.product.findFirst({
    where: { id, farmerId },
    include: { category: true, images: { orderBy: IMG_PRIMARY_FIRST } },
  });
  if (!p) throw new AppError('Produk tidak ditemukan', 404);
  return mapProduct(p);
}

async function createProduct(farmer, userId, body, files) {
  if (!files || files.length < 1) throw new AppError('Unggah minimal 1 foto produk', 422);
  await assertActiveCategory(body.categoryId);

  const base = (slugify(body.name) || 'produk').slice(0, 140);
  const slug = `${base}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const stock = body.stock;

  const product = await prisma.$transaction(async (tx) => {
    const p = await tx.product.create({
      data: {
        farmerId: farmer.id,
        categoryId: body.categoryId,
        name: body.name,
        slug,
        description: body.description || null,
        price: body.price,
        stock,
        minStock: toInt(body.minStock, 5),
        unit: body.unit,
        location: body.location || farmer.city || null,
        harvestDate: body.harvestDate ? new Date(body.harvestDate) : null,
        status: 'PENDING_REVIEW',
        images: {
          create: files.map((f, i) => ({ url: `/uploads/products/${f.filename}`, isPrimary: i === 0 })),
        },
      },
    });
    if (stock > 0) {
      await tx.inventoryLog.create({
        data: {
          productId: p.id,
          type: 'INITIAL',
          quantityChange: stock,
          stockBefore: 0,
          stockAfter: stock,
          note: 'Stok awal',
          createdById: userId,
        },
      });
    }
    return p;
  });

  return getFarmerProduct(farmer.id, product.id);
}

async function updateProduct(farmer, id, body, files) {
  const existing = await prisma.product.findFirst({ where: { id, farmerId: farmer.id }, include: { images: true } });
  if (!existing) throw new AppError('Produk tidak ditemukan', 404);

  await assertActiveCategory(body.categoryId);

  const requested = [].concat(body.removeImageIds || []).map((x) => parseInt(x, 10));
  const removeIds = existing.images.filter((i) => requested.includes(i.id)).map((i) => i.id);
  const total = existing.images.length - removeIds.length + files.length;
  if (total < 1) throw new AppError('Produk harus memiliki minimal 1 foto', 422);
  if (total > MAX_IMAGES) throw new AppError(`Maksimal ${MAX_IMAGES} foto per produk`, 422);

  // Produk yang ditolak dan diperbaiki otomatis diajukan ulang
  const resubmit = existing.status === 'REJECTED';

  await prisma.$transaction(async (tx) => {
    if (removeIds.length) await tx.productImage.deleteMany({ where: { id: { in: removeIds }, productId: id } });
    if (files.length) {
      await tx.productImage.createMany({
        data: files.map((f) => ({ productId: id, url: `/uploads/products/${f.filename}`, isPrimary: false })),
      });
    }

    const imgs = await tx.productImage.findMany({ where: { productId: id }, orderBy: { id: 'asc' } });
    const wanted = toInt(body.primaryImageId, 0);
    let primaryId;
    if (wanted && imgs.some((i) => i.id === wanted)) primaryId = wanted;
    else primaryId = (imgs.find((i) => i.isPrimary) || imgs[0]).id;
    await tx.productImage.updateMany({ where: { productId: id }, data: { isPrimary: false } });
    await tx.productImage.update({ where: { id: primaryId }, data: { isPrimary: true } });

    await tx.product.update({
      where: { id },
      data: {
        categoryId: body.categoryId,
        name: body.name,
        description: body.description || null,
        price: body.price,
        minStock: toInt(body.minStock, existing.minStock),
        unit: body.unit,
        location: body.location || null,
        harvestDate: body.harvestDate ? new Date(body.harvestDate) : null,
        ...(resubmit ? { status: 'PENDING_REVIEW', rejectionReason: null } : {}),
      },
    });
  });

  existing.images.filter((i) => removeIds.includes(i.id)).forEach((i) => removeByUrl(i.url));
  return getFarmerProduct(farmer.id, id);
}

async function setStatus(farmerId, id, status) {
  const p = await prisma.product.findFirst({ where: { id, farmerId } });
  if (!p) throw new AppError('Produk tidak ditemukan', 404);
  if (p.status === 'PENDING_REVIEW') throw new AppError('Produk masih menunggu review admin', 409);
  if (p.status === 'REJECTED') throw new AppError('Produk ditolak admin. Perbaiki produk agar diajukan ulang.', 409);

  await prisma.product.update({ where: { id }, data: { status } });
  return getFarmerProduct(farmerId, id);
}

async function deleteProduct(farmerId, id) {
  const p = await prisma.product.findFirst({ where: { id, farmerId }, include: { images: true } });
  if (!p) throw new AppError('Produk tidak ditemukan', 404);

  const ordered = await prisma.orderItem.count({ where: { productId: id } });
  if (ordered > 0) {
    throw new AppError('Produk sudah pernah dipesan dan tidak bisa dihapus. Nonaktifkan produk ini sebagai gantinya.', 409);
  }

  await prisma.product.delete({ where: { id } });
  p.images.forEach((i) => removeByUrl(i.url));
}

// ---------------- INVENTARIS ----------------
async function adjustStock(farmerId, id, userId, { mode, quantity, note }) {
  return prisma.$transaction(async (tx) => {
    const p = await tx.product.findFirst({ where: { id, farmerId } });
    if (!p) throw new AppError('Produk tidak ditemukan', 404);

    let after;
    let type;
    if (mode === 'add') {
      if (quantity < 1) throw new AppError('Jumlah tambah stok minimal 1', 422);
      after = p.stock + quantity;
      type = 'RESTOCK';
    } else if (mode === 'reduce') {
      if (quantity < 1) throw new AppError('Jumlah kurang stok minimal 1', 422);
      after = p.stock - quantity;
      type = 'ADJUSTMENT';
      if (after < 0) throw new AppError('Stok tidak boleh negatif', 422);
    } else {
      after = quantity;
      type = 'ADJUSTMENT';
      if (after === p.stock) throw new AppError('Stok sudah sama dengan jumlah tersebut', 422);
    }
    if (after > 999999) throw new AppError('Stok maksimal 999.999', 422);

    // Update bersyarat: gagal jika stok berubah oleh proses lain
    const res = await tx.product.updateMany({ where: { id, stock: p.stock }, data: { stock: after } });
    if (res.count !== 1) throw new AppError('Stok baru saja berubah. Muat ulang halaman lalu coba lagi.', 409);

    await tx.inventoryLog.create({
      data: {
        productId: id,
        type,
        quantityChange: after - p.stock,
        stockBefore: p.stock,
        stockAfter: after,
        note: note || null,
        createdById: userId,
      },
    });

    return { id, stock: after, minStock: p.minStock };
  });
}

async function listStockLogs(farmerId, q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = { product: { farmerId } };
  if (q.productId) where.productId = toInt(q.productId);
  if (q.type) where.type = q.type;

  const [total, items] = await prisma.$transaction([
    prisma.inventoryLog.count({ where }),
    prisma.inventoryLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
      include: { product: { select: { id: true, name: true } } },
    }),
  ]);

  return {
    items: items.map((l) => ({
      id: l.id,
      type: l.type,
      quantityChange: l.quantityChange,
      stockBefore: l.stockBefore,
      stockAfter: l.stockAfter,
      note: l.note,
      createdAt: l.createdAt,
      product: l.product,
    })),
    meta: buildMeta(page, limit, total),
  };
}

// ---------------- DASHBOARD PETANI ----------------
async function farmerDashboard(farmer) {
  const grouped = await prisma.product.groupBy({
    by: ['status'],
    where: { farmerId: farmer.id },
    _count: { _all: true },
  });
  const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));

  const [low] = await prisma.$queryRaw`
    SELECT COUNT(*) AS c FROM products
    WHERE farmerId = ${farmer.id} AND status <> 'REJECTED' AND stock > 0 AND stock <= minStock`;
  const [out] = await prisma.$queryRaw`
    SELECT COUNT(*) AS c FROM products
    WHERE farmerId = ${farmer.id} AND status <> 'REJECTED' AND stock = 0`;

  const logs = await prisma.inventoryLog.findMany({
    where: { product: { farmerId: farmer.id } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 5,
    include: { product: { select: { id: true, name: true } } },
  });

  const count = (s) => byStatus[s] || 0;
  return {
    verificationStatus: farmer.verificationStatus,
    products: {
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      active: count('ACTIVE'),
      inactive: count('INACTIVE'),
      pending: count('PENDING_REVIEW'),
      rejected: count('REJECTED'),
      lowStock: Number(low.c),
      outOfStock: Number(out.c),
    },
    recentStockLogs: logs.map((l) => ({
      id: l.id,
      type: l.type,
      quantityChange: l.quantityChange,
      stockAfter: l.stockAfter,
      createdAt: l.createdAt,
      product: l.product,
    })),
  };
}

// ---------------- ADMIN ----------------
async function listAdmin(q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = {};
  if (q.status) where.status = q.status;
  if (q.categoryId) where.categoryId = toInt(q.categoryId);
  if (q.search) {
    where.OR = [
      { name: { contains: q.search } },
      { farmer: { is: { farmName: { contains: q.search } } } },
    ];
  }

  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        category: true,
        farmer: { select: { id: true, farmName: true, city: true, province: true, user: { select: { name: true } } } },
        images: { orderBy: IMG_PRIMARY_FIRST, take: 1 },
      },
    }),
  ]);

  return { items: items.map(mapProduct), meta: buildMeta(page, limit, total) };
}

async function moderate(id, { status, reason }) {
  const p = await prisma.product.findUnique({ where: { id }, include: { farmer: { select: { userId: true } } } });
  if (!p) throw new AppError('Produk tidak ditemukan', 404);

  const approve = status === 'ACTIVE';
  if (approve && !['PENDING_REVIEW', 'REJECTED'].includes(p.status)) {
    throw new AppError('Hanya produk berstatus menunggu review atau ditolak yang dapat disetujui', 409);
  }
  if (!approve && p.status === 'REJECTED') throw new AppError('Produk sudah berstatus ditolak', 409);

  await prisma.$transaction([
    prisma.product.update({
      where: { id },
      data: { status, rejectionReason: approve ? null : reason },
    }),
    prisma.notification.create({
      data: {
        userId: p.farmer.userId,
        title: approve ? 'Produk disetujui' : 'Produk ditolak',
        message: approve
          ? `Produk "${p.name}" telah disetujui dan tampil di katalog.`
          : `Produk "${p.name}" ditolak. Alasan: ${reason}`,
      },
    }),
  ]);

  const updated = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      farmer: { select: { id: true, farmName: true, city: true, province: true, user: { select: { name: true } } } },
      images: { orderBy: IMG_PRIMARY_FIRST, take: 1 },
    },
  });
  return mapProduct(updated);
}

module.exports = {
  listPublic,
  getPublic,
  listFarmer,
  getFarmerProduct,
  createProduct,
  updateProduct,
  setStatus,
  deleteProduct,
  adjustStock,
  listStockLogs,
  farmerDashboard,
  listAdmin,
  moderate,
};
