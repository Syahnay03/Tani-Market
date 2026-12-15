const prisma = require('../config/database');
const { parsePagination, buildMeta } = require('../utils/pagination');

const num = (v) => Number(v || 0);

async function summary() {
  const grouped = await prisma.commission.groupBy({ by: ['status'], _sum: { amount: true }, _count: { _all: true } });
  const out = { PENDING: { count: 0, amount: 0 }, EARNED: { count: 0, amount: 0 }, CANCELLED: { count: 0, amount: 0 } };
  grouped.forEach((g) => { out[g.status] = { count: g._count._all, amount: num(g._sum.amount) }; });
  return out;
}

async function list(q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = {};
  if (q.status) where.status = q.status;

  const [total, rows] = await Promise.all([
    prisma.commission.count({ where }),
    prisma.commission.findMany({
      where,
      orderBy: { id: 'desc' },
      skip,
      take: limit,
      include: {
        farmer: { select: { id: true, farmName: true } },
        sellerOrder: { select: { subtotal: true, order: { select: { invoiceNumber: true, createdAt: true } } } },
      },
    }),
  ]);

  return {
    items: rows.map((c) => ({
      id: c.id,
      invoiceNumber: c.sellerOrder.order.invoiceNumber,
      orderDate: c.sellerOrder.order.createdAt,
      farmName: c.farmer.farmName,
      base: num(c.sellerOrder.subtotal),
      rate: num(c.rate),
      amount: num(c.amount),
      status: c.status,
    })),
    meta: buildMeta(page, limit, total),
  };
}

module.exports = { summary, list };
