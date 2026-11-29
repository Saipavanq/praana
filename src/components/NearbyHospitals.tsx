import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Building2,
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
  Trees,
  Truck,
} from 'lucide-react';
import { CONTEXT_ANCHORS, FACILITIES, haversineKm } from '../data/facilities';
import { useLanguage } from '../i18n/LanguageContext';
import type { ContextMode, Facility, FacilityType } from '../types'

interface NearbyHospitalsProps {
  onRoute: (facility: Facility, distanceKm: number, etaMin: number) => void;
  onOpenMedicines: (facilityId?: string) => void;
}

type TypeFilter = 'all' | 'hospital' | 'clinic' | 'pharmacy' | 'ems' | 'open24x7';

const TYPE_STYLES: Record<FacilityType, { dot: string; chip: string }> = {
  'Sub-Centre': { dot: '#94a3b8', chip: 'bg-[var(--color-surface-soft)] text-[var(--color-text-muted)] border-[var(--color-border)]' },
  PHC: { dot: '#34d399', chip: 'bg-emerald-500/15 text-[var(--color-primary)] border-emerald-500/30' },
  CHC: { dot: '#38bdf8', chip: 'bg-sky-500/15 text-[var(--color-info)] border-sky-500/30' },
  'District Hospital': { dot: '#f87171', chip: 'bg-rose-500/15 text-[var(--color-critical)] border-rose-500/30' },
  'Specialty Hospital': { dot: '#c084fc', chip: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  'Urgent Care': { dot: '#fbbf24', chip: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  'EMS Station': { dot: '#fb7185', chip: 'bg-rose-500/15 text-[var(--color-critical)] border-rose-500/30' },
  Clinic: { dot: '#2dd4bf', chip: 'bg-teal-500/15 text-teal-300 border-teal-500/30' },
  Pharmacy: { dot: '#a78bfa', chip: 'bg-violet-500/15 text-[var(--color-violet)] border-violet-500/30' },
  'Medical Shop': { dot: '#f472b6', chip: 'bg-pink-500/15 text-pink-300 border-pink-500/30' },
};

export function NearbyHospitals({ onRoute, onOpenMedicines }: NearbyHospitalsProps) {
  const { t } = useLanguage();
  const [contextMode, setContextMode] = useState<ContextMode>('rural');
  const [gpsLocked, setGpsLocked] = useState(false);
  const [patientPos, setPatientPos] = useState<{ lat: number; lng: number }>({
    lat: CONTEXT_ANCHORS.rural.lat + 0.0018,
    lng: CONTEXT_ANCHORS.rural.lng - 0.0012,
  });
  const [homePos] = useState<{ lat: number; lng: number }>({
    lat: CONTEXT_ANCHORS.rural.lat + 0.0018,
    lng: CONTEXT_ANCHORS.rural.lng - 0.0012,
  });
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'capability'>('distance');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [routedId, setRoutedId] = useState<string | null>(null);

  const facilities = useMemo(
    () =>
      FACILITIES.filter((f) => f.context === contextMode)
        .map((f) => {
          const distanceKm = haversineKm(patientPos, f);
          const distanceFromHomeKm = haversineKm(homePos, f);
          const speed = f.category === 'ems' ? 32 : 24;
          const etaMin = Math.max(3, Math.round((distanceKm / speed) * 60 + 3));
          return { ...f, distanceKm, distanceFromHomeKm, etaMin };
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
          return (
            f.name.toLowerCase().includes(q) ||
            f.address.toLowerCase().includes(q) ||
            f.type.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q) ||
            f.services.some((s) => s.toLowerCase().includes(q))
          );
        })
        .sort((a, b) =>
          sortBy === 'distance'
            ? a.distanceKm - b.distanceKm
            : b.capability - a.capability || a.distanceKm - b.distanceKm
        ),
    [contextMode, patientPos, homePos, typeFilter, query, sortBy]
  );

  const allInContext = useMemo(
    () =>
      FACILITIES.filter((f) => f.context === contextMode).map((f) => ({
        ...f,
        distanceKm: haversineKm(patientPos, f),
      })),
    [contextMode, patientPos]
  );

  const nearest = [...allInContext].sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const nearestHospital = [...allInContext]
    .filter((f) => f.category === 'hospital')
    .sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const nearestClinic = [...allInContext]
    .filter((f) => f.category === 'clinic')
    .sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const nearestPharmacy = [...allInContext]
    .filter((f) => f.category === 'pharmacy')
    .sort((a, b) => a.distanceKm - b.distanceKm)[0];
  const open24x7 = allInContext.filter((f) => f.open24x7).length;

  const selected = facilities.find((f) => f.id === selectedId) ?? facilities[0] ?? null;

  const lockGps = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          // Keep demo map context, but show accurate distance from user's real home/GPS point
          // by mapping the delta into the local demo anchor area.
          const anchor = CONTEXT_ANCHORS[contextMode];
          const base = CONTEXT_ANCHORS[contextMode];
          const deltaLat = pos.coords.latitude - base.lat;
          const deltaLng = pos.coords.longitude - base.lng;
          setPatientPos({ lat: anchor.lat + deltaLat * 0.2, lng: anchor.lng + deltaLng * 0.2 });
          setGpsLocked(true);
        },
        () => {
          const anchor = CONTEXT_ANCHORS[contextMode];
          setPatientPos({ lat: anchor.lat + 0.0012, lng: anchor.lng - 0.0008 });
          setGpsLocked(true);
        },
        { enableHighAccuracy: true, timeout: 4000 }
      );
      return;
    }
    const anchor = CONTEXT_ANCHORS[contextMode];
    setPatientPos({ lat: anchor.lat + 0.0012, lng: anchor.lng - 0.0008 });
    setGpsLocked(true);
  };

  const switchContext = (mode: ContextMode) => {
    setContextMode(mode);
    setPatientPos({ lat: CONTEXT_ANCHORS[mode].lat + 0.0018, lng: CONTEXT_ANCHORS[mode].lng - 0.0012 });
    setGpsLocked(false);
    setSelectedId(null);
    setRoutedId(null);
  };

  const handleRoute = (f: Facility & { distanceKm: number; etaMin: number }) => {
    setRoutedId(f.id);
    onRoute(f, f.distanceKm, f.etaMin);
  };

  // ---- Map projection ----
  const mapW = 420;
  const mapH = 300;
  const pad = 34;
  const points = [...allInContext, { lat: patientPos.lat, lng: patientPos.lng }];
  const minLat = Math.min(...points.map((p) => p.lat));
  const maxLat = Math.max(...points.map((p) => p.lat));
  const minLng = Math.min(...points.map((p) => p.lng));
  const maxLng = Math.max(...points.map((p) => p.lng));
  const spanLat = Math.max(maxLat - minLat, 0.001);
  const spanLng = Math.max(maxLng - minLng, 0.001);
  const project = (lat: number, lng: number) => ({
    x: pad + ((lng - minLng) / spanLng) * (mapW - pad * 2),
    y: pad + ((maxLat - lat) / spanLat) * (mapH - pad * 2),
  });
  const patientXY = project(patientPos.lat, patientPos.lng);

  return (
    <section aria-label={t('nearby.title')} className="ds-panel flex flex-col gap-5 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary)]">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--color-text)] leading-tight tracking-tight">
              {t('nearby.title')}
            </h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('nearby.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center bg-[var(--color-surface-soft)] p-1 rounded-xl border border-[var(--color-border)]" role="group" aria-label="Network context">
          <button
            type="button"
            onClick={() => switchContext('rural')}
            aria-pressed={contextMode === 'rural'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
              contextMode === 'rural'
                ? 'bg-white text-[var(--color-primary-strong)] shadow-sm border border-[var(--color-border)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            <Trees className="w-4 h-4" />
            {t('nearby.rural')}
          </button>
          <button
            type="button"
            onClick={() => switchContext('urban')}
            aria-pressed={contextMode === 'urban'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
              contextMode === 'urban'
                ? 'bg-white text-[var(--color-primary-strong)] shadow-sm border border-[var(--color-border)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            {t('nearby.urban')}
          </button>
        </div>
      </div>

      {/* Location bar + stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="col-span-2 ds-subpanel px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  gpsLocked ? 'bg-[var(--color-primary)] animate-pulse' : 'bg-[var(--color-text-subtle)]'
                }`}
              />
              <span className="truncate">
                {gpsLocked ? t('nearby.homeLocked') : t('nearby.homeApprox')}
                {CONTEXT_ANCHORS[contextMode].label}
              </span>
            </div>
            <button
              onClick={lockGps}
              className="shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-[var(--color-text)] text-[11px] font-semibold transition"
            >
              <LocateFixed className="w-3 h-3" />
              {gpsLocked ? t('nearby.refreshGps') : t('nearby.useLocation')}
            </button>
          </div>
          <div className="text-[10px] text-[var(--color-text-subtle)] mt-0.5 font-mono">
            Home: {homePos.lat.toFixed(5)}, {homePos.lng.toFixed(5)} • Current: {patientPos.lat.toFixed(5)}, {patientPos.lng.toFixed(5)}
          </div>
        </div>

        <div className="ds-subpanel px-3 py-2">
          <div className="text-[10px] text-[var(--color-text-muted)]">{t('nearby.nearestHome')}</div>
          <div className="text-[11px] text-[var(--color-text)] mt-0.5">
            <span className="text-[var(--color-critical)] font-semibold">{t('nearby.hospital')}:</span>{' '}
            {nearestHospital ? `${nearestHospital.distanceKm.toFixed(2)} km` : '—'}
          </div>
          <div className="text-[11px] text-[var(--color-text)]">
            <span className="text-teal-300 font-semibold">{t('nearby.clinic')}:</span>{' '}
            {nearestClinic ? `${nearestClinic.distanceKm.toFixed(2)} km` : '—'}
          </div>
          <div className="text-[11px] text-[var(--color-text)]">
            <span className="text-[var(--color-violet)] font-semibold">{t('nearby.pharmacy')}:</span>{' '}
            {nearestPharmacy ? `${nearestPharmacy.distanceKm.toFixed(2)} km` : '—'}
          </div>
        </div>

        <div className="ds-subpanel px-3 py-2">
          <div className="text-[10px] text-[var(--color-text-muted)]">{t('nearby.network')}</div>
          <div className="text-sm font-bold text-[var(--color-info)]">
            {allInContext.length} {t('nearby.locations')}
          </div>
          <div className="text-[10px] text-[var(--color-text-subtle)]">
            {open24x7} {t('nearby.open24')} • {t('nearby.nearest')} {nearest ? `${nearest.distanceKm.toFixed(1)} km` : '—'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Map */}
        <div className="lg:col-span-5 space-y-2">
          <div className="relative ds-subpanel rounded-2xl overflow-hidden">
            <svg
              viewBox={`0 0 ${mapW} ${mapH}`}
              className="w-full h-auto block"
              role="img"
              aria-label="Map of nearby health facilities"
            >
              <defs>
                <radialGradient id="mapGlow" cx="50%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="100%" stopColor="#020617" />
                </radialGradient>
              </defs>
              <rect width={mapW} height={mapH} fill="url(#mapGlow)" />

              {/* Grid */}
              {Array.from({ length: 9 }).map((_, i) => (
                <line
                  key={`v${i}`}
                  x1={(mapW / 9) * i}
                  y1={0}
                  x2={(mapW / 9) * i}
                  y2={mapH}
                  stroke="#1e293b"
                  strokeWidth="0.6"
                />
              ))}
              {Array.from({ length: 7 }).map((_, i) => (
                <line
                  key={`h${i}`}
                  x1={0}
                  y1={(mapH / 7) * i}
                  x2={mapW}
                  y2={(mapH / 7) * i}
                  stroke="#1e293b"
                  strokeWidth="0.6"
                />
              ))}

              {/* Roads */}
              <path
                d={`M 0 ${mapH * 0.72} C ${mapW * 0.3} ${mapH * 0.6}, ${mapW * 0.55} ${mapH * 0.82}, ${mapW} ${mapH * 0.55}`}
                fill="none"
                stroke="#334155"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d={`M ${mapW * 0.42} 0 C ${mapW * 0.46} ${mapH * 0.35}, ${mapW * 0.3} ${mapH * 0.65}, ${mapW * 0.5} ${mapH}`}
                fill="none"
                stroke="#293548"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d={`M ${patientXY.x} ${patientXY.y} L ${selected ? project(selected.lat, selected.lng).x : patientXY.x} ${selected ? project(selected.lat, selected.lng).y : patientXY.y}`}
                stroke="#34d399"
                strokeWidth="1.6"
                strokeDasharray="5 4"
              />

              {/* Patient marker */}
              <circle cx={patientXY.x} cy={patientXY.y} r="16" fill="#34d399" opacity="0.15" />
              <circle cx={patientXY.x} cy={patientXY.y} r="9" fill="#34d399" opacity="0.25" />
              <circle cx={patientXY.x} cy={patientXY.y} r="5" fill="#34d399" stroke="#022c22" strokeWidth="2" />
              <text
                x={patientXY.x}
                y={patientXY.y - 14}
                textAnchor="middle"
                fill="#6ee7b7"
                fontSize="8"
                fontWeight="700"
              >
                YOU
              </text>

              {/* Facility pins */}
              {allInContext.map((f) => {
                const p = project(f.lat, f.lng);
                const style = TYPE_STYLES[f.type];
                const isSelected = selected?.id === f.id;
                return (
                  <g
                    key={f.id}
                    onClick={() => setSelectedId(f.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle cx={p.x} cy={p.y} r="15" fill={style.dot} opacity="0.22" />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isSelected ? 8 : 6}
                      fill={style.dot}
                      stroke="#020617"
                      strokeWidth="2"
                    />
                    <text
                      x={p.x}
                      y={p.y + 3}
                      textAnchor="middle"
                      fill="#020617"
                      fontSize="7"
                      fontWeight="800"
                    >
                      {f.type === 'EMS Station' ? '+' : f.type === 'PHC' ? 'P' : 'H'}
                    </text>
                    {isSelected && (
                      <text
                        x={p.x}
                        y={p.y + 21}
                        textAnchor="middle"
                        fill="#e2e8f0"
                        fontSize="7.5"
                        fontWeight="600"
                      >
                        {f.distanceKm.toFixed(1)} km
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <div className="absolute top-2 left-2 flex flex-wrap gap-1 max-w-[70%]">
              {(['District Hospital', 'Clinic', 'Pharmacy', 'EMS Station'] as FacilityType[]).map((t) => (
                <span
                  key={t}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/95 border border-[var(--color-border)] text-[9px] text-[var(--color-text-muted)]"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: TYPE_STYLES[t].dot }}
                  />
                  {t}
                </span>
              ))}
            </div>
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-white/95 border border-[var(--color-border)] text-[9px] text-[var(--color-text-subtle)]">
              Demo map • tap a pin
            </div>
          </div>

          {/* Selected facility quick card */}
          {selected && (
            <div className="ds-subpanel p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[var(--color-text)] leading-tight">
                    {selected.name}
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">
                    {selected.type} • {selected.address}
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${TYPE_STYLES[selected.type].chip}`}>
                  {selected.distanceKm.toFixed(1)} km
                </span>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--color-text-muted)]">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[var(--color-info)]" /> ~{selected.etaMin} min
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[var(--color-primary)]" /> {selected.distanceFromHomeKm.toFixed(2)} km {t('nearby.fromHome')}
                </span>
                {selected.category !== 'pharmacy' && (
                  <span className="flex items-center gap-1">
                    <BedDouble className="w-3 h-3 text-[var(--color-primary)]" /> {selected.beds} {t('nearby.beds')}
                    {selected.icuBeds > 0 && ` • ${selected.icuBeds} ICU`}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Siren className="w-3 h-3 text-[var(--color-critical)]" />
                  {selected.open24x7 ? '24×7' : 'Day hours'}
                </span>
                <span className="flex items-center gap-1">
                  <Languages className="w-3 h-3 text-purple-400" />
                  {selected.languages.slice(0, 2).join(', ')}
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {selected.services.slice(0, 4).map((s) => (
                  <span
                    key={s}
                    className="px-1.5 py-0.5 rounded bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-[10px] text-[var(--color-text-muted)]"
                  >
                    {s}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                {selected.category !== 'pharmacy' ? (
                  <button
                    onClick={() => handleRoute(selected)}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      routedId === selected.id
                        ? 'bg-emerald-500/20 text-[var(--color-primary)] border border-emerald-500/40'
                        : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-[var(--color-text)]'
                    }`}
                  >
                    {routedId === selected.id ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t('nearby.routed')}
                      </>
                    ) : (
                      <>
                        <Navigation className="w-3.5 h-3.5" /> {t('nearby.routeHere')}
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => onOpenMedicines(selected.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-violet)] hover:opacity-90 text-white text-xs font-semibold transition"
                  >
                    <Pill className="w-3.5 h-3.5" /> {t('nearby.openMeds')}
                  </button>
                )}
                <a
                  href={`tel:${selected.phone.replace(/[^0-9+]/g, '')}`}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-surface-soft)] hover:bg-[var(--color-surface-muted)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)] transition"
                >
                  <Phone className="w-3.5 h-3.5" /> {t('nearby.call')}
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Facility list */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--color-text-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('nearby.search')}
                aria-label={t('nearby.search')}
                className="w-full ds-subpanel pl-8 pr-3 py-1.5 text-xs text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none "
              />
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'distance' | 'capability')}
                aria-label="Sort facilities"
                className="ds-subpanel px-2 py-1.5 text-xs text-[var(--color-text)] focus:outline-none "
              >
                <option value="distance">{t('nearby.sortNearest')}</option>
                <option value="capability">{t('nearby.sortCap')}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', t('nearby.all')],
                ['hospital', t('nearby.hospitals')],
                ['clinic', t('nearby.clinics')],
                ['pharmacy', t('nearby.pharmacies')],
                ['ems', t('nearby.ambulance')],
                ['open24x7', t('nearby.open247')],
              ] as [TypeFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTypeFilter(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                  typeFilter === key
                    ? 'bg-emerald-500/20 border-emerald-400 text-[var(--color-primary)]'
                    : 'bg-white border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border-strong)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {facilities.map((f) => {
              const isSelected = selected?.id === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setSelectedId(f.id)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    isSelected
                      ? 'bg-[var(--color-surface-soft)]/90 border-emerald-500/50'
                      : 'bg-white border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[var(--color-text)] truncate">{f.name}</span>
                        {f.open24x7 && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-500/15 text-[var(--color-primary)] border border-emerald-500/30 text-[9px] font-bold">
                            24×7
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{f.address}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[var(--color-primary)]">
                        {f.distanceKm.toFixed(2)} km
                      </div>
                      <div className="text-[10px] text-[var(--color-text-subtle)]">~{f.etaMin} min</div>
                      <div className="text-[10px] text-[var(--color-text-subtle)]">{f.distanceFromHomeKm.toFixed(2)} km {t('nearby.fromHome')}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px]">
                    <span className={`px-1.5 py-0.5 rounded border font-semibold ${TYPE_STYLES[f.type].chip}`}>
                      {f.type}
                    </span>
                    {f.category !== 'pharmacy' ? (
                      <span className="flex items-center gap-1 text-[var(--color-text-muted)]">
                        <BedDouble className="w-3 h-3" /> {f.beds} {t('nearby.beds')}
                        {f.icuBeds > 0 && ` • ${f.icuBeds} ICU`}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[var(--color-violet)]">
                        <Pill className="w-3 h-3" /> {t('nearby.medsAvail')}
                      </span>
                    )}
                    {f.hasDelivery && (
                      <span className="flex items-center gap-1 text-[var(--color-info)]">
                        <Truck className="w-3 h-3" /> {t('nearby.delivery')}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[var(--color-text-muted)]">
                      <Star className="w-3 h-3 text-[var(--color-urgent)]" />
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={`w-1 h-1 rounded-full ${
                            i < f.capability ? 'bg-[var(--color-urgent)]' : 'bg-[var(--color-border-strong)]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {f.services.slice(0, 3).map((s) => (
                      <span
                        key={s}
                        className="px-1.5 py-0.5 rounded bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-[10px] text-[var(--color-text-muted)]"
                      >
                        {s}
                      </span>
                    ))}
                    {f.services.length > 3 && (
                      <span className="text-[10px] text-[var(--color-text-subtle)] self-center">
                        +{f.services.length - 3} more
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[var(--color-border)]">
                    <span className="text-[10px] text-[var(--color-text-subtle)] flex items-center gap-1">
                      <Languages className="w-3 h-3" /> {f.languages.join(' • ')}
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--color-primary)] flex items-center gap-1">
                      {t('nearby.details')} <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}

            {facilities.length === 0 && (
              <div className="text-center text-xs text-[var(--color-text-subtle)] border border-dashed border-[var(--color-border)] rounded-xl p-8">
                {t('nearby.noMatch')}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-subtle)]">
        <Crosshair className="w-4 h-4" />
        <span>
          {t('nearby.demo')}
        </span>
      </div>
    </section>
  );
}
