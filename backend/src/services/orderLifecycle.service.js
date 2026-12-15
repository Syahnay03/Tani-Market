const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { notifyUsers } = require('../utils/notify');

/**
 * Membatalkan pesanan yang belum dibayar (oleh pembeli atau karena kedaluwarsa):
 * stok dikembalikan + dicatat, pesanan toko dan komisi dibatalkan, percobaan
 * pembayaran yang masih menggantung ditutup. Semua dalam satu transaksi.
 */
async function cancelOrder(orderId, opts = {}) {
  const {
    actorUserId = null,
    reason = 'cancelled',
    paymentStatus = 'FAILED',
    buyerId = null,
    blockIfAwaitingVerification = false,
  } = opts;
  const label = reason === 'expired' ? 'Kedaluwarsa' : 'Pembatalan';

  await prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, ...(buyerId ? { buyerId } : {}) },
        include: { sellerOrders: { include: { items: true } } },
      });
      if (!order) throw new AppError('Pesanan tidak ditemukan', 404);

      if (blockIfAwaitingVerification) {
        const waiting = await tx.payment.count({ where: { orderId, status: 'WAITING_CONFIRMATION' } });
        if (waiting > 0) {
          throw new AppError('Pembayaran Anda sedang diverifikasi admin. Pesanan tidak dapat dibatalkan.', 409);
        }
      }

      // Kunci status secara atomik agar tidak bisa diproses dua kali
      const res = await tx.order.updateMany({
        where: { id: orderId, status: 'PENDING_PAYMENT' },
        data: { status: 'CANCELLED' },
      });
      if (res.count !== 1) throw new AppError('Pesanan hanya dapat dibatalkan saat menunggu pembayaran', 409);

      const items = order.sellerOrders.flatMap((so) => so.items).sort((a, b) => a.productId - b.productId);
      for (const it of items) {
        await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
        const p = await tx.product.findUnique({ where: { id: it.productId }, select: { stock: true } });
        await tx.inventoryLog.create({
          data: {
            productId: it.productId,
            type: 'CANCEL_RETURN',
            quantityChange: it.quantity,
            stockBefore: p.stock - it.quantity,
            stockAfter: p.stock,
            note: `${label} ${order.invoiceNumber}`,
            createdById: actorUserId,
          },
        });
      }

      await tx.sellerOrder.updateMany({ where: { orderId }, data: { status: 'CANCELLED' } });
      await tx.commission.updateMany({ where: { sellerOrder: { orderId } }, data: { status: 'CANCELLED' } });
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: paymentStatus } });

      const farmerIds = order.sellerOrders.map((so) => so.farmerId);
      const farmers = await tx.farmerProfile.findMany({ where: { id: { in: farmerIds } }, select: { userId: true } });
      await notifyUsers(
        tx,
        farmers.map((f) => f.userId),
        'Pesanan dibatalkan',
        reason === 'expired'
          ? `Pesanan ${order.invoiceNumber} dibatalkan otomatis karena pembayaran kedaluwarsa.`
          : `Pesanan ${order.invoiceNumber} dibatalkan oleh pembeli.`
      );
      if (reason === 'expired') {
        await notifyUsers(tx, [order.buyerId], 'Pesanan kedaluwarsa', `Pesanan ${order.invoiceNumber} dibatalkan karena batas waktu pembayaran terlewati.`);
      }
    },
    { timeout: 20000 }
  );
}

module.exports = { cancelOrder };
