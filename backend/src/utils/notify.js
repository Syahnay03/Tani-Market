// Membuat notifikasi untuk beberapa pengguna sekaligus
exports.notifyUsers = async (db, userIds, title, message) => {
  const ids = [...new Set((userIds || []).filter(Boolean))];
  if (!ids.length) return;
  await db.notification.createMany({ data: ids.map((userId) => ({ userId, title, message })) });
};

exports.adminIds = async (db) => {
  const admins = await db.user.findMany({ where: { role: 'ADMIN', isActive: true }, select: { id: true } });
  return admins.map((a) => a.id);
};
