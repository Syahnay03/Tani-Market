const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { parsePagination, buildMeta } = require('../utils/pagination');

const IMG_PRIMARY = { orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }], take: 1 };

// "Siti Rahmawati" -> "Siti R."
function maskName(name) {
  const parts = String(name || 'Pembeli').trim().split(/\s+/);
  return parts[0] + (parts[1] ? ' ' + parts[1].charAt(0).toUpperCase() + '.' : '');
}

async function recalcProduct(tx, productId) {
  const agg = await tx.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: { _all: true } });
  await tx.product.update({
    where: { id: productId },
    data: {
      avgRating: Number((agg._avg.rating || 0).toFixed(2)),
      reviewCount: agg._count._all,
    },
  });
}

const toDto = (r) => ({
  id: r.id,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

async function create(userId, { orderItemId, rating, comment }) {
  const item = await prisma.orderItem.findFirst({
    where: { id: orderItemId, sellerOrder: { order: { buyerId: userId } } },
    include: { sellerOrder: { select: { status: true } }, review: true },
  });
  if (!item) throw new AppError('Item pesanan tidak ditemukan', 404);
  if (item.sellerOrder.status !== 'COMPLETED') {
    throw new AppError('Ulasan hanya dapat diberikan setelah pesanan selesai', 409);
  }
  if (item.review) throw new AppError('Anda sudah memberi ulasan untuk item ini', 409);

  try {
    return await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: { productId: item.productId, buyerId: userId, orderItemId, rating, comment: comment || null },
      });
      await recalcProduct(tx, item.productId);
      return toDto(review);
    });
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('Anda sudah memberi ulasan untuk item ini', 409);
    throw err;
  }
}

async function update(userId, id, { rating, comment }) {
  const existing = await prisma.review.findFirst({ where: { id, buyerId: userId } });
  if (!existing) throw new AppError('Ulasan tidak ditemukan', 404);

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.update({ where: { id }, data: { rating, comment: comment || null } });
    await recalcProduct(tx, existing.productId);
    return toDto(review);
  });
}

// Publik: ulasan satu produk + ringkasan rating
async function listForProduct(productId, q) {
  const product = await prisma.product.findFirst({ where: { id: productId, status: 'ACTIVE' }, select: { id: true } });
  if (!product) throw new AppError('Produk tidak ditemukan', 404);

  const { page, limit, skip } = parsePagination(q, 5);
  const where = { productId };

  const [total, items, agg, dist] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { buyer: { select: { name: true } } },
    }),
    prisma.review.aggregate({ where, _avg: { rating: true }, _count: { _all: true } }),
    prisma.review.groupBy({ by: ['rating'], where, _count: { _all: true } }),
  ]);

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  dist.forEach((d) => { distribution[d.rating] = d._count._all; });

  return {
    summary: { average: Number((agg._avg.rating || 0).toFixed(2)), count: agg._count._all, distribution },
    items: items.map((r) => ({ ...toDto(r), buyerName: maskName(r.buyer.name) })),
    meta: buildMeta(page, limit, total),
  };
}

// Pembeli: item yang belum diulas / sudah diulas
async function listMine(userId, q) {
  const { page, limit, skip } = parsePagination(q, 10);

  if (q.tab === 'done') {
    const where = { buyerId: userId };
    const [total, items] = await prisma.$transaction([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { product: { select: { id: true, name: true, images: IMG_PRIMARY } } },
      }),
    ]);
    return {
      items: items.map((r) => ({
        ...toDto(r),
        product: { id: r.product.id, name: r.product.name, image: r.product.images[0] ? r.product.images[0].url : null },
      })),
      meta: buildMeta(page, limit, total),
    };
  }

  const where = { sellerOrder: { status: 'COMPLETED', order: { buyerId: userId } }, review: null };
  const [total, items] = await prisma.$transaction([
    prisma.orderItem.count({ where }),
    prisma.orderItem.findMany({
      where,
      orderBy: { id: 'desc' },
      skip,
      take: limit,
      include: {
        product: { select: { images: IMG_PRIMARY } },
        sellerOrder: { select: { order: { select: { invoiceNumber: true } } } },
      },
    }),
  ]);
  return {
    items: items.map((it) => ({
      orderItemId: it.id,
      productId: it.productId,
      name: it.productName,
      image: it.product && it.product.images[0] ? it.product.images[0].url : null,
      invoiceNumber: it.sellerOrder.order.invoiceNumber,
    })),
    meta: buildMeta(page, limit, total),
  };
}

module.exports = { maskName, create, update, listForProduct, listMine };
