// Utilitas koordinat (titik peta)
const EARTH_RADIUS_KM = 6371.0088;

// Batas kasar wilayah Indonesia; menolak titik yang jelas salah (mis. 0,0 atau luar negeri)
const ID_BOUNDS = { latMin: -11.5, latMax: 6.5, lngMin: 94.0, lngMax: 141.5 };

const toRad = (d) => (d * Math.PI) / 180;

// Decimal Prisma / string / number -> number, atau null bila bukan angka valid
function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toPoint(lat, lng) {
  const la = num(lat);
  const lo = num(lng);
  if (la === null || lo === null) return null;
  if (la < -90 || la > 90 || lo < -180 || lo > 180) return null;
  return { lat: la, lng: lo };
}

function inIndonesia(p) {
  return Boolean(p) && p.lat >= ID_BOUNDS.latMin && p.lat <= ID_BOUNDS.latMax && p.lng >= ID_BOUNDS.lngMin && p.lng <= ID_BOUNDS.lngMax;
}

// Jarak garis lurus (km) dengan rumus haversine
function haversineKm(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const mapsUrl = (lat, lng) => {
  const p = toPoint(lat, lng);
  return p ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : null;
};

module.exports = { ID_BOUNDS, num, toPoint, inIndonesia, haversineKm, mapsUrl };
