const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { parsePagination, buildMeta } = require('../utils/pagination');

const num = (v) => Number(v || 0);

async function list(q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = {};
  if (q.status) where.status = q.status;
  if (q.search) {
    where.OR = [
      { invoiceNumber: { contains: q.search } },
      { recipientName: { contains: q.search } },
      { buyer: { is: { name: { contains: q.search } } } },
    ];
  }

  const [total, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { id: 'desc' },
      skip,
      take: limit,
      include: {
        buyer: { select: { name: true, email: true } },
        payments: { orderBy: { id: 'desc' }, take: 1 },
        _count: { select: { sellerOrders: true } },
      },
    }),
  ]);

  return {
    items: rows.map((o) => ({
      id: o.id,
      invoiceNumber: o.invoiceNumber,
      createdAt: o.createdAt,
      status: o.status,
      totalAmount: num(o.totalAmount),
      buyer: o.buyer,
      sellerCount: o._count.sellerOrders,
      paymentStatus: o.payments[0] ? o.payments[0].status : null,
      paymentMethod: o.payments[0] ? o.payments[0].method : null,
    })),
    meta: buildMeta(page, limit, total),
  };
}

async function detail(id) {
  const o = await prisma.order.findUnique({
    where: { id },
    include: {
      buyer: { select: { name: true, email: true, phone: true } },
      payments: { orderBy: { id: 'desc' } },
      sellerOrders: {
        orderBy: { id: 'asc' },
        include: {
          farmer: { select: { id: true, farmName: true, city: true } },
          shipment: { include: { logs: { orderBy: { id: 'asc' } } } },
          items: { orderBy: { id: 'asc' } },
        },
      },
    },
  });
  if (!o) throw new AppError('Pesanan tidak ditemukan', 404);

  return {
    id: o.id,
    invoiceNumber: o.invoiceNumber,
    createdAt: o.createdAt,
    status: o.status,
    notes: o.notes,
    subtotal: num(o.subtotal),
    shippingCost: num(o.shippingCost),
    totalAmount: num(o.totalAmount),
    buyer: o.buyer,
    address: {
      recipientName: o.recipientName,
      phone: o.recipientPhone,
      street: o.shippingAddress,
      city: o.city,
      province: o.province,
      postalCode: o.postalCode,
      mapsUrl: require('../utils/geo').mapsUrl(o.latitude, o.longitude),
    },
    payments: o.payments.map((p) => ({
      id: p.id,
      method: p.method,
      channelLabel: p.gatewayPayload && p.gatewayPayload.destination ? p.gatewayPayload.destination.label || null : null,
      status: p.status,
      amount: num(p.amount),
      hasProof: Boolean(p.proofUrl),
      paidAt: p.paidAt,
      createdAt: p.createdAt,
    })),
    sellers: o.sellerOrders.map((so) => ({
      id: so.id,
      status: so.status,
      farmer: so.farmer,
      subtotal: num(so.subtotal),
      shippingCost: num(so.shippingCost),
      distanceKm: so.distanceKm === null || so.distanceKm === undefined ? null : Number(so.distanceKm),
      commissionAmount: num(so.commissionAmount),
      netAmount: num(so.netAmount),
      shipment: so.shipment
        ? {
            courier: so.shipment.courier,
            trackingNumber: so.shipment.trackingNumber,
            status: so.shipment.status,
            logs: so.shipment.logs.map((l) => ({ status: l.status, note: l.note, createdAt: l.createdAt })),
          }
        : null,
      items: so.items.map((it) => ({
        id: it.id,
        name: it.productName,
        unit: it.unit,
        price: num(it.price),
        quantity: it.quantity,
        subtotal: num(it.subtotal),
      })),
    })),
  };
}

module.exports = { list, detail };
