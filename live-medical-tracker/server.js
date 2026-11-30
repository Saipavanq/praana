const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingTimeout: 20000,
});

const PORT = process.env.PORT || 3000;
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const CACHE_TTL_MS = 10 * 60 * 1000;
const RADIUS_M = 3000;

// Active users in memory only: socketId -> { id, lat, lng, heading, updatedAt }
const activeUsers = new Map();
// Cache key (rounded lat/lng) -> { expiresAt, data }
const overpassCache = new Map();

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function validLatLng(lat, lng) {
  return isFiniteNumber(lat) && isFiniteNumber(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function roundCoord(n) {
  return Math.round(n * 1000) / 1000; // ~110m cache bucket
}

function cacheKey(lat, lng, radiusM) {
  return `${roundCoord(lat)}:${roundCoord(lng)}:${radiusM}`;
}

function getCached(key) {
  const entry = overpassCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    overpassCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  overpassCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
  // simple opportunistic cleanup
  if (overpassCache.size > 500) {
    const now = Date.now();
    for (const [k, v] of overpassCache.entries()) if (v.expiresAt <= now) overpassCache.delete(k);
  }
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeCategory(tags = {}) {
  const amenity = tags.amenity;
  if (amenity === 'hospital') return 'hospital';
  if (amenity === 'clinic' || amenity === 'doctors') return 'clinic';
  if (amenity === 'pharmacy') return 'pharmacy';
  return null;
}

function normalizeFacility(element, userLat, userLng) {
  const tags = element.tags || {};
  const category = normalizeCategory(tags);
  if (!category) return null;
  const lat = isFiniteNumber(element.lat) ? element.lat : element.center?.lat;
  const lng = isFiniteNumber(element.lon) ? element.lon : element.center?.lon;
  if (!validLatLng(lat, lng)) return null;
  const name = tags.name || tags['name:en'] || `${category[0].toUpperCase()}${category.slice(1)}`;
  const address = [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']].filter(Boolean).join(', ');
  return {
    id: `${element.type}/${element.id}`,
    name,
    category,
    lat,
    lng,
    address: address || tags['addr:full'] || '',
    phone: tags.phone || tags['contact:phone'] || '',
    openingHours: tags.opening_hours || '',
    distanceKm: Number(haversineKm(userLat, userLng, lat, lng).toFixed(3)),
  };
}

async function fetchOverpass(lat, lng, radiusM = RADIUS_M) {
  const query = `
[out:json][timeout:25];
(
  node["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
  way["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
  relation["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
);
out center tags;`.trim();

  let lastError;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout));

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Overpass ${res.status}: ${text.slice(0, 120)}`);
      }
      const json = await res.json();
      const elements = Array.isArray(json.elements) ? json.elements : [];
      const dedup = new Map();
      for (const el of elements) {
        const facility = normalizeFacility(el, lat, lng);
        if (!facility) continue;
        if (!dedup.has(facility.id)) dedup.set(facility.id, facility);
      }
      return Array.from(dedup.values()).sort((a, b) => a.distanceKm - b.distanceKm);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Overpass request failed');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, activeUsers: activeUsers.size, cacheEntries: overpassCache.size });
});

app.get('/api/medical', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radiusM = Math.min(Math.max(Number(req.query.radiusM) || RADIUS_M, 500), 10000);

  if (!validLatLng(lat, lng)) {
    return res.status(400).json({ error: 'Invalid lat/lng query parameters.' });
  }

  const key = cacheKey(lat, lng, radiusM);
  const cached = getCached(key);
  if (cached) {
    return res.json({ source: 'cache', facilities: cached, cachedAt: new Date().toISOString() });
  }

  try {
    const facilities = await fetchOverpass(lat, lng, radiusM);
    setCache(key, facilities);
    return res.json({ source: 'live', facilities, cachedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Overpass error:', err.message);
    const stale = overpassCache.get(key)?.data;
    if (stale) return res.json({ source: 'stale-cache', facilities: stale, warning: 'Live Overpass request failed; serving cached data.' });
    return res.status(503).json({
      error: 'Unable to fetch nearby medical facilities right now. Please try again shortly.',
      detail: err.name === 'AbortError' ? 'Request timed out' : 'Upstream provider error',
    });
  }
});

app.get('/api/route', async (req, res) => {
  const fromLat = Number(req.query.fromLat);
  const fromLng = Number(req.query.fromLng);
  const toLat = Number(req.query.toLat);
  const toLng = Number(req.query.toLng);
  if (![fromLat, fromLng, toLat, toLng].every(isFiniteNumber) || !validLatLng(fromLat, fromLng) || !validLatLng(toLat, toLng)) {
    return res.status(400).json({ error: 'Invalid route coordinates.' });
  }

  const url = `${OSRM_BASE}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=false`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const r = await fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timeout));
    if (!r.ok) throw new Error(`OSRM ${r.status}`);
    const json = await r.json();
    const route = json.routes?.[0];
    if (!route) return res.status(404).json({ error: 'No route found.' });
    return res.json({
      distanceKm: Number((route.distance / 1000).toFixed(3)),
      durationMin: Number((route.duration / 60).toFixed(1)),
      geometry: route.geometry, // GeoJSON LineString
    });
  } catch (err) {
    console.error('OSRM error:', err.message);
    return res.status(503).json({ error: 'Unable to get directions right now.', detail: err.name === 'AbortError' ? 'Request timed out' : 'Upstream provider error' });
  }
});

io.on('connection', (socket) => {
  // Send current active users to the newly connected client
  socket.emit('users:snapshot', Array.from(activeUsers.values()));

  socket.on('location:update', (payload = {}) => {
    const lat = Number(payload.lat);
    const lng = Number(payload.lng);
    const heading = isFiniteNumber(Number(payload.heading)) ? Number(payload.heading) : null;
    if (!validLatLng(lat, lng)) return;

    const user = {
      id: socket.id,
      lat,
      lng,
      heading,
      updatedAt: Date.now(),
    };
    activeUsers.set(socket.id, user);
    socket.broadcast.emit('user:location', user);
    socket.emit('user:self', { id: socket.id });
  });

  socket.on('disconnect', () => {
    activeUsers.delete(socket.id);
    socket.broadcast.emit('user:offline', { id: socket.id });
  });
});

server.listen(PORT, () => {
  console.log(`Live medical tracker running at http://localhost:${PORT}`);
});
