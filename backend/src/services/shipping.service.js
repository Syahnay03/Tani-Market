/**
 * Ongkos kirim berdasarkan jarak titik peta toko -> alamat pembeli.
 *
 * Jarak = garis lurus (haversine) x faktor jalan (bawaan 1,3) sebagai perkiraan jarak tempuh.
 * Tarif  = tarif dasar (mencakup N km pertama) + tarif per km untuk sisa jarak (dibulatkan ke atas),
 *          lalu dibulatkan ke atas ke kelipatan Rp500.
 * Bila lokasi toko belum ditandai, dipakai tarif flat cadangan (shipping_flat_per_seller).
 */
const { toPoint, haversineKm } = require('../utils/geo');

const DEFAULTS = {
  shipping_flat_per_seller: 10000,
  shipping_base_fee: 8000,
  shipping_base_km: 3,
  shipping_per_km: 2000,
  shipping_max_km: 100,
  shipping_road_factor: 1.3,
};

const ROUND_TO = 500;

async function loadConfig(db) {
  const rows = await db.siteSetting.findMany({ where: { key: { in: Object.keys(DEFAULTS) } } });
  const stored = Object.fromEntries(rows.map((r) => [r.key, Number(r.value)]));
  const pick = (k) => (Number.isFinite(stored[k]) ? stored[k] : DEFAULTS[k]);
  return {
    flatPerSeller: pick('shipping_flat_per_seller'),
    baseFee: pick('shipping_base_fee'),
    baseKm: pick('shipping_base_km'),
    perKm: pick('shipping_per_km'),
    maxKm: pick('shipping_max_km'),
    roadFactor: Math.max(1, pick('shipping_road_factor')),
  };
}

const roundUp = (n, step) => Math.ceil(n / step) * step;

/**
 * @param {{lat:number,lng:number}|null} from titik toko
 * @param {{lat:number,lng:number}|null} to titik alamat pembeli
 * @returns {{basis:'DISTANCE'|'FLAT', distanceKm:number|null, straightKm:number|null, cost:number, deliverable:boolean, note:string|null}}
 */
function quote(from, to, cfg) {
  const a = from && toPoint(from.lat, from.lng);
  const b = to && toPoint(to.lat, to.lng);

  if (!a || !b) {
    return {
      basis: 'FLAT',
      distanceKm: null,
      straightKm: null,
      cost: cfg.flatPerSeller,
      deliverable: true,
      note: !a ? 'Lokasi toko belum ditandai di peta, memakai tarif flat.' : 'Titik lokasi alamat belum ditandai.',
    };
  }

  const straightKm = haversineKm(a, b);
  const distanceKm = Math.round(straightKm * cfg.roadFactor * 10) / 10;

  if (distanceKm > cfg.maxKm) {
    return {
      basis: 'DISTANCE',
      distanceKm,
      straightKm: Math.round(straightKm * 10) / 10,
      cost: 0,
      deliverable: false,
      note: `Jarak ${distanceKm} km melebihi batas pengiriman ${cfg.maxKm} km.`,
    };
  }

  const extraKm = Math.max(0, distanceKm - cfg.baseKm);
  const raw = cfg.baseFee + Math.ceil(extraKm) * cfg.perKm;
  return {
    basis: 'DISTANCE',
    distanceKm,
    straightKm: Math.round(straightKm * 10) / 10,
    cost: raw <= 0 ? 0 : roundUp(raw, ROUND_TO),
    deliverable: true,
    note: null,
  };
}

module.exports = { DEFAULTS, loadConfig, quote };
