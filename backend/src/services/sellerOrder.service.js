const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { notifyUsers } = require('../utils/notify');
const { num, mapsUrl } = require('../utils/geo');

const IMG_PRIMARY = { orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }], take: 1 };

// Filter tab pada daftar pesanan petani
const TAB_WHERE = {
  unpaid: { status: 'PENDING', order: { status: 'PENDING_PAYMENT' } },
  toProcess: { status: 'PENDING', order: { status: { not: 'PENDING_PAYMENT' } } },
  processing: { status: 'PROCESSING' },
  shipped: { status: { in: ['SHIPPED', 'DELIVERED'] } },
  completed: { status: 'COMPLETED' },
  cancelled: { status: 'CANCELLED' },
};

const include = {
  order: {
    include: { payments: { orderBy: { id: 'desc' }, take: 1 } },
  },
  items: { orderBy: { id: 'asc' }, include: { product: { select: { images: IMG_PRIMARY } } } },
  shipment: { include: { logs: { orderBy: { id: 'asc' } } } },
};

// Status pesanan induk diturunkan dari status seluruh pesanan toko
function deriveOrderStatus(statuses) {
  const active = statuses.filter((s) => s !== 'CANCELLED');
  if (!active.length) return 'CANCELLED';
  if (active.every((s) => s === 'COMPLETED')) return 'COMPLETED';
  if (active.some((s) => ['SHIPPED', 'DELIVERED', 'COMPLETED'].includes(s))) return 'SHIPPED';
  if (active.some((s) => s === 'PROCESSING')) return 'PROCESSING';
  return 'PAID';
}

async function recomputeOrder(tx, orderId) {
  const rows = await tx.sellerOrder.findMany({ where: { orderId }, select: { status: true } });
  const next = deriveOrderStatus(rows.map((r) => r.status));
  await tx.order.updateMany({ where: { id: orderId, status: { not: 'CANCELLED' } }, data: { status: next } });
}

function toDto(so) {
  const o = so.order;
  const pay = o.payments && o.payments[0];
  return {
    id: so.id,
    invoiceNumber: o.invoiceNumber,
    orderStatus: o.status,
    status: so.status,
    createdAt: o.createdAt,
    buyerName: o.recipientName,
    paymentStatus: pay ? pay.status : null,
    subtotal: Number(so.subtotal),
    shippingCost: Number(so.shippingCost),
    distanceKm: num(so.distanceKm),
    commissionAmount: Number(so.commissionAmount),
    netAmount: Number(so.netAmount),
    notes: o.notes,
    address: {
      recipientName: o.recipientName,
      phone: o.recipientPhone,
      street: o.shippingAddress,
      city: o.city,
      province: o.province,
      postalCode: o.postalCode,
      mapsUrl: mapsUrl(o.latitude, o.longitude),
    },
    items: so.items.map((it) => ({
      id: it.id,
      productId: it.productId,
      name: it.productName,
      unit: it.unit,
      price: Number(it.price),
      quantity: it.quantity,
      subtotal: Number(it.subtotal),
      image: it.product && it.product.images[0] ? it.product.images[0].url : null,
    })),
    shipment: so.shipment
      ? {
          courier: so.shipment.courier,
          trackingNumber: so.shipment.trackingNumber,
          status: so.shipment.status,
          shippedAt: so.shipment.shippedAt,
          deliveredAt: so.shipment.deliveredAt,
          logs: so.shipment.logs.map((l) => ({ status: l.status, note: l.note, createdAt: l.createdAt })),
        }
      : null,
  };
}

function buildWhere(farmerId, { tab, search }) {
  const and = [{ farmerId }];
  if (TAB_WHERE[tab]) and.push(TAB_WHERE[tab]);
  if (search) and.push({ order: { invoiceNumber: { contains: search } } });
  return { AND: and };
}

// ---------------- PETANI ----------------
async function list(farmerId, q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = buildWhere(farmerId, q);

  const [total, items] = await prisma.$transaction([
    prisma.sellerOrder.count({ where }),
    prisma.sellerOrder.findMany({ where, orderBy: { id: 'desc' }, skip, take: limit, include }),
  ]);
  return { items: items.map(toDto), meta: buildMeta(page, limit, total) };
}

async function summary(farmerId) {
  const tabs = Object.keys(TAB_WHERE);
  const counts = await Promise.all(tabs.map((t) => prisma.sellerOrder.count({ where: buildWhere(farmerId, { tab: t }) })));
  const out = Object.fromEntries(tabs.map((t, i) => [t, counts[i]]));
  out.all = counts.reduce((a, b) => a + b, 0);
  return out;
}

async function detail(farmerId, id) {
  const so = await prisma.sellerOrder.findFirst({ where: { id, farmerId }, include });
  if (!so) throw new AppError('Pesanan tidak ditemukan', 404);
  return toDto(so);
}

async function process(farmerId, id) {
  await prisma.$transaction(async (tx) => {
    const so = await tx.sellerOrder.findFirst({ where: { id, farmerId }, include: { order: true } });
    if (!so) throw new AppError('Pesanan tidak ditemukan', 404);
    if (so.order.status === 'PENDING_PAYMENT') throw new AppError('Pesanan belum dibayar pembeli', 409);

    const res = await tx.sellerOrder.updateMany({ where: { id, status: 'PENDING' }, data: { status: 'PROCESSING' } });
    if (res.count !== 1) throw new AppError('Pesanan tidak dapat diproses pada status ini', 409);

    const shipment = await tx.shipment.upsert({
      where: { sellerOrderId: id },
      update: { status: 'PACKED' },
      create: { sellerOrderId: id, status: 'PACKED' },
    });
    await tx.shipmentLog.create({ data: { shipmentId: shipment.id, status: 'PACKED', note: 'Pesanan sedang dikemas oleh penjual' } });

    await recomputeOrder(tx, so.orderId);
    await notifyUsers(tx, [so.order.buyerId], 'Pesanan diproses', `Pesanan ${so.order.invoiceNumber} sedang dikemas oleh penjual.`);
  });
  return detail(farmerId, id);
}

async function ship(farmerId, id, { courier, trackingNumber, note }) {
  const ownCourier = courier === 'Kurir Toko';
  if (!ownCourier && !trackingNumber) throw new AppError('Nomor resi wajib diisi', 422);

  await prisma.$transaction(async (tx) => {
    const so = await tx.sellerOrder.findFirst({ where: { id, farmerId }, include: { order: true } });
    if (!so) throw new AppError('Pesanan tidak ditemukan', 404);

    const res = await tx.sellerOrder.updateMany({ where: { id, status: 'PROCESSING' }, data: { status: 'SHIPPED' } });
    if (res.count !== 1) throw new AppError('Pesanan harus diproses terlebih dahulu sebelum dikirim', 409);

    const data = { courier, trackingNumber: trackingNumber || null, status: 'SHIPPED', shippedAt: new Date() };
    const shipment = await tx.shipment.upsert({
      where: { sellerOrderId: id },
      update: data,
      create: { sellerOrderId: id, ...data },
    });
    await tx.shipmentLog.create({
      data: {
        shipmentId: shipment.id,
        status: 'SHIPPED',
        note: note || `Dikirim via ${courier}${trackingNumber ? ' (resi ' + trackingNumber + ')' : ''}`,
      },
    });

    await recomputeOrder(tx, so.orderId);
    await notifyUsers(tx, [so.order.buyerId], 'Pesanan dikirim', `Pesanan ${so.order.invoiceNumber} dikirim via ${courier}${trackingNumber ? ', resi ' + trackingNumber : ''}.`);
  });
  return detail(farmerId, id);
}

async function shipmentUpdate(farmerId, id, { status, note }) {
  await prisma.$transaction(async (tx) => {
    const so = await tx.sellerOrder.findFirst({ where: { id, farmerId }, include: { order: true, shipment: true } });
    if (!so) throw new AppError('Pesanan tidak ditemukan', 404);
    if (so.status !== 'SHIPPED' || !so.shipment) throw new AppError('Status pengiriman hanya dapat diubah saat pesanan sedang dikirim', 409);
    if (so.shipment.status === status) throw new AppError('Status pengiriman sudah sama', 409);

    const delivered = status === 'DELIVERED';
    await tx.shipment.update({
      where: { id: so.shipment.id },
      data: { status, ...(delivered ? { deliveredAt: new Date() } : {}) },
    });
    await tx.shipmentLog.create({
      data: { shipmentId: so.shipment.id, status, note: note || (delivered ? 'Paket tiba di tujuan' : 'Paket dalam perjalanan') },
    });
    if (delivered) {
      await tx.sellerOrder.update({ where: { id }, data: { status: 'DELIVERED' } });
      await recomputeOrder(tx, so.orderId);
      await notifyUsers(tx, [so.order.buyerId], 'Pesanan tiba', `Pesanan ${so.order.invoiceNumber} sudah tiba. Mohon konfirmasi penerimaan.`);
    }
  });
  return detail(farmerId, id);
}

// ---------------- PEMBELI ----------------
async function receive(userId, sellerOrderId) {
  await prisma.$transaction(async (tx) => {
    const so = await tx.sellerOrder.findFirst({
      where: { id: sellerOrderId, order: { buyerId: userId } },
      include: { order: true, shipment: true, farmer: { select: { userId: true } } },
    });
    if (!so) throw new AppError('Pesanan tidak ditemukan', 404);

    const res = await tx.sellerOrder.updateMany({
      where: { id: sellerOrderId, status: { in: ['SHIPPED', 'DELIVERED'] } },
      data: { status: 'COMPLETED' },
    });
    if (res.count !== 1) throw new AppError('Pesanan hanya dapat dikonfirmasi setelah dikirim', 409);

    if (so.shipment && so.shipment.status !== 'DELIVERED') {
      await tx.shipment.update({ where: { id: so.shipment.id }, data: { status: 'DELIVERED', deliveredAt: new Date() } });
      await tx.shipmentLog.create({ data: { shipmentId: so.shipment.id, status: 'DELIVERED', note: 'Diterima oleh pembeli' } });
    }

    await tx.commission.updateMany({ where: { sellerOrderId }, data: { status: 'EARNED' } });
    await recomputeOrder(tx, so.orderId);
    await notifyUsers(tx, [so.farmer.userId], 'Pesanan selesai', `Pembeli mengonfirmasi penerimaan pesanan ${so.order.invoiceNumber}.`);
  });
  return { id: sellerOrderId, status: 'COMPLETED' };
}

module.exports = { deriveOrderStatus, list, summary, detail, process, ship, shipmentUpdate, receive };
