const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { getSettings, PAYMENT_DEFAULTS } = require('../utils/settings');
const { cancelOrder } = require('./orderLifecycle.service');
const { num } = require('../utils/geo');

const IMG_PRIMARY = { orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }], take: 1 };

const orderInclude = {
  payments: { orderBy: { id: 'desc' } },
  sellerOrders: {
    orderBy: { id: 'asc' },
    include: {
      farmer: { select: { id: true, farmName: true, city: true } },
      shipment: { include: { logs: { orderBy: { id: 'asc' } } } },
      items: {
        orderBy: { id: 'asc' },
        include: {
          product: { select: { images: IMG_PRIMARY } },
          review: { select: { id: true, rating: true } },
        },
      },
    },
  },
};

function toOrderDto(o, expiryHours) {
  const payments = o.payments || [];
  const awaiting = payments.some((p) => p.status === 'WAITING_CONFIRMATION');
  const paid = payments.some((p) => p.status === 'PAID');
  const latest = payments[0] || null;
  const pending = o.status === 'PENDING_PAYMENT';

  return {
    id: o.id,
    invoiceNumber: o.invoiceNumber,
    createdAt: o.createdAt,
    status: o.status,
    notes: o.notes,
    subtotal: Number(o.subtotal),
    shippingCost: Number(o.shippingCost),
    totalAmount: Number(o.totalAmount),
    expiresAt: pending ? new Date(o.createdAt.getTime() + expiryHours * 3600 * 1000) : null,
    canPay: pending && !awaiting && !paid,
    canCancel: pending && !awaiting && !paid,
    payment: latest
      ? {
          id: latest.id,
          method: latest.method,
          status: latest.status,
          rejectionReason: latest.gatewayPayload && latest.gatewayPayload.rejectionReason ? latest.gatewayPayload.rejectionReason : null,
        }
      : null,
    address: {
      recipientName: o.recipientName,
      phone: o.recipientPhone,
      street: o.shippingAddress,
      city: o.city,
      province: o.province,
      postalCode: o.postalCode,
    },
    sellers: o.sellerOrders.map((so) => ({
      id: so.id,
      status: so.status,
      subtotal: Number(so.subtotal),
      shippingCost: Number(so.shippingCost),
      distanceKm: num(so.distanceKm),
      farmer: so.farmer,
      canReceive: ['SHIPPED', 'DELIVERED'].includes(so.status),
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
      items: so.items.map((it) => ({
        id: it.id,
        productId: it.productId,
        name: it.productName,
        unit: it.unit,
        price: Number(it.price),
        quantity: it.quantity,
        subtotal: Number(it.subtotal),
        image: it.product && it.product.images[0] ? it.product.images[0].url : null,
        reviewed: Boolean(it.review),
        rating: it.review ? it.review.rating : null,
        canReview: so.status === 'COMPLETED' && !it.review,
      })),
    })),
  };
}

async function expiryHours() {
  return (await getSettings(prisma, PAYMENT_DEFAULTS)).payment_expiry_hours;
}

async function list(userId, q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = { buyerId: userId };
  if (q.status) where.status = { in: String(q.status).split(',') };

  const [hours, total, items] = await Promise.all([
    expiryHours(),
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: orderInclude }),
  ]);
  return { items: items.map((o) => toOrderDto(o, hours)), meta: buildMeta(page, limit, total) };
}

async function detail(userId, id) {
  const [hours, order] = await Promise.all([
    expiryHours(),
    prisma.order.findFirst({ where: { id, buyerId: userId }, include: orderInclude }),
  ]);
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
  return toOrderDto(order, hours);
}

async function cancel(userId, id) {
  await cancelOrder(id, {
    actorUserId: userId,
    buyerId: userId,
    reason: 'cancelled',
    paymentStatus: 'FAILED',
    blockIfAwaitingVerification: true,
  });
  return detail(userId, id);
}

async function buyerDashboard(userId) {
  const [hours, grouped, recent] = await Promise.all([
    expiryHours(),
    prisma.order.groupBy({ by: ['status'], where: { buyerId: userId }, _count: { _all: true } }),
    prisma.order.findMany({ where: { buyerId: userId }, orderBy: { createdAt: 'desc' }, take: 3, include: orderInclude }),
  ]);
  const m = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  const c = (s) => m[s] || 0;

  return {
    orders: {
      total: Object.values(m).reduce((a, b) => a + b, 0),
      pendingPayment: c('PENDING_PAYMENT'),
      processing: c('PAID') + c('PROCESSING'),
      shipped: c('SHIPPED'),
      completed: c('COMPLETED'),
      cancelled: c('CANCELLED'),
    },
    recentOrders: recent.map((o) => toOrderDto(o, hours)),
  };
}

module.exports = { list, detail, cancel, buyerDashboard };
