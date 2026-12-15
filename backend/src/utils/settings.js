// Membaca pengaturan dari tabel site_settings dengan nilai bawaan
exports.PAYMENT_DEFAULTS = {
  payment_expiry_hours: 24,
  bank_name: 'Bank Contoh',
  bank_account_number: '0000000000',
  bank_account_name: 'TaniMarket (contoh)',
};

exports.getSettings = async (db, defaults) => {
  const rows = await db.siteSetting.findMany({ where: { key: { in: Object.keys(defaults) } } });
  const out = { ...defaults };
  for (const r of rows) {
    if (typeof defaults[r.key] === 'number') {
      const n = Number(r.value);
      if (Number.isFinite(n) && n > 0) out[r.key] = n;
    } else if (r.value) {
      out[r.key] = r.value;
    }
  }
  return out;
};
