import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  Minus,
  Package,
  Pill,
  Plus,
  Search,
  ShoppingCart,
  Store,
  Truck,
} from 'lucide-react';
import { haversineKm } from '../data/facilities';
import { MEDICINES } from '../data/medicines';
import type { CartItem, ContextMode, Facility, MedicineOrder } from '../types';
import { fetchNearbyPlaces, getCurrentPosition, type LivePlace } from '../lib/location';

interface MedicineAccessProps {
  facilities: Facility[];
  patientPos: { lat: number; lng: number } | null;
  contextMode: ContextMode;
  patientName: string;
  onOrderPlaced: (order: MedicineOrder) => void;
  orders: MedicineOrder[];
  initialPharmacyId?: string | null;
  onLocationChange?: (pos: { lat: number; lng: number }) => void;
}

export function MedicineAccess({
  facilities,
  patientPos,
  contextMode,
  patientName,
  onOrderPlaced,
  orders,
  initialPharmacyId,
  onLocationChange,
}: MedicineAccessProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(
    initialPharmacyId ?? null
  );
  const [deliveryMode, setDeliveryMode] = useState<'Pickup' | 'Home Delivery'>('Pickup');
  const [livePharmacies, setLivePharmacies] = useState<LivePlace[]>([]);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(patientPos);
  const [locStatus, setLocStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [locError, setLocError] = useState<string | null>(null);

  useEffect(() => { if (patientPos) setLoc(patientPos); }, [patientPos]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let p = loc;
      if (!p) {
        setLocStatus('loading');
        try {
          const gp = await getCurrentPosition();
          p = { lat: gp.coords.latitude, lng: gp.coords.longitude };
          if (!cancelled) { setLoc(p); onLocationChange?.(p); }
        } catch (e) {
          if (!cancelled) {
            setLocStatus('error');
            setLocError(e instanceof GeolocationPositionError && e.code === e.PERMISSION_DENIED
              ? 'Location permission denied. Allow GPS to see nearby medical stores.'
              : 'Could not get your location. Showing sample stores; allow GPS for accurate distances.');
          }
          return;
        }
      }
      if (!p || cancelled) return;
      setLocStatus('loading');
      setLocError(null);
      try {
        const places = await fetchNearbyPlaces(p.lat, p.lng, 10000);
        if (!cancelled) {
          setLivePharmacies(places.filter((x) => x.category === 'pharmacy' || x.category === 'clinic' && /medical|pharma|drug|medicine/i.test(x.name)));
          setLocStatus('ready');
        }
      } catch {
        if (!cancelled) {
          setLocStatus('error');
          setLocError('Could not load nearby medical stores from live map data. Check connection and retry.');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [loc?.lat, loc?.lng, onLocationChange]);

  const pharmacies = useMemo(() => {
    const hasRealLoc = !!loc;
    const live = livePharmacies.map((f) => ({
      id: f.id, name: f.name, type: f.type as Facility['type'], category: 'pharmacy' as const, context: contextMode,
      lat: f.lat, lng: f.lng, address: f.address, phone: f.phone || '—', beds: 0, icuBeds: 0, open24x7: f.open24x7,
      capability: f.capability, services: f.services, languages: f.languages.length ? f.languages : ['Local'], hasDelivery: f.hasDelivery,
    }));
    // If we have a real GPS location, prefer live nearby pharmacies; avoid far demo fallback.
    const base = hasRealLoc ? live : facilities.filter((f) => f.context === contextMode && f.category === 'pharmacy');
    return base
      .map((f) => ({ ...f, distanceKm: loc ? haversineKm(loc, f) : 0 }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [facilities, livePharmacies, loc, contextMode]);

  useEffect(() => {
    if (!pharmacies.length) return;
    if (selectedPharmacyId && pharmacies.some((p) => p.id === selectedPharmacyId)) return;
    setSelectedPharmacyId(pharmacies[0].id);
  }, [pharmacies, selectedPharmacyId]);

  const selectedPharmacy =
    pharmacies.find((p) => p.id === selectedPharmacyId) ?? pharmacies[0] ?? null;

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(MEDICINES.map((m) => m.category)))],
    []
  );

  const filteredMeds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MEDICINES.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const cartLines = useMemo(() => {
    return cart
      .map((c) => {
        const med = MEDICINES.find((m) => m.id === c.medicineId);
        if (!med) return null;
        return { ...med, quantity: c.quantity, lineTotal: med.priceInr * c.quantity };
      })
      .filter(Boolean) as Array<
      (typeof MEDICINES)[number] & { quantity: number; lineTotal: number }
    >;
  }, [cart]);

  const totalInr = cartLines.reduce((s, l) => s + l.lineTotal, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  const addToCart = (medicineId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.medicineId === medicineId);
      if (existing)
        return prev.map((c) =>
          c.medicineId === medicineId ? { ...c, quantity: c.quantity + 1 } : c
        );
      return [...prev, { medicineId, quantity: 1 }];
    });
  };

  const changeQty = (medicineId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.medicineId === medicineId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const placeOrder = () => {
    if (!selectedPharmacy || cartLines.length === 0) return;
    const etaMin =
      deliveryMode === 'Home Delivery'
        ? Math.max(15, Math.round((selectedPharmacy.distanceKm / 20) * 60 + 15))
        : Math.max(5, Math.round((selectedPharmacy.distanceKm / 25) * 60 + 5));

    const order: MedicineOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      facilityId: selectedPharmacy.id,
      facilityName: selectedPharmacy.name,
      patientName,
      items: cartLines.map((l) => ({
        medicineName: l.name,
        quantity: l.quantity,
        priceInr: l.priceInr,
      })),
      totalInr,
      status: deliveryMode === 'Home Delivery' ? 'Confirmed' : 'Ready for Pickup',
      deliveryMode,
      etaMin,
    };
    onOrderPlaced(order);
    setCart([]);
  };

  return (
    <section aria-label={t('med.title')} className="ds-panel flex flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-violet-soft)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-violet)]">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--color-text)] leading-tight tracking-tight">
              {t('med.title')}
            </h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('med.subtitle')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-sm font-semibold text-[var(--color-text-muted)]">
          <ShoppingCart className="w-4 h-4 text-[var(--color-violet)]" />
          {cartCount} item{cartCount !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Catalog */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--color-text-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('med.search')}
                className="w-full ds-subpanel pl-8 pr-3 py-1.5 text-xs text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none "
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="ds-subpanel px-2 py-1.5 text-xs text-[var(--color-text)] focus:outline-none "
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? t('med.allCats') : c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[460px] overflow-y-auto pr-1">
            {filteredMeds.map((m) => {
              const inCart = cart.find((c) => c.medicineId === m.id)?.quantity ?? 0;
              return (
                <div
                  key={m.id}
                  className="ds-subpanel p-3 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[var(--color-text)] leading-tight">{m.name}</div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">
                        {m.genericName} • {m.form} • {m.strength}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        m.inStock
                          ? 'bg-emerald-500/15 text-[var(--color-primary)] border-emerald-500/30'
                          : 'bg-rose-500/15 text-[var(--color-critical)] border-rose-500/30'
                      }`}
                    >
                      {m.inStock ? t('med.inStock') : t('med.out')}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)] mt-1.5 flex-1">{m.description}</div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-[var(--color-border)]">
                    <div>
                      <div className="text-sm font-bold text-[var(--color-violet)]">₹{m.priceInr}</div>
                      <div className="text-[10px] text-[var(--color-text-subtle)]">
                        {m.requiresPrescription ? t('med.rx') : t('med.otc')} • {m.category}
                      </div>
                    </div>
                    {inCart > 0 ? (
                      <div className="flex items-center gap-2 bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-lg px-1.5 py-1">
                        <button
                          onClick={() => changeQty(m.id, -1)}
                          className="w-6 h-6 rounded bg-[var(--color-surface-soft)] hover:bg-[var(--color-surface-muted)] flex items-center justify-center text-[var(--color-text)]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold w-4 text-center">{inCart}</span>
                        <button
                          onClick={() => changeQty(m.id, 1)}
                          className="w-6 h-6 rounded bg-[var(--color-violet)] hover:opacity-90 flex items-center justify-center text-[var(--color-text)]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(m.id)}
                        disabled={!m.inStock}
                        className="px-3 py-1.5 rounded-lg bg-[var(--color-violet)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-[var(--color-text)] text-xs font-semibold transition"
                      >
                        {t('med.add')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cart / Pharmacy / Orders */}
        <div className="lg:col-span-5 space-y-3">
          <div className="ds-subpanel p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--color-text-muted)] flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-[var(--color-violet)]" /> {t('med.selectPharmacy')}
              </div>
              {loc && <div className="text-[10px] text-[var(--color-text-subtle)]">From your GPS</div>}
            </div>
            {locStatus === 'loading' && <div className="text-[11px] text-[var(--color-text-muted)]">Finding nearby medical stores…</div>}
            {locError && <div className="text-[11px] text-[var(--color-urgent)]">{locError}</div>}
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {pharmacies.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPharmacyId(p.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition ${
                    selectedPharmacy?.id === p.id
                      ? 'bg-violet-500/15 border-violet-500/40 text-[var(--color-text)]'
                      : 'bg-[var(--color-surface-soft)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{p.name}</span>
                    <span className="text-[var(--color-violet)] font-semibold shrink-0">
                      {p.distanceKm.toFixed(1)} km
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--color-text-muted)] flex items-center gap-2 mt-0.5">
                    <span>{p.type}</span>
                    {p.open24x7 && <span className="text-[var(--color-primary)]">24×7</span>}
                    {p.hasDelivery && <span className="text-[var(--color-info)]">Delivery</span>}
                  </div>
                </button>
              ))}
              {pharmacies.length === 0 && (
                <div className="text-[11px] text-[var(--color-text-subtle)]">
                  {loc ? 'No nearby medical stores found in live map data. Try refresh/location permission or check again.' : 'Allow GPS to find nearby medical stores.'}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setDeliveryMode('Pickup')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium border transition ${
                  deliveryMode === 'Pickup'
                    ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                    : 'bg-[var(--color-surface-soft)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                }`}
              >
                <Package className="w-3.5 h-3.5" /> {t('med.pickup')}
              </button>
              <button
                onClick={() => setDeliveryMode('Home Delivery')}
                disabled={!selectedPharmacy?.hasDelivery}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium border transition disabled:opacity-40 ${
                  deliveryMode === 'Home Delivery'
                    ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                    : 'bg-[var(--color-surface-soft)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                }`}
              >
                <Truck className="w-3.5 h-3.5" /> {t('med.homeDelivery')}
              </button>
            </div>
          </div>

          <div className="ds-subpanel p-3">
            <div className="text-xs font-semibold text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5 text-[var(--color-violet)]" /> {t('med.cart')}
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {cartLines.map((l) => (
                <div key={l.id} className="flex items-center justify-between text-xs">
                  <span className="text-[var(--color-text-muted)] truncate mr-2">
                    {l.name} <span className="text-[var(--color-text-subtle)]">×{l.quantity}</span>
                  </span>
                  <span className="text-[var(--color-text)] font-medium">₹{l.lineTotal}</span>
                </div>
              ))}
              {cartLines.length === 0 && (
                <div className="text-[11px] text-[var(--color-text-subtle)]">{t('med.cartEmpty')}</div>
              )}
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-[var(--color-border)] text-sm">
              <span className="text-[var(--color-text-muted)]">{t('med.total')}</span>
              <span className="font-bold text-[var(--color-violet)]">₹{totalInr}</span>
            </div>
            <button
              onClick={placeOrder}
              disabled={!selectedPharmacy || cartLines.length === 0}
              className="mt-2 w-full px-3 py-2 rounded-lg bg-[var(--color-violet)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-[var(--color-text)] text-xs font-semibold transition"
            >
              {selectedPharmacy
                ? `${t('med.request')} ${deliveryMode === 'Home Delivery' ? t('med.homeDelivery') : t('med.pickup')} ${t('med.from')} ${selectedPharmacy.name.split('—')[0].trim()}`
                : t('med.selectPharmacy')}
            </button>
            {selectedPharmacy && cartLines.length > 0 && (
              <div className="text-[10px] text-[var(--color-text-subtle)] mt-1.5 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Est. {deliveryMode === 'Home Delivery' ? 'delivery' : 'pickup'} in ~
                {deliveryMode === 'Home Delivery'
                  ? Math.max(15, Math.round((selectedPharmacy.distanceKm / 20) * 60 + 15))
                  : Math.max(5, Math.round((selectedPharmacy.distanceKm / 25) * 60 + 5))}{' '}
                min • {selectedPharmacy.distanceKm.toFixed(1)} km from your location
              </div>
            )}
          </div>

          <div className="ds-subpanel p-3">
            <div className="text-xs font-semibold text-[var(--color-text-muted)] mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {t('med.recent')}
            </div>
            <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
              {orders.slice(0, 4).map((o) => (
                <div key={o.id} className="bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-lg px-2.5 py-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--color-text)]">{o.id}</span>
                    <span className="text-[var(--color-primary)] font-medium">{o.status}</span>
                  </div>
                  <div className="text-[var(--color-text-muted)] truncate">{o.facilityName}</div>
                  <div className="text-[var(--color-text-subtle)] flex items-center gap-2 mt-0.5">
                    <span className="flex items-center gap-1">
                      {o.deliveryMode === 'Home Delivery' ? <Home className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                      {o.deliveryMode === 'Home Delivery' ? t('med.homeDelivery') : t('med.pickup')}
                    </span>
                    <span>₹{o.totalInr}</span>
                    <span>~{o.etaMin} min</span>
                  </div>
                </div>
              ))}
              {orders.length === 0 && (
                <div className="text-[11px] text-[var(--color-text-subtle)]">{t('med.noOrders')}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-[var(--color-text-subtle)]">
        {t('med.demo')}
      </p>
    </section>
  );
}
