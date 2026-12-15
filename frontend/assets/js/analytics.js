/* Helper grafik (Chart.js), unduh file, dan rentang tanggal */
const AX = { charts: {} };

function moneyShort(n) {
  return new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

function dayLabel(key) {
  const parts = key.split('-');
  return parts[2] + '/' + parts[1];
}

// Tanggal lokal browser dalam format YYYY-MM-DD
function localDateString(d) {
  return d.toLocaleDateString('en-CA');
}

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return { from: localDateString(from), to: localDateString(to) };
}

function chartsReady(canvas) {
  if (typeof Chart !== 'undefined') return true;
  const box = canvas.parentElement;
  box.textContent = '';
  box.appendChild(h('div', { class: 'text-muted small text-center py-5' }, 'Grafik tidak dapat dimuat. Chart.js membutuhkan koneksi internet.'));
  return false;
}

function drawSalesChart(canvasId, chart, revenueLabel) {
  const canvas = byId(canvasId);
  if (!canvas || !chartsReady(canvas)) return;
  if (AX.charts[canvasId]) AX.charts[canvasId].destroy();

  AX.charts[canvasId] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: chart.labels.map(dayLabel),
      datasets: [
        { type: 'bar', label: revenueLabel, data: chart.revenue, backgroundColor: 'rgba(22,163,74,.55)', borderColor: '#16A34A', borderWidth: 1, yAxisID: 'y' },
        { type: 'line', label: 'Jumlah pesanan', data: chart.orders, borderColor: '#F59E0B', backgroundColor: '#F59E0B', tension: 0.3, yAxisID: 'y1' },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { beginAtZero: true, ticks: { callback: (v) => 'Rp' + moneyShort(v) } },
        y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { precision: 0 } },
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (c) => (c.dataset.yAxisID === 'y' ? c.dataset.label + ': ' + formatRupiah(c.parsed.y) : c.dataset.label + ': ' + c.parsed.y),
          },
        },
      },
    },
  });
}

function drawDoughnut(canvasId, labels, data, colors) {
  const canvas = byId(canvasId);
  if (!canvas || !chartsReady(canvas)) return;
  if (AX.charts[canvasId]) AX.charts[canvasId].destroy();
  AX.charts[canvasId] = new Chart(canvas, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
  });
}

// Unduh file terlindungi (mis. CSV) dengan token
async function downloadFile(path, filename) {
  const blob = await apiBlob(path);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Tile angka ringkas (opsional tautan)
function statTile(label, value, href, cols) {
  return h('div', { class: cols || 'col-6 col-md-3' },
    h(href ? 'a' : 'div', { class: 'stat' + (href ? ' todo' : ''), href },
      h('div', { class: 'num' }, String(value)),
      h('div', { class: 'small text-muted' }, label)));
}

function topProductsRows(tbody, items) {
  tbody.textContent = '';
  if (!items.length) {
    tbody.appendChild(h('tr', {}, h('td', { colspan: 3, class: 'text-center text-muted py-3' }, 'Belum ada penjualan')));
    return;
  }
  items.forEach((p, i) => {
    tbody.appendChild(h('tr', {},
      h('td', {}, (i + 1) + '. ' + p.name),
      h('td', { class: 'text-end' }, String(p.quantity)),
      h('td', { class: 'text-end' }, formatRupiah(p.revenue))));
  });
}
