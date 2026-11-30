import { env } from '../../../shared/config/env.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const CACHE_TTL_MS = 10 * 60 * 1000;
const STALE_TTL_MS = 60 * 60 * 1000; // serve stale up to 1h while refreshing
const DEFAULT_RADIUS_M = 3000;

type CacheEntry = { expiresAt: number; staleAt: number; data: MedicalPlace[] };
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<{ source: 'cache' | 'live' | 'stale-cache'; facilities: MedicalPlace[] }>>();

export interface MedicalPlace {
  id: string;
  name: string;
  category: 'hospital' | 'clinic' | 'pharmacy';
  lat: number;
  lng: number;
  address: string;
  phone: string;
  openingHours: string;
  distanceKm: number;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}
export function validLatLng(lat: number, lng: number) {
  return isFiniteNumber(lat) && isFiniteNumber(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}
function roundCoord(n: number) { return Math.round(n * 1000) / 1000; }
function key(lat: number, lng: number, radiusM: number) { return `${roundCoord(lat)}:${roundCoord(lng)}:${radiusM}`; }
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCached(k: string) {
  const entry = cache.get(k);
  if (!entry) return null;
  if (entry.staleAt <= Date.now()) { cache.delete(k); return null; }
  return { data: entry.data, fresh: entry.expiresAt > Date.now() };
}
function setCache(k: string, data: MedicalPlace[]) {
  const now = Date.now();
  cache.set(k, { expiresAt: now + CACHE_TTL_MS, staleAt: now + STALE_TTL_MS, data });
  if (cache.size > 800) {
    for (const [ck, v] of cache.entries()) if (v.staleAt <= now) cache.delete(ck);
  }
}

function normalizeCategory(tags: Record<string, string> = {}): MedicalPlace['category'] | null {
  const amenity = tags.amenity;
  if (amenity === 'hospital') return 'hospital';
  if (amenity === 'clinic' || amenity === 'doctors') return 'clinic';
  if (amenity === 'pharmacy') return 'pharmacy';
  return null;
}

async function fetchLiveNearby(lat: number, lng: number, radiusM: number): Promise<MedicalPlace[]> {
  const query = `
[out:json][timeout:12];
(
  node["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
  way["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
);
out center 40;`.trim();

  let lastError: unknown;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout));
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const json = await res.json() as any;
      const elements = Array.isArray(json.elements) ? json.elements : [];
      const dedup = new Map<string, MedicalPlace>();
      for (const el of elements) {
        const tags = (el.tags || {}) as Record<string, string>;
        const category = normalizeCategory(tags);
        if (!category) continue;
        const plat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
        const plng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
        if (!validLatLng(plat, plng)) continue;
        const name = tags.name || tags['name:en'] || `${category[0].toUpperCase()}${category.slice(1)}`;
        const address = [tags['addr:housenumber'], tags['addr:street'], tags['addr:city']].filter(Boolean).join(', ') || tags['addr:full'] || '';
        const id = `${el.type}/${el.id}`;
        if (!dedup.has(id)) dedup.set(id, {
          id, name, category, lat: plat, lng: plng, address,
          phone: tags.phone || tags['contact:phone'] || '',
          openingHours: tags.opening_hours || '',
          distanceKm: Number(haversineKm(lat, lng, plat, plng).toFixed(3)),
        });
      }
      return Array.from(dedup.values()).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 30);
    } catch (err) { lastError = err; }
  }
  throw lastError || new Error('Overpass request failed');
}

async function fetchNearbyGoogle(lat: number, lng: number, radiusM: number): Promise<MedicalPlace[]> {
  const apiKey = env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_MAPS_API_KEY not configured');

  const asyncPlaceQuery = async (includedTypes: string[]) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.formattedAddress,places.types,places.currentOpeningHours.openNow',
        },
        body: JSON.stringify({
          includedTypes,
          maxResultCount: 20,
          locationRestriction: {
            circle: { center: { latitude: lat, longitude: lng }, radius: radiusM },
          },
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Google Places ${res.status}`);
      const data = await res.json() as any;
      return Array.isArray(data.places) ? data.places : [];
    } finally { clearTimeout(timeout); }
  };

  // Query pharmacies/medical stores separately so they are never crowded out by hospitals.
  const [pharmacyPlaces, carePlaces] = await Promise.all([
    asyncPlaceQuery(['pharmacy', 'drugstore']).catch(() => [] as any[]),
    asyncPlaceQuery(['hospital', 'doctor']).catch(() => [] as any[]),
  ]);
  const places = [...pharmacyPlaces, ...carePlaces];
  const dedup = new Map<string, MedicalPlace>();
  for (const p of places) {
    const plat = p.location?.latitude;
    const plng = p.location?.longitude;
    if (!validLatLng(plat, plng)) continue;
    const types: string[] = Array.isArray(p.types) ? p.types : [];
    const category: MedicalPlace['category'] = types.includes('hospital') ? 'hospital'
      : (types.includes('pharmacy') || types.includes('drugstore') ? 'pharmacy' : 'clinic');
    const id = `g-${p.id || `${plat}-${plng}`}`;
    if (dedup.has(id)) continue;
    dedup.set(id, {
      id,
      name: p.displayName?.text || category,
      category,
      lat: plat,
      lng: plng,
      address: p.formattedAddress || '',
      phone: '',
      openingHours: p.currentOpeningHours?.openNow ? 'Open now' : '',
      distanceKm: Number(haversineKm(lat, lng, plat, plng).toFixed(3)),
    });
  }
  if (!dedup.size) throw new Error('No Google results');
  return Array.from(dedup.values()).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 40);
}

export async function fetchNearbyMedical(lat: number, lng: number, radiusM = DEFAULT_RADIUS_M): Promise<{ source: 'cache' | 'live' | 'stale-cache'; facilities: MedicalPlace[] }> {
  const k = key(lat, lng, radiusM);
  const cached = getCached(k);
  if (cached?.fresh) return { source: 'cache', facilities: cached.data };

  const existing = inflight.get(k);
  if (existing) return existing;

  const promise = (async () => {
    try {
      let facilities: MedicalPlace[];
      if (env.GOOGLE_MAPS_API_KEY) {
        try { facilities = await fetchNearbyGoogle(lat, lng, radiusM); }
        catch (googleErr) {
          console.error('Google Places failed, falling back to Overpass:', googleErr instanceof Error ? googleErr.message : googleErr);
          facilities = await fetchLiveNearby(lat, lng, radiusM);
        }
      } else {
        facilities = await fetchLiveNearby(lat, lng, radiusM);
      }
      setCache(k, facilities);
      return { source: 'live' as const, facilities };
    } catch (err) {
      const stale = getCached(k);
      if (stale) return { source: 'stale-cache' as const, facilities: stale.data };
      throw err;
    } finally {
      inflight.delete(k);
    }
  })();

  inflight.set(k, promise);
  if (cached && !cached.fresh) {
    void promise.catch(() => {});
    return { source: 'stale-cache', facilities: cached.data };
  }
  return promise;
}

export async function fetchRoute(fromLat: number, fromLng: number, toLat: number, toLng: number) {
  if (!validLatLng(fromLat, fromLng) || !validLatLng(toLat, toLng)) throw new Error('Invalid route coordinates');
  const url = `${OSRM_BASE}/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson&steps=false`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const r = await fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timeout));
  if (!r.ok) throw new Error(`OSRM ${r.status}`);
  const json = await r.json() as any;
  const route = json.routes?.[0];
  if (!route) throw new Error('No route found');
  return {
    distanceKm: Number((route.distance / 1000).toFixed(3)),
    durationMin: Number((route.duration / 60).toFixed(1)),
    geometry: route.geometry,
  };
}