const crypto = require('crypto');
const prisma = require('../config/database');
const AppError = require('../utils/appError');
const cartService = require('./cart.service');
const shipping = require('./shipping.service');
const { toPoint } = require('../utils/geo');

const DEFAULT_SHIPPING_PER_SELLER = shipping.DEFAULTS.shipping_flat_per_seller; // tarif flat cadangan per petani
const DEFAULT_COMMISSION_RATE = 5; // persen

async function loadSettings(db) {
  const rows = await db.siteSetting.findMany({
    where: { key: { in: ['shipping_flat_per_seller', 'commission_rate'] } },
  });
  const m = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  return {
    shippingPerSeller: Number.isFinite(m.shipping_flat_per_seller) ? m.shipping_flat_per_seller : DEFAULT_SHIPPING_PER_SELLER,
    commissionRate: Number.isFinite(m.commission_rate) ? m.commission_rate : DEFAULT_COMMISSION_RATE,
  };
}

function makeInvoiceNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `INV-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// Ongkir per petani berdasarkan jarak titik toko -> titik alamat pembeli.
// Mengembalikan Map<farmerId, hasil quote>.
async function quoteByFarmer(db, farmerIds, address, cfg) {
  const farmers = await db.farmerProfile.findMany({
    where: { id: { in: farmerIds } },
    select: { id: true, latitude: true, longitude: true },
  });
  const to = address ? toPoint(address.latitude, address.longitude) : null;
  const out = new Map();
  for (const f of farmers) {
    out.set(f.id, shipping.quote(toPoint(f.latitude, f.longitude), to, cfg));
  }
  return out;
}

// Pratinjau checkout: total dihitung di backend, tidak pernah dari frontend
async function preview(userId, addressId) {
  const cart = await cartService.getCart(userId);
  const cfg = await shipping.loadConfig(prisma);

  let address = null;
  if (addressId) {
    address = await prisma.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw new AppError('Alamat pengiriman tidak ditemukan', 422);
  }
  const hasPin = Boolean(address && toPoint(address.latitude, address.longitude));

  const quotes = await quoteByFarmer(prisma, cart.groups.map((g) => g.farmer.id), address, cfg);
  const blockers = [];
  if (!address) blockers.push('Pilih alamat pengiriman');
  else if (!hasPin) blockers.push('Tandai titik lokasi alamat di peta (edit alamat) agar ongkir dapat dihitung');

  const groups = cart.groups.map((g) => {
    if (g.subtotal <= 0) {
      return { ...g, shippingCost: 0, distanceKm: null, shippingBasis: 'NONE', shippingNote: null };
    }
    if (!hasPin) {
      return { ...g, shippingCost: 0, distanceKm: null, shippingBasis: 'PENDING', shippingNote: null };
    }
    const q = quotes.get(g.farmer.id);
    if (!q.deliverable) blockers.push(`${g.farmer.farmName}: ${q.note}`);
    return {
      ...g,
      shippingCost: q.cost,
      distanceKm: q.distanceKm,
      shippingBasis: q.basis,
      shippingNote: q.note,
    };
  });

  const shippingTotal = groups.reduce((a, g) => a + g.shippingCost, 0);
  return {
    ...cart,
    groups,
    shippingTotal,
    total: cart.subtotal + shippingTotal,
    address: address ? { id: address.id, hasPin } : null,
    blockers,
  };
}

async function checkout(userId, { addressId, notes }) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const address = await tx.address.findFirst({ where: { id: addressId, userId } });
        if (!address) throw new AppError('Alamat pengiriman tidak ditemukan', 422);
        if (!toPoint(address.latitude, address.longitude)) {
          throw new AppError('Alamat ini belum memiliki titik lokasi di peta. Edit alamat dan tandai lokasinya terlebih dahulu.', 422);
        }

        const cart = await tx.cart.findUnique({
          where: { userId },
          include: { items: { orderBy: { id: 'asc' }, include: cartService.itemInclude } },
        });
        if (!cart || cart.items.length === 0) throw new AppError('Keranjang Anda kosong', 422);

        // Validasi ulang seluruh item terhadap data terbaru di database
        const problems = [];
        for (const item of cart.items) {
          const ev = cartService.evaluateItem(item);
          if (!ev.available) problems.push({ field: 'cart', message: `${item.product.name}: ${ev.issue}` });
        }
        if (problems.length) {
          throw new AppError('Beberapa item di keranjang tidak dapat dipesan. Perbarui keranjang Anda.', 409, problems);
        }

        const settings = await loadSettings(tx);
        const shippingCfg = await shipping.loadConfig(tx);
        const farmerIds = [...new Set(cart.items.map((i) => i.product.farmerId))];
        const quotes = await quoteByFarmer(tx, farmerIds, address, shippingCfg);
        const tooFar = farmerIds
          .map((id) => ({ id, q: quotes.get(id) }))
          .filter((x) => x.q && !x.q.deliverable);
        if (tooFar.length) {
          const name = cart.items.find((i) => i.product.farmerId === tooFar[0].id).product.farmer.farmName;
          throw new AppError(`${name}: ${tooFar[0].q.note}`, 422);
        }
        const invoiceNumber = makeInvoiceNumber();

        // Kurangi stok (urut productId agar tidak deadlock) dengan pengecekan atomik
        const sorted = [...cart.items].sort((a, b) => a.productId - b.productId);
        for (const item of sorted) {
          const res = await tx.product.updateMany({
            where: { id: item.productId, status: 'ACTIVE', stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (res.count !== 1) throw new AppError(`Stok "${item.product.name}" tidak mencukupi`, 409);

          const fresh = await tx.product.findUnique({ where: { id: item.productId }, select: { stock: true } });
          await tx.inventoryLog.create({
            data: {
              productId: item.productId,
              type: 'SALE',
              quantityChange: -item.quantity,
              stockBefore: fresh.stock + item.quantity,
              stockAfter: fresh.stock,
              note: `Pesanan ${invoiceNumber}`,
              createdById: userId,
            },
          });
        }

        // Pecah pesanan per petani (multi-vendor)
        const byFarmer = new Map();
        for (const item of cart.items) {
          const key = item.product.farmerId;
          if (!byFarmer.has(key)) byFarmer.set(key, []);
          byFarmer.get(key).push(item);
        }

        let subtotal = 0;
        let shippingTotal = 0;
        const sellerData = [];
        for (const [farmerId, items] of byFarmer) {
          const sellerSubtotal = items.reduce((a, i) => a + Number(i.product.price) * i.quantity, 0);
          const commissionAmount = Math.round((sellerSubtotal * settings.commissionRate) / 100);
          const q = quotes.get(farmerId);
          subtotal += sellerSubtotal;
          shippingTotal += q.cost;
          sellerData.push({
            farmerId,
            subtotal: sellerSubtotal,
            shippingCost: q.cost,
            distanceKm: q.distanceKm,
            commissionAmount,
            netAmount: sellerSubtotal - commissionAmount,
            status: 'PENDING',
            items: {
              create: items.map((i) => ({
                productId: i.productId,
                productName: i.product.name,
                unit: i.product.unit,
                price: i.product.price,
                quantity: i.quantity,
                subtotal: Number(i.product.price) * i.quantity,
              })),
            },
          });
        }

        const order = await tx.order.create({
          data: {
            invoiceNumber,
            buyerId: userId,
            addressId: address.id,
            recipientName: address.recipientName,
            recipientPhone: address.phone,
            shippingAddress: address.street,
            city: address.city,
            province: address.province,
            postalCode: address.postalCode,
            latitude: address.latitude,
            longitude: address.longitude,
            subtotal,
            shippingCost: shippingTotal,
            totalAmount: subtotal + shippingTotal,
            status: 'PENDING_PAYMENT',
            notes: notes || null,
            sellerOrders: { create: sellerData },
          },
          include: { sellerOrders: true },
        });

        await tx.commission.createMany({
          data: order.sellerOrders.map((so) => ({
            sellerOrderId: so.id,
            farmerId: so.farmerId,
            rate: settings.commissionRate,
            amount: so.commissionAmount,
            status: 'PENDING',
          })),
        });

        await tx.notification.createMany({
          data: [...byFarmer.values()].map((items) => ({
            userId: items[0].product.farmer.userId,
            title: 'Pesanan baru',
            message: `Pesanan ${invoiceNumber} masuk dan menunggu pembayaran pembeli.`,
          })),
        });

        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

        return {
          id: order.id,
          invoiceNumber: order.invoiceNumber,
          totalAmount: Number(order.totalAmount),
          status: order.status,
        };
      },
      { timeout: 20000 }
    );
  } catch (err) {
    if (err.code === 'P2002') throw new AppError('Terjadi bentrok nomor invoice. Silakan coba lagi.', 409);
    throw err;
  }
}

module.exports = { preview, checkout, loadSettings };
