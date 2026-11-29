export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface ResolvedLocation extends GeoPoint {
  address: string;
  displayName: string;
  city?: string;
  state?: string;
  country?: string;
  source: 'gps' | 'manual' | 'fallback';
}

export interface LivePlace {
  id: string;
  name: string;
  type: string;
  category: 'hospital' | 'clinic' | 'pharmacy' | 'ems';
  lat: number;
  lng: number;
  address: string;
  phone: string;
  open24x7: boolean;
  services: string[];
  languages: string[];
  beds: number;
  icuBeds: number;
  capability: number;
  hasDelivery: boolean;
  source: 'osm' | 'google' | 'demo';
}

import { API_BASE } from './api';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const OVERPASS = 'https://overpass-api.de/api/interpreter';

export function getCurrentPosition(options?: PositionOptions): Promise<GeolocationPosition> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.reject(new Error('Geolocation is not supported in this browser.'));
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options ?? {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  });
}

export function watchPosition(
  onSuccess: PositionCallback,
  onError?: PositionErrorCallback,
  options?: PositionOptions,
): number {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onError?.({ code: 2, message: 'Geolocation not supported', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    return -1;
  }
  return navigator.geolocation.watchPosition(onSuccess, onError, options ?? {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 0,
  });
}

export function clearWatch(id: number) {
  if (typeof navigator !== 'undefined' && navigator.geolocation && id >= 0) navigator.geolocation.clearWatch(id);
}

export async function reverseGeocode(lat: number, lng: number): Promise<ResolvedLocation> {
  const gmapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (gmapsKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${gmapsKey}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const result = data.results?.[0];
        if (result) {
          const comps = result.address_components || [];
          const pick = (type: string) => comps.find((c: any) => c.types?.includes(type))?.long_name;
          return {
            lat, lng,
            address: result.formatted_address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            displayName: [pick('sublocality') || pick('locality') || pick('administrative_area_level_2'), pick('administrative_area_level_1')].filter(Boolean).join(', ') || result.formatted_address,
            city: pick('locality') || pick('administrative_area_level_2'),
            state: pick('administrative_area_level_1'),
            country: pick('country'),
            source: 'gps',
          };
        }
      }
    } catch { /* fall through to Nominatim */ }
  }

  try {
    const url = `${NOMINATIM}/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Reverse geocode failed');
    const data = await res.json();
    const a = data.address || {};
    const city = a.city || a.town || a.village || a.hamlet || a.suburb || a.county;
    const state = a.state;
    const country = a.country;
    const short = [a.neighbourhood || a.suburb || a.road, city].filter(Boolean).join(', ');
    const displayName = [city, state].filter(Boolean).join(', ') || data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    return {
      lat, lng,
      address: short || data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      displayName,
      city, state, country,
      source: 'gps',
    };
  } catch {
    return {
      lat, lng,
      address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      displayName: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      source: 'gps',
    };
  }
}

function mapAmenity(tags: Record<string, string> = {}): { category: LivePlace['category']; type: string } | null {
  const amenity = (tags.amenity || '').toLowerCase();
  const healthcare = (tags.healthcare || '').toLowerCase();
  if (amenity === 'hospital' || healthcare === 'hospital') return { category: 'hospital', type: healthcare === 'hospital' ? 'Hospital' : 'Hospital' };
  if (amenity === 'clinic' || amenity === 'doctors' || ['clinic', 'centre', 'center', 'doctor', 'diagnostics'].includes(healthcare)) return { category: 'clinic', type: 'Clinic' };
  if (amenity === 'pharmacy' || healthcare === 'pharmacy') return { category: 'pharmacy', type: 'Pharmacy' };
  if (amenity === 'social_facility' && healthcare) return { category: 'clinic', type: 'Clinic' };
  return null;
}

function normalizePhone(tags: Record<string, string>): string {
  return tags.phone || tags['contact:phone'] || tags['phone:mobile'] || tags['contact:mobile'] || '';
}

function isOpen24x7(tags: Record<string, string>): boolean {
  const oh = (tags.opening_hours || '').toLowerCase();
  return oh.includes('24/7') || oh === '24 hours';
}

function inferServices(category: LivePlace['category'], tags: Record<string, string>): string[] {
  const services: string[] = [];
  if (category === 'hospital') services.push('Emergency care', 'General medicine');
  if (category === 'clinic') services.push('Consultation', 'Primary care');
  if (category === 'pharmacy') services.push('Prescription medicines', 'OTC medicines');
  if (tags.emergency === 'yes') services.push('Emergency');
  if (tags.healthcare_speciality) services.push(...tags.healthcare_speciality.split(/[;,]/).map((s) => s.trim()).filter(Boolean).slice(0, 3));
  return Array.from(new Set(services)).slice(0, 5);
}

export async function fetchNearbyPlaces(lat: number, lng: number, radiusM = 7000): Promise<LivePlace[]> {
  // Prefer PRAANA backend (cached Overpass, no browser CORS issues)
  try {
    const url = `${API_BASE}/api/v1/geo/nearby?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&radiusM=${Math.round(radiusM)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal }).finally(() => clearTimeout(timeout));
    if (res.ok) {
      const data = await res.json();
      const facilities = Array.isArray(data.facilities) ? data.facilities : [];
      if (facilities.length) return facilities.map((f: any) => ({
        id: String(f.id),
        name: f.name || 'Medical Facility',
        type: f.category === 'hospital' ? 'Hospital' : f.category === 'clinic' ? 'Clinic' : 'Pharmacy',
        category: f.category,
        lat: f.lat,
        lng: f.lng,
        address: f.address || 'Address unavailable',
        phone: f.phone || '',
        open24x7: /24\/7|24 hours/i.test(f.openingHours || ''),
        services: inferServices(f.category, {}),
        languages: [],
        beds: 0,
        icuBeds: 0,
        capability: f.category === 'hospital' ? 3 : 2,
        hasDelivery: f.category === 'pharmacy',
        source: 'osm' as const,
      }));
    }
  } catch { /* fall through */ }

  const gmapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (gmapsKey) {
    try { return await fetchNearbyGoogle(lat, lng, radiusM, gmapsKey); } catch { /* fallback */ }
  }
  return fetchNearbyOverpass(lat, lng, radiusM);
}

export async function fetchRoute(from: GeoPoint, to: GeoPoint): Promise<{ distanceKm: number; durationMin: number; geometry: any } | null> {
  try {
    const url = `${API_BASE}/api/v1/geo/route?fromLat=${from.lat}&fromLng=${from.lng}&toLat=${to.lat}&toLng=${to.lng}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

async function fetchNearbyGoogle(lat: number, lng: number, radiusM: number, key: string): Promise<LivePlace[]> {
  const types: Array<{ g: string; category: LivePlace['category']; type: string }> = [
    { g: 'hospital', category: 'hospital', type: 'Hospital' },
    { g: 'doctor', category: 'clinic', type: 'Clinic' },
    { g: 'pharmacy', category: 'pharmacy', type: 'Pharmacy' },
  ];
  const results: LivePlace[] = [];
  const seen = new Set<string>();
  for (const t of types) {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusM}&type=${t.g}&key=${key}`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const data = await res.json();
    for (const p of data.results || []) {
      const id = `g-${p.place_id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const plat = p.geometry?.location?.lat;
      const plng = p.geometry?.location?.lng;
      if (typeof plat !== 'number' || typeof plng !== 'number') continue;
      results.push({
        id,
        name: p.name || t.type,
        type: t.type,
        category: t.category,
        lat: plat,
        lng: plng,
        address: p.vicinity || p.formatted_address || 'Address unavailable',
        phone: '',
        open24x7: !!p.opening_hours?.open_now && (p.business_status === 'OPERATIONAL'),
        services: inferServices(t.category, {}),
        languages: [],
        beds: 0,
        icuBeds: 0,
        capability: t.category === 'hospital' ? 3 : 2,
        hasDelivery: t.category === 'pharmacy',
        source: 'google',
      });
    }
  }
  if (results.length === 0) throw new Error('No Google results');
  return results.slice(0, 40);
}

async function fetchNearbyOverpass(lat: number, lng: number, radiusM: number): Promise<LivePlace[]> {
  const query = `[out:json][timeout:25];(
    node["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
    way["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
    relation["amenity"~"hospital|clinic|pharmacy|doctors"](around:${radiusM},${lat},${lng});
    node["healthcare"~"hospital|clinic|centre|center|pharmacy"](around:${radiusM},${lat},${lng});
    way["healthcare"~"hospital|clinic|centre|center|pharmacy"](around:${radiusM},${lat},${lng});
  );out center tags 60;`;
  const res = await fetch(OVERPASS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error('Nearby search failed');
  const data = await res.json();
  const seen = new Set<string>();
  const out: LivePlace[] = [];
  for (const el of data.elements || []) {
    const tags: Record<string, string> = el.tags || {};
    const mapped = mapAmenity(tags);
    if (!mapped) continue;
    const plat = el.lat ?? el.center?.lat;
    const plng = el.lon ?? el.center?.lon;
    if (typeof plat !== 'number' || typeof plng !== 'number') continue;
    const name = tags.name || tags['name:en'] || mapped.type;
    const key = `${name.toLowerCase()}-${plat.toFixed(4)}-${plng.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const addrParts = [tags['addr:housenumber'], tags['addr:street'] || tags['addr:road'], tags['addr:suburb'] || tags['addr:neighbourhood'], tags['addr:city'] || tags['addr:town'] || tags['addr:village'], tags['addr:state']].filter(Boolean);
    out.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      type: mapped.type,
      category: mapped.category,
      lat: plat,
      lng: plng,
      address: addrParts.join(', ') || tags['addr:full'] || 'Address unavailable',
      phone: normalizePhone(tags),
      open24x7: isOpen24x7(tags),
      services: inferServices(mapped.category, tags),
      languages: [],
      beds: Number(tags.beds) || 0,
      icuBeds: 0,
      capability: mapped.category === 'hospital' ? 3 : mapped.category === 'ems' ? 3 : 2,
      hasDelivery: mapped.category === 'pharmacy',
      source: 'osm',
    });
  }
  return out.slice(0, 40);
}
