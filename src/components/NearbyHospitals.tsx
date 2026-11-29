import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Clock,
  Crosshair,
  Languages,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Pill,
  Search,
  Siren,
  Star,
  Truck,
} from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { haversineKm } from '../data/facilities';
import { useLanguage } from '../i18n/LanguageContext';
import { API_BASE } from '../lib/api';
import { clearWatch, fetchNearbyPlaces, fetchRoute, getCurrentPosition, reverseGeocode, watchPosition, type LivePlace, type ResolvedLocation } from '../lib/location';
import type { Facility } from '../types';
import { LiveLocationMap } from './LiveLocationMap';

interface NearbyHospitalsProps {
  onRoute: (facility: Facility, distanceKm: number, etaMin: number) => void;
  onOpenMedicines: (facilityId?: string) => void;
}

type TypeFilter = 'all' | 'hospital' | 'clinic' | 'pharmacy' | 'ems' | 'open24x7';

const TYPE_STYLES: Record<string, { dot: string; chip: string }> = {
  Hospital: { dot: '#f87171', chip: 'bg-rose-500/15 text-[var(--color-critical)] border-rose-500/30' },
  Clinic: { dot: '#2dd4bf', chip: 'bg-teal-500/15 text-teal-300 border-teal-500/30' },
  Pharmacy: { dot: '#a78bfa', chip: 'bg-violet-500/15 text-[var(--color-violet)] border-violet-500/30' },
  'EMS Station': { dot: '#fb7185', chip: 'bg-rose-500/15 text-[var(--color-critical)] border-rose-500/30' },
};

function toFacility(p: LivePlace, distanceKm: number, etaMin: number): Facility & { distanceKm: number; etaMin: number; distanceFromHomeKm: number } {
  return {
    id: p.id,
    name: p.name,
    type: p.type as Facility['type'],
    category: p.category,
    context: 'urban',
    lat: p.lat,
    lng: p.lng,
    address: p.address,
    phone: p.phone || '—',
    beds: p.beds,
    icuBeds: p.icuBeds,
    open24x7: p.open24x7,
    capability: p.capability,
    services: p.services.length ? p.services : [p.category === 'pharmacy' ? 'Medicines' : 'Care'],
    languages: p.languages.length ? p.languages : ['Local'],
    hasDelivery: p.hasDelivery,
    distanceKm,
    etaMin,
    distanceFromHomeKm: distanceKm,
  };
}

export function NearbyHospitals({ onRoute, onOpenMedicines }: NearbyHospitalsProps) {
  const { t } = useLanguage();
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [location, setLocation] = useState<ResolvedLocation | null>(null);
  const [places, setPlaces] = useState<LivePlace[]>([]);
  const [loadingGps, setLoadingGps] = useState(false);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'capability'>('distance');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [routedId, setRoutedId] = useState<string | null>(null);
  const [routeGeometry, setRouteGeometry] = useState<any | null>(null);
  const [activeUsers, setActiveUsers] = useState(1);
  const watchIdRef = useRef<number>(-1);
  const socketRef = useRef<Socket | null>(null);
  const lastEmitRef = useRef(0);
  const lastMedicalRef = useRef<{ at: number; lat: number; lng: number } | null>(null);

  const loadMedical = async (lat: number, lng: number, force = false) => {
    const last = lastMedicalRef.current;
    const movedM = last ? haversineKm({ lat, lng }, { lat: last.lat, lng: last.lng }) * 1000 : Infinity;
    if (!force && last && Date.now() - last.at < 20000 && movedM < 200) return;
    lastMedicalRef.current = { at: Date.now(), lat, lng };
    setLoadingPlaces((prev) => prev || places.length === 0);
    try {
      const nearby = await fetchNearbyPlaces(lat, lng, 3000);
      setPlaces(nearby);
      if (nearby.length === 0) setError('No nearby hospitals, clinics, or pharmacies found in this area.');
    } catch (e) {
      if (places.length === 0) setError(e instanceof Error ? e.message : 'Could not load nearby facilities.');
    } finally {
      setLoadingPlaces(false);
    }
  };

  const applyPosition = async (gp: GeolocationPosition, isInitial: boolean) => {
    const lat = gp.coords.latitude;
    const lng = gp.coords.longitude;
    const next = { lat, lng };
    setPos(next);
    setLoadingGps(false);
    setError(null);
    if (isInitial) {
      reverseGeocode(lat, lng).then(setLocation).catch(() => {});
      void loadMedical(lat, lng, true);
    } else {
      void loadMedical(lat, lng, false);
    }
    const now = Date.now();
    if (now - lastEmitRef.current >= 1000) {
      lastEmitRef.current = now;
      socketRef.current?.emit('location:update', { lat, lng, heading: gp.coords.heading });
    }
  };

  const locate = () => {
    setLoadingGps(true);
    setError(null);
    if (watchIdRef.current >= 0) { clearWatch(watchIdRef.current); watchIdRef.current = -1; }

    getCurrentPosition({ enableHighAccuracy: false, maximumAge: 10000, timeout: 10000 })
      .then((p) => applyPosition(p, true))
      .catch((e) => {
        const msg = e instanceof GeolocationPositionError
          ? e.code === e.PERMISSION_DENIED ? 'Location permission denied. Please allow location access.'
            : e.code === e.TIMEOUT ? 'Location request timed out. Retrying with live GPS…'
            : 'Could not get your location.'
          : 'Could not get your location.';
        setError(msg);
      });

    watchIdRef.current = watchPosition(
      (p) => applyPosition(p, false),
      (e) => {
        const msg = e instanceof GeolocationPositionError
          ? e.code === e.PERMISSION_DENIED ? 'Location permission denied. Please allow location access.'
            : e.code === e.TIMEOUT ? 'GPS timeout. Retrying…'
            : 'GPS position unavailable.'
          : 'Unable to read your location.';
        setError(msg);
        setLoadingGps(false);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  };

  useEffect(() => {
    const socket = io(API_BASE, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('users:snapshot', (users: any[]) => setActiveUsers(Math.max(1, Array.isArray(users) ? users.length + 1 : 1)));
    socket.on('user:location', () => setActiveUsers((n) => Math.max(1, n)));
    socket.on('user:offline', () => setActiveUsers((n) => Math.max(1, n - 1)));
    locate();
    return () => {
      if (watchIdRef.current >= 0) clearWatch(watchIdRef.current);
      socket.close();
      socketRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const facilities = useMemo(() => {
    if (!pos) return [];
    return places
      .map((p) => {
        const distanceKm = haversineKm(pos, p);
        const speed = p.category === 'ems' ? 32 : 24;
        const etaMin = Math.max(3, Math.round((distanceKm / speed) * 60 + 3));
        return toFacility(p, distanceKm, etaMin);
      })
      .filter((f) => {
        if (typeFilter === 'open24x7') return f.open24x7;
        if (typeFilter === 'hospital') return f.category === 'hospital';
        if (typeFilter === 'clinic') return f.category === 'clinic';
        if (typeFilter === 'pharmacy') return f.category === 'pharmacy';
        if (typeFilter === 'ems') return f.category === 'ems';
        return true;
      })
      .filter((f) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return [f.name, f.address, f.type, f.category, ...f.services].join(' ').toLowerCase().includes(q);
      })
      .sort((a, b) => sortBy === 'distance' ? a.distanceKm - b.distanceKm : b.capability - a.capability || a.distanceKm - b.distanceKm);
  }, [pos, places, typeFilter, query, sortBy]);

  const selected = facilities.find((f) => f.id === selectedId) ?? facilities[0] ?? null;
  const nearest = facilities[0];
  const nearestHospital = facilities.find((f) => f.category === 'hospital');
  const nearestClinic = facilities.find((f) => f.category === 'clinic');
  const nearestPharmacy = facilities.find((f) => f.category === 'pharmacy');
  const open24x7 = facilities.filter((f) => f.open24x7).length;

  const handleRoute = async (f: Facility & { distanceKm: number; etaMin: number }) => {
    setRoutedId(f.id);
    onRoute(f, f.distanceKm, f.etaMin);
    if (pos) {
      const route = await fetchRoute(pos, { lat: f.lat, lng: f.lng });
      if (route?.geometry) setRouteGeometry(route.geometry);
    }
  };

  // Leaflet live map is rendered via LiveLocationMap.

  return (
    <section aria-label={t('nearby.title')} className="ds-panel flex flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary)]">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--color-text)] leading-tight tracking-tight">{t('nearby.title')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">{t('nearby.subtitle')}</p>
          </div>
        </div>
        <button
          onClick={locate}
          disabled={loadingGps || loadingPlaces}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] disabled:opacity-60 text-white text-sm font-semibold transition"
        >
          <LocateFixed className={`w-4 h-4 ${loadingGps ? 'animate-pulse' : ''}`} />
          {loadingGps ? 'Locating…' : pos ? t('nearby.refreshGps') : t('nearby.useLocation')}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--color-urgent)]/30 bg-[var(--color-urgent-soft)] px-4 py-3 text-sm text-[var(--color-text)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="col-span-2 ds-subpanel px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] min-w-0">
            <span className={`w-2 h-2 rounded-full shrink-0 ${pos ? 'bg-[var(--color-primary)] animate-pulse' : 'bg-[var(--color-text-subtle)]'}`} />
            <span className="truncate">
              {pos ? (location?.displayName || `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`) : 'Location not locked. Allow GPS to find nearby care.'}
            </span>
          </div>
          <div className="text-[10px] text-[var(--color-text-subtle)] mt-0.5 font-mono">
            {pos ? `GPS: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}` : 'Waiting for location…'}
            {location?.address ? ` • ${location.address}` : ''}
          </div>
        </div>
        <div className="ds-subpanel px-3 py-2">
          <div className="text-[10px] text-[var(--color-text-muted)]">{t('nearby.nearestHome')}</div>
          <div className="text-[11px] text-[var(--color-text)] mt-0.5"><span className="text-[var(--color-critical)] font-semibold">{t('nearby.hospital')}:</span> {nearestHospital ? `${nearestHospital.distanceKm.toFixed(2)} km` : '—'}</div>
          <div className="text-[11px] text-[var(--color-text)]"><span className="text-teal-300 font-semibold">{t('nearby.clinic')}:</span> {nearestClinic ? `${nearestClinic.distanceKm.toFixed(2)} km` : '—'}</div>
          <div className="text-[11px] text-[var(--color-text)]"><span className="text-[var(--color-violet)] font-semibold">{t('nearby.pharmacy')}:</span> {nearestPharmacy ? `${nearestPharmacy.distanceKm.toFixed(2)} km` : '—'}</div>
        </div>
        <div className="ds-subpanel px-3 py-2">
          <div className="text-[10px] text-[var(--color-text-muted)]">{t('nearby.network')}</div>
          <div className="text-sm font-bold text-[var(--color-info)]">{facilities.length} {t('nearby.locations')}</div>
          <div className="text-[10px] text-[var(--color-text-subtle)]">{open24x7} {t('nearby.open24')} • {t('nearby.nearest')} {nearest ? `${nearest.distanceKm.toFixed(1)} km` : '—'}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2">
          <div className="relative ds-subpanel rounded-2xl overflow-hidden">
            <LiveLocationMap
              userPos={pos}
              facilities={facilities.map((f) => ({ id: f.id, name: f.name, category: f.category, lat: f.lat, lng: f.lng, address: f.address, distanceKm: f.distanceKm }))}
              selectedId={selected?.id}
              onSelect={setSelectedId}
              routeGeometry={routeGeometry}
              height={320}
            />
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-white/95 border border-[var(--color-border)] text-[9px] text-[var(--color-text-subtle)]">
              Satellite hybrid • {activeUsers} active user{activeUsers !== 1 ? 's' : ''}
            </div>
          </div>

          {selected && (
            <div className="ds-subpanel p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[var(--color-text)] leading-tight">{selected.name}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">{selected.type} • {selected.address}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${(TYPE_STYLES[selected.type] || TYPE_STYLES.Hospital).chip}`}>{selected.distanceKm.toFixed(1)} km</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--color-text-muted)]">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-[var(--color-info)]" /> ~{selected.etaMin} min</span>
                {selected.category !== 'pharmacy' && <span className="flex items-center gap-1"><BedDouble className="w-3 h-3 text-[var(--color-primary)]" /> {selected.beds || '—'} {t('nearby.beds')}</span>}
                <span className="flex items-center gap-1"><Siren className="w-3 h-3 text-[var(--color-critical)]" />{selected.open24x7 ? '24×7' : 'Hours vary'}</span>
                {selected.languages.length > 0 && <span className="flex items-center gap-1"><Languages className="w-3 h-3 text-purple-400" />{selected.languages.slice(0, 2).join(', ')}</span>}
              </div>
              <div className="flex flex-wrap gap-1">{selected.services.slice(0, 4).map((s) => <span key={s} className="px-1.5 py-0.5 rounded bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-[10px] text-[var(--color-text-muted)]">{s}</span>)}</div>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {selected.category !== 'pharmacy' ? (
                  <button onClick={() => handleRoute(selected)} className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${routedId === selected.id ? 'bg-emerald-500/20 text-[var(--color-primary)] border border-emerald-500/40' : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-white'}`}>
                    {routedId === selected.id ? <><CheckCircle2 className="w-3.5 h-3.5" /> {t('nearby.routed')}</> : <><Navigation className="w-3.5 h-3.5" /> {t('nearby.routeHere')}</>}
                  </button>
                ) : (
                  <button onClick={() => onOpenMedicines(selected.id)} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-violet)] hover:opacity-90 text-white text-xs font-semibold transition"><Pill className="w-3.5 h-3.5" /> {t('nearby.openMeds')}</button>
                )}
                {selected.phone && selected.phone !== '—' ? (
                  <a href={`tel:${selected.phone.replace(/[^0-9+]/g, '')}`} className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface-soft)] hover:bg-[var(--color-surface-muted)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)] transition"><Phone className="w-3.5 h-3.5" /> {t('nearby.call')}</a>
                ) : null}
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface-soft)] hover:bg-[var(--color-surface-muted)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)] transition"><ArrowRight className="w-3.5 h-3.5" /> Directions</a>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--color-text-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('nearby.search')} aria-label={t('nearby.search')} className="w-full ds-subpanel pl-8 pr-3 py-1.5 text-xs text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none" />
            </div>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'distance' | 'capability')} aria-label="Sort facilities" className="ds-subpanel px-2 py-1.5 text-xs text-[var(--color-text)] focus:outline-none">
              <option value="distance">{t('nearby.sortNearest')}</option>
              <option value="capability">{t('nearby.sortCap')}</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([['all', t('nearby.all')], ['hospital', t('nearby.hospitals')], ['clinic', t('nearby.clinics')], ['pharmacy', t('nearby.pharmacies')], ['ems', t('nearby.ambulance')], ['open24x7', t('nearby.open247')]] as [TypeFilter, string][]).map(([key, label]) => (
              <button key={key} onClick={() => setTypeFilter(key)} className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${typeFilter === key ? 'bg-emerald-500/20 border-emerald-400 text-[var(--color-primary)]' : 'bg-white border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border-strong)]'}`}>{label}</button>
            ))}
          </div>

          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {loadingPlaces && <div className="text-center text-xs text-[var(--color-text-muted)] border border-dashed border-[var(--color-border)] rounded-xl p-8">Loading nearby facilities from map data…</div>}
            {!loadingPlaces && facilities.map((f) => {
              const isSelected = selected?.id === f.id;
              return (
                <button key={f.id} onClick={() => setSelectedId(f.id)} className={`w-full text-left p-3 rounded-xl border transition ${isSelected ? 'bg-[var(--color-surface-soft)]/90 border-emerald-500/50' : 'bg-white border-[var(--color-border)] hover:border-[var(--color-border-strong)]'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[var(--color-text)] truncate">{f.name}</span>
                        {f.open24x7 && <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-500/15 text-[var(--color-primary)] border border-emerald-500/30 text-[9px] font-bold">24×7</span>}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5 flex items-center gap-1"><MapPin className="w-3 h-3 shrink-0" /><span className="truncate">{f.address}</span></div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[var(--color-primary)]">{f.distanceKm.toFixed(2)} km</div>
                      <div className="text-[10px] text-[var(--color-text-subtle)]">~{f.etaMin} min</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded border font-semibold ${(TYPE_STYLES[f.type] || TYPE_STYLES.Hospital).chip}`}>{f.type}</span>
                    {f.category !== 'pharmacy' ? <span className="flex items-center gap-1 text-[var(--color-text-muted)]"><BedDouble className="w-3 h-3" /> {f.beds || '—'} {t('nearby.beds')}</span> : <span className="flex items-center gap-1 text-[var(--color-violet)]"><Pill className="w-3 h-3" /> {t('nearby.medsAvail')}</span>}
                    {f.hasDelivery && <span className="flex items-center gap-1 text-[var(--color-info)]"><Truck className="w-3 h-3" /> {t('nearby.delivery')}</span>}
                    <span className="flex items-center gap-1 text-[var(--color-text-muted)]"><Star className="w-3 h-3 text-[var(--color-urgent)]" />{Array.from({ length: 5 }).map((_, i) => <span key={i} className={`w-1 h-1 rounded-full ${i < f.capability ? 'bg-[var(--color-urgent)]' : 'bg-[var(--color-border-strong)]'}`} />)}</span>
                  </div>
                </button>
              );
            })}
            {!loadingPlaces && facilities.length === 0 && pos && <div className="text-center text-xs text-[var(--color-text-subtle)] border border-dashed border-[var(--color-border)] rounded-xl p-8">{t('nearby.noMatch')}</div>}
            {!pos && !loadingGps && <div className="text-center text-xs text-[var(--color-text-subtle)] border border-dashed border-[var(--color-border)] rounded-xl p-8">Allow location access to show real nearby hospitals, clinics, and pharmacies.</div>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-subtle)]">
        <Crosshair className="w-4 h-4" />
        <span>Distances are from your real GPS location. Live map uses Esri satellite + OSM labels; nearby places and routes use PRAANA backend (cached Overpass/OSRM) with free no-key services.</span>
      </div>
    </section>
  );
}