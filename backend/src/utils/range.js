const AppError = require('./appError');
const { localDateKey, startOfLocalDay, endOfLocalDay, addDays } = require('./dates');

const MAX_DAYS = 366;

// Mengubah query ?from=YYYY-MM-DD&to=YYYY-MM-DD menjadi rentang UTC. Bawaan: 30 hari terakhir.
exports.resolveRange = ({ from, to } = {}) => {
  const toKey = to || localDateKey(new Date());
  const fromKey = from || addDays(toKey, -29);
  if (fromKey > toKey) throw new AppError('Tanggal awal tidak boleh setelah tanggal akhir', 422);

  const span = (startOfLocalDay(toKey) - startOfLocalDay(fromKey)) / 86400000 + 1;
  if (span > MAX_DAYS) throw new AppError(`Rentang maksimal ${MAX_DAYS} hari`, 422);

  return { fromKey, toKey, start: startOfLocalDay(fromKey), end: endOfLocalDay(toKey) };
};
