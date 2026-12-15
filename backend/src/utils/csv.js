// Pembuat CSV sederhana. Sel teks yang diawali = + - @ diberi tanda ' agar tidak dieksekusi
// sebagai rumus oleh Excel (CSV injection). Diawali BOM agar Excel membaca UTF-8.
function cell(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\n\r;]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

exports.toCsv = (columns, rows) => {
  const head = columns.map((c) => cell(c.label)).join(',');
  const lines = rows.map((r) => columns.map((c) => cell(r[c.key])).join(','));
  return '\uFEFF' + [head, ...lines].join('\r\n');
};
