const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { num, mapsUrl } = require('../utils/geo');

const MAX_ADDRESSES = 10;

const toDto = (a) => ({
  id: a.id,
  label: a.label,
  recipientName: a.recipientName,
  phone: a.phone,
  street: a.street,
  city: a.city,
  province: a.province,
  postalCode: a.postalCode,
  latitude: num(a.latitude),
  longitude: num(a.longitude),
  hasPin: num(a.latitude) !== null && num(a.longitude) !== null,
  mapsUrl: mapsUrl(a.latitude, a.longitude),
  isDefault: a.isDefault,
});

const fields = (d) => ({
  label: d.label,
  recipientName: d.recipientName,
  phone: d.phone,
  street: d.street,
  city: d.city,
  province: d.province,
  postalCode: d.postalCode,
  latitude: d.latitude,
  longitude: d.longitude,
});

async function list(userId) {
  const items = await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { id: 'desc' }],
  });
  return items.map(toDto);
}

async function create(userId, data) {
  const count = await prisma.address.count({ where: { userId } });
  if (count >= MAX_ADDRESSES) throw new AppError(`Maksimal ${MAX_ADDRESSES} alamat tersimpan`, 422);

  const makeDefault = data.isDefault === true || count === 0;
  const created = await prisma.$transaction(async (tx) => {
    if (makeDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({ data: { userId, ...fields(data), isDefault: makeDefault } });
  });
  return toDto(created);
}

async function update(userId, id, data) {
  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError('Alamat tidak ditemukan', 404);

  const updated = await prisma.$transaction(async (tx) => {
    if (data.isDefault === true) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.update({
      where: { id },
      data: { ...fields(data), ...(data.isDefault === true ? { isDefault: true } : {}) },
    });
  });
  return toDto(updated);
}

async function setDefault(userId, id) {
  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError('Alamat tidak ditemukan', 404);

  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
    prisma.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  return list(userId);
}

async function remove(userId, id) {
  const existing = await prisma.address.findFirst({ where: { id, userId } });
  if (!existing) throw new AppError('Alamat tidak ditemukan', 404);

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id } });
    if (existing.isDefault) {
      const next = await tx.address.findFirst({ where: { userId }, orderBy: { id: 'desc' } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  return list(userId);
}

module.exports = { list, create, update, setDefault, remove };
