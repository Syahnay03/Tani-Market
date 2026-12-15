const prisma = require('../config/database');
const { lastDaysKeys, startOfLocalDay, localDateKey } = require('../utils/dates');

// Pesanan yang sudah dibayar dan tidak dibatalkan dianggap transaksi
const PAID = ['PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED'];
const num = (v) => Number(v || 0);

function makeSeries(keys) {
  return new Map(keys.map((k) => [k, { count: 0, sum: 0 }]));
}

function addToSeries(series, date, amount) {
  const bucket = series.get(localDateKey(date));
  if (bucket) {
    bucket.count += 1;
    bucket.sum += amount;
  }
}

const mapTop = (rows) =>
  rows.map((r) => ({
    productId: r.productId,
    name: r.productName,
    quantity: num(r._sum.quantity),
    revenue: num(r._sum.subtotal),
  }));

async function adminDashboard(days) {
  const keys = lastDaysKeys(days);
  const start = startOfLocalDay(keys[0]);

  const [users, farmers, buyers, productsActive, productsTotal, sales, pendingFarmers, pendingProducts, waitingPayments, unpaidOrders, recent, top] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'FARMER' } }),
      prisma.user.count({ where: { role: 'BUYER' } }),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.product.count(),
      prisma.order.aggregate({ where: { status: { in: PAID } }, _sum: { totalAmount: true }, _count: { _all: true } }),
      prisma.farmerProfile.count({ where: { verificationStatus: 'PENDING' } }),
      prisma.product.count({ where: { status: 'PENDING_REVIEW' } }),
      prisma.payment.count({ where: { status: 'WAITING_CONFIRMATION' } }),
      prisma.order.count({ where: { status: 'PENDING_PAYMENT' } }),
      prisma.order.findMany({
        where: { status: { in: PAID }, createdAt: { gte: start } },
        select: { createdAt: true, totalAmount: true },
      }),
      prisma.orderItem.groupBy({
        by: ['productId', 'productName'],
        where: { sellerOrder: { status: { not: 'CANCELLED' }, order: { status: { in: PAID } } } },
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
    ]);

  const series = makeSeries(keys);
  recent.forEach((o) => addToSeries(series, o.createdAt, num(o.totalAmount)));

  return {
    totals: {
      users,
      farmers,
      buyers,
      productsActive,
      productsTotal,
      transactions: sales._count._all,
      salesValue: num(sales._sum.totalAmount),
    },
    attention: { pendingFarmers, pendingProducts, waitingPayments, unpaidOrders },
    chart: {
      labels: keys,
      orders: keys.map((k) => series.get(k).count),
      revenue: keys.map((k) => series.get(k).sum),
    },
    topProducts: mapTop(top),
  };
}

async function farmerAnalytics(farmerId, days) {
  const keys = lastDaysKeys(days);
  const start = startOfLocalDay(keys[0]);
  const paidOrder = { status: { in: PAID } };

  const [completed, open, recent, top] = await Promise.all([
    prisma.sellerOrder.aggregate({
      where: { farmerId, status: 'COMPLETED', order: paidOrder },
      _sum: { subtotal: true, commissionAmount: true, netAmount: true },
      _count: { _all: true },
    }),
    prisma.sellerOrder.aggregate({
      where: { farmerId, status: { in: ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED'] }, order: paidOrder },
      _sum: { subtotal: true, commissionAmount: true, netAmount: true },
      _count: { _all: true },
    }),
    prisma.sellerOrder.findMany({
      where: { farmerId, status: { not: 'CANCELLED' }, order: { ...paidOrder, createdAt: { gte: start } } },
      select: { subtotal: true, order: { select: { createdAt: true } } },
    }),
    prisma.orderItem.groupBy({
      by: ['productId', 'productName'],
      where: { sellerOrder: { farmerId, status: { not: 'CANCELLED' }, order: paidOrder } },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
  ]);

  const series = makeSeries(keys);
  recent.forEach((so) => addToSeries(series, so.order.createdAt, num(so.subtotal)));

  return {
    totals: {
      grossSales: num(completed._sum.subtotal) + num(open._sum.subtotal),
      netEarned: num(completed._sum.netAmount),
      netPending: num(open._sum.netAmount),
      commissionPaid: num(completed._sum.commissionAmount),
      commissionPending: num(open._sum.commissionAmount),
      ordersCompleted: completed._count._all,
      ordersOpen: open._count._all,
    },
    chart: {
      labels: keys,
      orders: keys.map((k) => series.get(k).count),
      revenue: keys.map((k) => series.get(k).sum),
    },
    topProducts: mapTop(top),
  };
}

module.exports = { PAID, adminDashboard, farmerAnalytics };
