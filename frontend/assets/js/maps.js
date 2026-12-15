/*
 * Peta OpenStreetMap (Leaflet) + pencarian alamat (Nominatim): pemilih titik lokasi.
 * Gratis, tanpa akun dan tanpa API key. Dipakai di form alamat pembeli dan profil toko petani.
 *
 * Aturan pemakaian server publik OSM: tile dan Nominatim hanya untuk pemakaian wajar,
 * Nominatim maks. 1 permintaan/detik dan tidak untuk pencarian sambil mengetik (karena itu ada tombol "Cari").
 */
const TCMaps = (() => {
  const LEAFLET_DIR = '/assets/vendor/leaflet/';
  const NOMINATIM = 'https://nominatim.openstreetmap.org';
  const DEFAULT_CENTER = { lat: 3.5952, lng: 98.6722 }; // Medan
  const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  let leafletPromise = null;

  const isNum = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
  const round7 = (n) => Math.round(Number(n) * 1e7) / 1e7;

  function loadLeaflet() {
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise((resolve, reject) => {
      if (window.L && window.L.map) { resolve(window.L); return; }
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = LEAFLET_DIR + 'leaflet.css';
      document.head.appendChild(css);
      const s = document.createElement('script');
      s.src = LEAFLET_DIR + 'leaflet.js';
      s.async = true;
      s.onload = () => resolve(window.L);
      s.onerror = () => reject(new Error('Gagal memuat peta.'));
      document.head.appendChild(s);
    }).catch((e) => { leafletPromise = null; throw e; });
    return leafletPromise;
  }

  // Throttle sederhana: Nominatim membatasi 1 permintaan per detik
  let lastCall = 0;
  async function nominatim(path, params) {
    const wait = Math.max(0, lastCall + 1100 - Date.now());
    lastCall = Date.now() + wait;
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const qs = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'id', ...params });
    const res = await fetch(NOMINATIM + path + '?' + qs.toString(), { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Layanan pencarian alamat sedang tidak tersedia');
    return res.json();
  }

  // Hasil Nominatim -> { formatted, city, province, postalCode }
  function parseNominatim(r) {
    if (!r) return null;
    const a = r.address || {};
    const street = [a.road || a.pedestrian || a.footway || '', a.house_number || ''].filter(Boolean).join(' ');
    const area = a.village || a.suburb || a.neighbourhood || a.city_district || '';
    const formatted = [street, area].filter(Boolean).join(', ') || String(r.display_name || '').replace(/,?\s*Indonesia$/, '');
    return {
      formatted,
      city: a.city || a.county || a.town || a.municipality || a.regency || '',
      province: a.state || a.province || '',
      postalCode: a.postcode || '',
    };
  }

  /**
   * @param {{initial?: {lat:number,lng:number}, onPick?: (r:{lat:number,lng:number,address:object|null})=>void}} opts
   * @returns {{el: HTMLElement, getPoint: ()=>({lat:number,lng:number}|null), setPoint: Function}}
   */
  function createPicker({ initial, onPick } = {}) {
    let point = initial && isNum(initial.lat) && isNum(initial.lng) ? { lat: Number(initial.lat), lng: Number(initial.lng) } : null;
    let L = null;
    let map = null;
    let marker = null;

    const status = h('div', { class: 'small text-muted' }, 'Memuat peta...');
    const searchIn = h('input', { class: 'form-control form-control-sm', placeholder: 'Cari alamat atau nama tempat, mis. "Jl. Gatot Subroto Medan"' });
    const searchBtn = h('button', { type: 'button', class: 'btn btn-sm btn-tc', onClick: () => search() }, 'Cari');
    const results = h('div', { class: 'list-group mb-2 d-none map-results' });
    const mapEl = h('div', { class: 'map-box' });
    const locBtn = h('button', { type: 'button', class: 'btn btn-sm btn-outline-tc', disabled: true, onClick: useMyLocation }, 'Gunakan lokasi saya');
    const manualToggle = h('button', { type: 'button', class: 'btn btn-sm btn-link p-0', onClick: () => manualBox.classList.toggle('d-none') }, 'Isi koordinat manual');
    const latIn = h('input', { class: 'form-control form-control-sm', inputmode: 'decimal', placeholder: 'Latitude, mis. 3.595200' });
    const lngIn = h('input', { class: 'form-control form-control-sm', inputmode: 'decimal', placeholder: 'Longitude, mis. 98.672200' });
    const manualBox = h('div', { class: 'row g-2 mt-1 d-none' },
      h('div', { class: 'col-6' }, latIn),
      h('div', { class: 'col-6' }, lngIn),
      h('div', { class: 'col-12 form-text' }, 'Cara cepat: di Google Maps atau aplikasi peta lain, tekan lama / klik kanan pada titik lalu salin angka koordinatnya.'));
    const el = h('div', { class: 'map-picker' },
      h('div', { class: 'd-flex gap-2 mb-2' }, searchIn, searchBtn),
      results, mapEl,
      h('div', { class: 'd-flex gap-3 align-items-center flex-wrap mt-2' }, locBtn, manualToggle),
      h('div', { class: 'mt-1' }, status), manualBox);

    function showPoint(p) {
      latIn.value = p ? String(round7(p.lat)) : '';
      lngIn.value = p ? String(round7(p.lng)) : '';
      status.className = 'small ' + (p ? 'text-success' : 'text-muted');
      status.textContent = p
        ? 'Titik lokasi dipilih: ' + round7(p.lat).toFixed(6) + ', ' + round7(p.lng).toFixed(6) + '. Geser pin bila perlu.'
        : 'Cari alamat, klik peta, atau geser pin untuk menandai lokasi.';
    }

    async function setPoint(p, { pan = false, zoom = 17, geocode = true } = {}) {
      point = { lat: round7(p.lat), lng: round7(p.lng) };
      showPoint(point);
      if (map) {
        if (marker) marker.setLatLng([point.lat, point.lng]);
        else marker = addMarker();
        if (pan) map.setView([point.lat, point.lng], zoom);
      }
      let address = null;
      if (geocode) {
        try {
          address = parseNominatim(await nominatim('/reverse', { lat: point.lat, lon: point.lng, zoom: 18 }));
        } catch (e) { /* alamat otomatis gagal: titik tetap tersimpan, pengguna isi alamat manual */ }
      }
      if (onPick) onPick({ lat: point.lat, lng: point.lng, address });
    }

    function addMarker() {
      const m = L.marker([point.lat, point.lng], { draggable: true, title: 'Geser untuk menyesuaikan lokasi' }).addTo(map);
      m.on('dragend', () => { const ll = m.getLatLng(); setPoint({ lat: ll.lat, lng: ll.lng }); });
      return m;
    }

    async function search() {
      const q = searchIn.value.trim();
      if (q.length < 3) { status.className = 'small text-danger'; status.textContent = 'Ketik minimal 3 huruf untuk mencari.'; return; }
      results.classList.add('d-none');
      results.textContent = '';
      status.className = 'small text-muted';
      status.textContent = 'Mencari...';
      try {
        const list = await nominatim('/search', { q, countrycodes: 'id', limit: 5 });
        if (!list.length) { status.className = 'small text-danger'; status.textContent = 'Alamat tidak ditemukan. Coba kata kunci lain atau klik langsung di peta.'; return; }
        showPoint(point);
        list.forEach((r) => {
          results.appendChild(h('button', {
            type: 'button',
            class: 'list-group-item list-group-item-action small',
            onClick: () => { results.classList.add('d-none'); setPoint({ lat: Number(r.lat), lng: Number(r.lon) }, { pan: true }); },
          }, r.display_name));
        });
        results.classList.remove('d-none');
      } catch (e) {
        status.className = 'small text-danger';
        status.textContent = e.message + '. Klik langsung di peta atau isi koordinat manual.';
      }
    }
    searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });

    function useMyLocation() {
      if (!navigator.geolocation) { status.className = 'small text-danger'; status.textContent = 'Peramban tidak mendukung lokasi perangkat.'; return; }
      status.className = 'small text-muted';
      status.textContent = 'Mencari lokasi Anda...';
      navigator.geolocation.getCurrentPosition(
        (pos) => setPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }, { pan: true }),
        (err) => {
          status.className = 'small text-danger';
          status.textContent = err.code === 1
            ? 'Izin lokasi ditolak. Cari alamat atau klik peta untuk menandai lokasi.'
            : 'Lokasi perangkat tidak dapat diambil (lokasi hanya tersedia lewat HTTPS atau localhost).';
        },
        { enableHighAccuracy: true, timeout: 12000 }
      );
    }

    function onManual() {
      if (!isNum(latIn.value) || !isNum(lngIn.value)) return;
      const lat = Number(latIn.value);
      const lng = Number(lngIn.value);
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
      setPoint({ lat, lng }, { pan: true });
    }
    latIn.addEventListener('change', onManual);
    lngIn.addEventListener('change', onManual);

    async function init() {
      try {
        L = await loadLeaflet();
        // imagePath saja: Leaflet menambahkan nama file bawaan (marker-icon.png, dst.) di belakangnya
        L.Icon.Default.mergeOptions({ imagePath: LEAFLET_DIR + 'images/' });
        const c = point || DEFAULT_CENTER;
        map = L.map(mapEl, { scrollWheelZoom: false }).setView([c.lat, c.lng], point ? 17 : 12);
        // referrerPolicy: OSM memblokir permintaan tile tanpa Referer (kebijakan penggunaan tile)
        L.tileLayer(TILE_URL, { maxZoom: 19, referrerPolicy: 'origin', attribution: '&copy; kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
        if (point) marker = addMarker();
        map.on('click', (e) => setPoint({ lat: e.latlng.lat, lng: e.latlng.lng }));
        map.on('focus', () => map.scrollWheelZoom.enable());
        map.on('blur', () => map.scrollWheelZoom.disable());
        locBtn.disabled = false;
        showPoint(point);
      } catch (err) {
        status.className = 'small text-danger';
        status.textContent = err.message + ' Anda tetap bisa mengisi koordinat manual.';
        mapEl.classList.add('d-none');
        manualBox.classList.remove('d-none');
      }
    }

    showPoint(point);
    status.textContent = 'Memuat peta...';
    init();

    return { el, getPoint: () => point, setPoint };
  }

  return { createPicker, parseNominatim, loadLeaflet };
})();
