const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const service = require('../services/notification.service');

exports.list = asyncHandler(async (req, res) => {
  const { items, unread, meta } = await service.list(req.user.id, req.query);
  success(res, { notifications: items, unread }, 'Notifikasi', 200, meta);
});

exports.unreadCount = asyncHandler(async (req, res) => {
  success(res, { unread: await service.unreadCount(req.user.id) }, 'Jumlah notifikasi belum dibaca');
});

exports.markRead = asyncHandler(async (req, res) => {
  await service.markRead(req.user.id, parseInt(req.params.id, 10));
  success(res, null, 'Notifikasi ditandai dibaca');
});

exports.readAll = asyncHandler(async (req, res) => {
  await service.readAll(req.user.id);
  success(res, null, 'Semua notifikasi ditandai dibaca');
});
