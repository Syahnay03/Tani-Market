// Utilitas tanggal berbasis zona waktu lokal (bawaan WIB = UTC+7, atur lewat APP_UTC_OFFSET_HOURS)
const HOUR = 3600 * 1000;

const offsetHours = () => {
  const n = Number(process.env.APP_UTC_OFFSET_HOURS);
  return Number.isFinite(n) ? n : 7;
};

// 'YYYY-MM-DD' (hari lokal) dari sebuah Date
const localDateKey = (date) => new Date(date.getTime() + offsetHours() * HOUR).toISOString().slice(0, 10);

// Awal hari lokal (00:00) untuk key 'YYYY-MM-DD', dalam bentuk Date UTC
const startOfLocalDay = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) - offsetHours() * HOUR);
};

const endOfLocalDay = (key) => new Date(startOfLocalDay(key).getTime() + 24 * HOUR - 1);

const addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

// Daftar key hari lokal untuk N hari terakhir (termasuk hari ini), berurutan naik
const lastDaysKeys = (days) => {
  const today = localDateKey(new Date());
  const keys = [];
  for (let i = days - 1; i >= 0; i -= 1) keys.push(addDays(today, -i));
  return keys;
};

module.exports = { offsetHours, localDateKey, startOfLocalDay, endOfLocalDay, addDays, lastDaysKeys };
