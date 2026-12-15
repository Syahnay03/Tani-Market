const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { parsePagination, buildMeta } = require('../utils/pagination');

const toDto = (n) => ({ id: n.id, title: n.title, message: n.message, isRead: n.isRead, createdAt: n.createdAt });

async function list(userId, q) {
  const { page, limit, skip } = parsePagination(q, 10);
  const where = { userId };
  if (q.unread === 'true') where.isRead = false;

  const [total, unread, rows] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
    prisma.notification.findMany({ where, orderBy: { id: 'desc' }, skip, take: limit }),
  ]);
  return { items: rows.map(toDto), unread, meta: buildMeta(page, limit, total) };
}

async function unreadCount(userId) {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

async function markRead(userId, id) {
  const res = await prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
  if (res.count !== 1) throw new AppError('Notifikasi tidak ditemukan', 404);
}

async function readAll(userId) {
  await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
}

module.exports = { list, unreadCount, markRead, readAll };
