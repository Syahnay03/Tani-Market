const prisma = require('../config/database');
const AppError = require('../utils/appError');

const IMG_PRIMARY = { orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }], take: 1 };

// Dipakai untuk memuat item keranjang beserta produk, kategori, dan petani
const itemInclude = {
  product: {
    include: {
      category: true,
      farmer: { include: { user: { select: { isActive: true } } } },
      images: IMG_PRIMARY,
    },
  },
};

const visibleProductWhere = {
  status: 'ACTIVE',
  category: { isActive: true },
  farmer: { verificationStatus: 'APPROVED', user: { isActive: true } },
};

// Apakah item bisa dipesan saat ini?
function evaluateItem(item) {
  const p = item.product;
  const visible =
    p.status === 'ACTIVE' &&
    p.category.isActive &&
    p.farmer.verificationStatus === 'APPROVED' &&
    p.farmer.user.isActive;
  if (!visible) return { available: false, issue: 'Produk tidak lagi tersedia' };
  if (p.stock <= 0) return { available: false, issue: 'Stok habis' };
  if (item.quantity > p.stock) return { available: false, issue: `Stok tersisa ${p.stock}` };
  return { available: true, issue: null };
}

async function getOrCreateCart(userId) {
  try {
    return await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId } });
  } catch (err) {
    if (err.code === 'P2002') return prisma.cart.findUnique({ where: { userId } });
    throw err;
  }
}

// Ringkasan keranjang dikelompokkan per petani. Total hanya menghitung item yang tersedia.
function buildSummary(items) {
  const groups = new Map();
  let subtotal = 0;
  let totalQuantity = 0;
  let hasIssues = false;

  for (const item of items) {
    const p = item.product;
    const ev = evaluateItem(item);
    const price = Number(p.price);
    const lineTotal = price * item.quantity;

    if (!groups.has(p.farmerId)) {
      groups.set(p.farmerId, {
        farmer: { id: p.farmer.id, farmName: p.farmer.farmName, city: p.farmer.city },
        items: [],
        subtotal: 0,
      });
    }
    const g = groups.get(p.farmerId);
    g.items.push({
      id: item.id,
      quantity: item.quantity,
      lineTotal,
      available: ev.available,
      issue: ev.issue,
      product: {
        id: p.id,
        name: p.name,
        price,
        unit: p.unit,
        stock: p.stock,
        image: p.images && p.images[0] ? p.images[0].url : null,
      },
    });

    if (ev.available) {
      g.subtotal += lineTotal;
      subtotal += lineTotal;
      totalQuantity += item.quantity;
    } else {
      hasIssues = true;
    }
  }

  return { groups: [...groups.values()], itemCount: items.length, totalQuantity, subtotal, hasIssues };
}

async function getCart(userId) {
  const cart = await getOrCreateCart(userId);
  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    orderBy: { id: 'asc' },
    include: itemInclude,
  });
  return buildSummary(items);
}

async function countItems(userId) {
  return prisma.cartItem.count({ where: { cart: { userId } } });
}

async function addItem(userId, { productId, quantity }) {
  const qty = quantity || 1;
  const product = await prisma.product.findFirst({ where: { id: productId, ...visibleProductWhere } });
  if (!product) throw new AppError('Produk tidak tersedia', 404);
  if (product.stock <= 0) throw new AppError('Stok produk habis', 409);

  const cart = await getOrCreateCart(userId);
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  const newQty = (existing ? existing.quantity : 0) + qty;
  if (newQty > product.stock) {
    throw new AppError(`Stok tersedia hanya ${product.stock}. Di keranjang Anda sudah ada ${existing ? existing.quantity : 0}.`, 409);
  }

  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: newQty } });
  } else {
    await prisma.cartItem.create({ data: { cartId: cart.id, productId, quantity: qty } });
  }
  return getCart(userId);
}

async function updateItem(userId, itemId, quantity) {
  const item = await prisma.cartItem.findFirst({ where: { id: itemId, cart: { userId } }, include: itemInclude });
  if (!item) throw new AppError('Item keranjang tidak ditemukan', 404);

  const ev = evaluateItem({ ...item, quantity });
  if (!ev.available) throw new AppError(ev.issue, 409);

  await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
  return getCart(userId);
}

async function removeItem(userId, itemId) {
  const item = await prisma.cartItem.findFirst({ where: { id: itemId, cart: { userId } } });
  if (!item) throw new AppError('Item keranjang tidak ditemukan', 404);
  await prisma.cartItem.delete({ where: { id: itemId } });
  return getCart(userId);
}

async function clear(userId) {
  await prisma.cartItem.deleteMany({ where: { cart: { userId } } });
  return getCart(userId);
}

module.exports = {
  itemInclude,
  evaluateItem,
  buildSummary,
  getCart,
  countItems,
  addItem,
  updateItem,
  removeItem,
  clear,
};
