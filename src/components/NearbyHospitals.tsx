import { useEffect, useMemo, useState } from 'react';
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
import { haversineKm } from '../data/facilities';
import { useLanguage } from '../i18n/LanguageContext';
import { fetchNearbyPlaces, getCurrentPosition, reverseGeocode, type LivePlace, type ResolvedLocation } from '../lib/location';
import type { Facility } from '../types';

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

  const locate = async () => {
    setLoadingGps(true);
    setError(null);
    try {
      const gp = await getCurrentPosition();
      const lat = gp.coords.latitude;
      const lng = gp.coords.longitude;
      setPos({ lat, lng });
      const resolved = await reverseGeocode(lat, lng);
      setLocation(resolved);
      setLoadingPlaces(true);
      try {
        const nearby = await fetchNearbyPlaces(lat, lng, 8000);
        setPlaces(nearby);
        if (nearby.length === 0) setError('No nearby facilities found in map data for this area. Try again or broaden search.');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load nearby facilities.');
      } finally {
        setLoadingPlaces(false);
      }
    } catch (e) {
      const msg = e instanceof GeolocationPositionError
        ? e.code === e.PERMISSION_DENIED
          ? 'Location permission denied. Please allow location access to find nearby care.'
          : e.code === e.TIMEOUT
            ? 'Location request timed out. Please retry.'
            : 'Could not get your location.'
        : e instanceof Error ? e.message : 'Could not get your location.';
      setError(msg);
    } finally {
      setLoadingGps(false);
    }
  };

  useEffect(() => { locate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  const handleRoute = (f: Facility & { distanceKm: number; etaMin: number }) => {
    setRoutedId(f.id);
    onRoute(f, f.distanceKm, f.etaMin);
  };

  // Map projection
  const mapW = 420; const mapH = 300; const pad = 34;
  const allPoints = [...facilities.map((f) => ({ lat: f.lat, lng: f.lng })), ...(pos ? [pos] : [])];
  const minLat = Math.min(...allPoints.map((p) => p.lat), pos?.lat ?? 0);
  const maxLat = Math.max(...allPoints.map((p) => p.lat), pos?.lat ?? 0);
  const minLng = Math.min(...allPoints.map((p) => p.lng), pos?.lng ?? 0);
  const maxLng = Math.max(...allPoints.map((p) => p.lng), pos?.lng ?? 0);
  const spanLat = Math.max(maxLat - minLat, 0.005);
  const spanLng = Math.max(maxLng - minLng, 0.005);
  const project = (lat: number, lng: number) => ({
    x: pad + ((lng - minLng) / spanLng) * (mapW - pad * 2),
    y: pad + ((maxLat - lat) / spanLat) * (mapH - pad * 2),
  });
  const patientXY = pos ? project(pos.lat, pos.lng) : { x: mapW / 2, y: mapH / 2 };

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
            <svg viewBox={`0 0 ${mapW} ${mapH}`} className="w-full h-auto block" role="img" aria-label="Map of nearby health facilities">
              <defs><radialGradient id="mapGlow" cx="50%" cy="50%" r="60%"><stop offset="0%" stopColor="#0f172a" /><stop offset="100%" stopColor="#020617" /></radialGradient></defs>
              <rect width={mapW} height={mapH} fill="url(#mapGlow)" />
              {Array.from({ length: 9 }).map((_, i) => <line key={`v${i}`} x1={(mapW / 9) * i} y1={0} x2={(mapW / 9) * i} y2={mapH} stroke="#1e293b" strokeWidth="0.6" />)}
              {Array.from({ length: 7 }).map((_, i) => <line key={`h${i}`} x1={0} y1={(mapH / 7) * i} x2={mapW} y2={(mapH / 7) * i} stroke="#1e293b" strokeWidth="0.6" />)}
              {selected && pos && <path d={`M ${patientXY.x} ${patientXY.y} L ${project(selected.lat, selected.lng).x} ${project(selected.lat, selected.lng).y}`} stroke="#34d399" strokeWidth="1.6" strokeDasharray="5 4" />}
              {pos && <>
                <circle cx={patientXY.x} cy={patientXY.y} r="16" fill="#34d399" opacity="0.15" />
                <circle cx={patientXY.x} cy={patientXY.y} r="9" fill="#34d399" opacity="0.25" />
                <circle cx={patientXY.x} cy={patientXY.y} r="5" fill="#34d399" stroke="#022c22" strokeWidth="2" />
                <text x={patientXY.x} y={patientXY.y - 14} textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="700">YOU</text>
              </>}
              {facilities.map((f) => {
                const p = project(f.lat, f.lng);
                const style = TYPE_STYLES[f.type] || TYPE_STYLES.Hospital;
                const isSelected = selected?.id === f.id;
                return (
                  <g key={f.id} onClick={() => setSelectedId(f.id)} className="cursor-pointer">
                    {isSelected && <circle cx={p.x} cy={p.y} r="15" fill={style.dot} opacity="0.22" />}
                    <circle cx={p.x} cy={p.y} r={isSelected ? 8 : 6} fill={style.dot} stroke="#020617" strokeWidth="2" />
                    <text x={p.x} y={p.y + 3} textAnchor="middle" fill="#020617" fontSize="7" fontWeight="800">{f.category === 'pharmacy' ? 'Rx' : f.category === 'clinic' ? 'C' : 'H'}</text>
                    {isSelected && <text x={p.x} y={p.y + 21} textAnchor="middle" fill="#e2e8f0" fontSize="7.5" fontWeight="600">{f.distanceKm.toFixed(1)} km</text>}
                  </g>
                );
              })}
            </svg>
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-white/95 border border-[var(--color-border)] text-[9px] text-[var(--color-text-subtle)]">
              {places[0]?.source === 'google' ? 'Google Places' : places.length ? 'OpenStreetMap data' : 'Waiting for location'}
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
        <span>Distances are calculated from your real GPS location. Places are loaded from {places[0]?.source === 'google' ? 'Google Maps' : 'OpenStreetMap'}; set `VITE_GOOGLE_MAPS_API_KEY` for Google Places/geocoding.</span>
      </div>
    </section>
  );
}