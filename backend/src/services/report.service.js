const prisma = require('../config/database');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { resolveRange } = require('../utils/range');
const { toCsv } = require('../utils/csv');
const { PAID } = require('./analytics.service');

const num = (v) => Number(v || 0);
const dateText = (d) => d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

function farmerWhere(farmerId, range) {
  return {
    farmerId,
    status: { not: 'CANCELLED' },
    order: { status: { in: PAID }, createdAt: { gte: range.start, lte: range.end } },
  };
}

const sellerInclude = {
  order: { select: { invoiceNumber: true, createdAt: true, recipientName: true, status: true } },
  items: { select: { quantity: true } },
};

const toSaleRow = (so) => ({
  id: so.id,
  invoiceNumber: so.order.invoiceNumber,
  date: so.order.createdAt,
  buyerName: so.order.recipientName,
  itemCount: so.items.reduce((a, i) => a + i.quantity, 0),
  subtotal: num(so.subtotal),
  commission: num(so.commissionAmount),
  net: num(so.netAmount),
  status: so.status,
});

async function farmerSales(farmerId, q) {
  const range = resolveRange(q);
  const { page, limit, skip } = parsePagination(q, 10);
  const where = farmerWhere(farmerId, range);

  const [agg, total, rows] = await Promise.all([
    prisma.sellerOrder.aggregate({ where, _sum: { subtotal: true, commissionAmount: true, netAmount: true }, _count: { _all: true } }),
    prisma.sellerOrder.count({ where }),
    prisma.sellerOrder.findMany({ where, orderBy: { id: 'desc' }, skip, take: limit, include: sellerInclude }),
  ]);

  return {
    range: { from: range.fromKey, to: range.toKey },
    summary: {
      orders: agg._count._all,
      subtotal: num(agg._sum.subtotal),
      commission: num(agg._sum.commissionAmount),
      net: num(agg._sum.netAmount),
    },
    items: rows.map(toSaleRow),
    meta: buildMeta(page, limit, total),
  };
}

async function farmerSalesCsv(farmerId, q) {
  const range = resolveRange(q);
  const rows = await prisma.sellerOrder.findMany({
    where: farmerWhere(farmerId, range),
    orderBy: { id: 'desc' },
    take: 5000,
    include: sellerInclude,
  });
  const csv = toCsv(
    [
      { key: 'date', label: 'Tanggal' },
      { key: 'invoiceNumber', label: 'Invoice' },
      { key: 'buyerName', label: 'Penerima' },
      { key: 'itemCount', label: 'Jumlah item' },
      { key: 'subtotal', label: 'Penjualan (Rp)' },
      { key: 'commission', label: 'Komisi (Rp)' },
      { key: 'net', label: 'Penghasilan bersih (Rp)' },
      { key: 'status', label: 'Status pesanan toko' },
    ],
    rows.map(toSaleRow).map((r) => ({ ...r, date: dateText(r.date) }))
  );
  return { csv, filename: `laporan-penjualan_${range.fromKey}_${range.toKey}.csv` };
}

// ---------------- ADMIN ----------------
async function adminSales(q) {
  const range = resolveRange(q);
  const orderWhere = { status: { in: PAID }, createdAt: { gte: range.start, lte: range.end } };

  const [agg, byFarmer, earned, pending] = await Promise.all([
    prisma.order.aggregate({
      where: orderWhere,
      _sum: { subtotal: true, shippingCost: true, totalAmount: true },
      _count: { _all: true },
    }),
    prisma.sellerOrder.groupBy({
      by: ['farmerId'],
      where: { status: { not: 'CANCELLED' }, order: orderWhere },
      _sum: { subtotal: true, commissionAmount: true, netAmount: true },
      _count: { _all: true },
      orderBy: { _sum: { subtotal: 'desc' } },
      take: 20,
    }),
    prisma.commission.aggregate({ where: { status: 'EARNED', sellerOrder: { order: orderWhere } }, _sum: { amount: true } }),
    prisma.commission.aggregate({ where: { status: 'PENDING', sellerOrder: { order: orderWhere } }, _sum: { amount: true } }),
  ]);

  const farmers = await prisma.farmerProfile.findMany({
    where: { id: { in: byFarmer.map((f) => f.farmerId) } },
    select: { id: true, farmName: true },
  });
  const nameOf = Object.fromEntries(farmers.map((f) => [f.id, f.farmName]));

  return {
    range: { from: range.fromKey, to: range.toKey },
    summary: {
      orders: agg._count._all,
      productSales: num(agg._sum.subtotal),
      shipping: num(agg._sum.shippingCost),
      gmv: num(agg._sum.totalAmount),
      commissionEarned: num(earned._sum.amount),
      commissionPending: num(pending._sum.amount),
    },
    farmers: byFarmer.map((f) => ({
      farmerId: f.farmerId,
      farmName: nameOf[f.farmerId] || '-',
      orders: f._count._all,
      sales: num(f._sum.subtotal),
      commission: num(f._sum.commissionAmount),
      net: num(f._sum.netAmount),
    })),
  };
}

async function adminOrdersCsv(q) {
  const range = resolveRange(q);
  const rows = await prisma.order.findMany({
    where: { status: { in: PAID }, createdAt: { gte: range.start, lte: range.end } },
    orderBy: { id: 'desc' },
    take: 5000,
    include: { buyer: { select: { name: true, email: true } }, payments: { orderBy: { id: 'desc' }, take: 1 } },
  });
  const csv = toCsv(
    [
      { key: 'date', label: 'Tanggal' },
      { key: 'invoiceNumber', label: 'Invoice' },
      { key: 'buyer', label: 'Pembeli' },
      { key: 'email', label: 'Email' },
      { key: 'status', label: 'Status pesanan' },
      { key: 'payment', label: 'Metode / status bayar' },
      { key: 'subtotal', label: 'Subtotal produk (Rp)' },
      { key: 'shipping', label: 'Ongkir (Rp)' },
      { key: 'total', label: 'Total (Rp)' },
    ],
    rows.map((o) => ({
      date: dateText(o.createdAt),
      invoiceNumber: o.invoiceNumber,
      buyer: o.buyer.name,
      email: o.buyer.email,
      status: o.status,
      payment: o.payments[0] ? `${o.payments[0].method} / ${o.payments[0].status}` : '-',
      subtotal: num(o.subtotal),
      shipping: num(o.shippingCost),
      total: num(o.totalAmount),
    }))
  );
  return { csv, filename: `laporan-transaksi_${range.fromKey}_${range.toKey}.csv` };
}

module.exports = { farmerSales, farmerSalesCsv, adminSales, adminOrdersCsv };
