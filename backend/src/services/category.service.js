const prisma = require('../config/database');
const AppError = require('../utils/appError');
const slugify = require('../utils/slug');

const DUPLICATE_MSG = 'Nama kategori sudah dipakai (atau menghasilkan slug yang sama dengan kategori lain)';

function buildSlug(name) {
  const slug = slugify(name);
  if (!slug) throw new AppError('Nama kategori tidak valid', 422);
  return slug;
}

// Publik: hanya kategori aktif
async function listPublic() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, description: true },
  });
}

// Admin: semua kategori + jumlah produk
async function listAdmin() {
  const items = await prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
  return items.map(({ _count, ...c }) => ({ ...c, productCount: _count.products }));
}

async function create({ name, description, isActive }) {
  try {
    return await prisma.category.create({
      data: {
        name,
        slug: buildSlug(name),
        description: description || null,
        isActive: isActive === undefined ? true : isActive,
      },
    });
  } catch (err) {
    if (err.code === 'P2002') throw new AppError(DUPLICATE_MSG, 409);
    throw err;
  }
}

async function update(id, { name, description, isActive }) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new AppError('Kategori tidak ditemukan', 404);

  const data = {};
  if (name !== undefined) {
    data.name = name;
    data.slug = buildSlug(name);
  }
  if (description !== undefined) data.description = description || null;
  if (isActive !== undefined) data.isActive = isActive;

  try {
    return await prisma.category.update({ where: { id }, data });
  } catch (err) {
    if (err.code === 'P2002') throw new AppError(DUPLICATE_MSG, 409);
    throw err;
  }
}

async function remove(id) {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) throw new AppError('Kategori tidak ditemukan', 404);
  if (existing._count.products > 0) {
    throw new AppError(
      `Kategori masih dipakai ${existing._count.products} produk. Nonaktifkan kategori ini sebagai gantinya.`,
      409
    );
  }
  await prisma.category.delete({ where: { id } });
}

module.exports = { listPublic, listAdmin, create, update, remove };
