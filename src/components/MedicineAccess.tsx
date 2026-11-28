import { useMemo, useState } from 'react';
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

interface MedicineAccessProps {
  facilities: Facility[];
  patientPos: { lat: number; lng: number };
  contextMode: ContextMode;
  patientName: string;
  onOrderPlaced: (order: MedicineOrder) => void;
  orders: MedicineOrder[];
  initialPharmacyId?: string | null;
}

export function MedicineAccess({
  facilities,
  patientPos,
  contextMode,
  patientName,
  onOrderPlaced,
  orders,
  initialPharmacyId,
}: MedicineAccessProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(
    initialPharmacyId ?? null
  );
  const [deliveryMode, setDeliveryMode] = useState<'Pickup' | 'Home Delivery'>('Pickup');

  const pharmacies = useMemo(() => {
    return facilities
      .filter((f) => f.context === contextMode && f.category === 'pharmacy')
      .map((f) => ({ ...f, distanceKm: haversineKm(patientPos, f) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [facilities, patientPos, contextMode]);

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
    <div className="flex flex-col gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">
              {t('med.title')}
            </h2>
            <p className="text-xs text-slate-400">
              {t('med.subtitle')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300">
          <ShoppingCart className="w-3.5 h-3.5 text-violet-400" />
          {cartCount} item{cartCount !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Catalog */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('med.search')}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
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
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white leading-tight">{m.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {m.genericName} • {m.form} • {m.strength}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        m.inStock
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {m.inStock ? t('med.inStock') : t('med.out')}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1.5 flex-1">{m.description}</div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/70">
                    <div>
                      <div className="text-sm font-bold text-violet-300">₹{m.priceInr}</div>
                      <div className="text-[10px] text-slate-500">
                        {m.requiresPrescription ? t('med.rx') : t('med.otc')} • {m.category}
                      </div>
                    </div>
                    {inCart > 0 ? (
                      <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1">
                        <button
                          onClick={() => changeQty(m.id, -1)}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold w-4 text-center">{inCart}</span>
                        <button
                          onClick={() => changeQty(m.id, 1)}
                          className="w-6 h-6 rounded bg-violet-600 hover:bg-violet-500 flex items-center justify-center text-white"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(m.id)}
                        disabled={!m.inStock}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition"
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
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-violet-400" /> {t('med.selectPharmacy')}
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {pharmacies.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPharmacyId(p.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs transition ${
                    selectedPharmacy?.id === p.id
                      ? 'bg-violet-500/15 border-violet-500/40 text-slate-100'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{p.name}</span>
                    <span className="text-violet-300 font-semibold shrink-0">
                      {p.distanceKm.toFixed(1)} km
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                    <span>{p.type}</span>
                    {p.open24x7 && <span className="text-emerald-400">24×7</span>}
                    {p.hasDelivery && <span className="text-sky-400">Delivery</span>}
                  </div>
                </button>
              ))}
              {pharmacies.length === 0 && (
                <div className="text-[11px] text-slate-500">No pharmacy in this context.</div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setDeliveryMode('Pickup')}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium border transition ${
                  deliveryMode === 'Pickup'
                    ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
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
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <Truck className="w-3.5 h-3.5" /> {t('med.homeDelivery')}
              </button>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
            <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5 text-violet-400" /> {t('med.cart')}
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {cartLines.map((l) => (
                <div key={l.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 truncate mr-2">
                    {l.name} <span className="text-slate-500">×{l.quantity}</span>
                  </span>
                  <span className="text-slate-200 font-medium">₹{l.lineTotal}</span>
                </div>
              ))}
              {cartLines.length === 0 && (
                <div className="text-[11px] text-slate-500">{t('med.cartEmpty')}</div>
              )}
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800 text-sm">
              <span className="text-slate-400">{t('med.total')}</span>
              <span className="font-bold text-violet-300">₹{totalInr}</span>
            </div>
            <button
              onClick={placeOrder}
              disabled={!selectedPharmacy || cartLines.length === 0}
              className="mt-2 w-full px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition"
            >
              {selectedPharmacy
                ? `${t('med.request')} ${deliveryMode === 'Home Delivery' ? t('med.homeDelivery') : t('med.pickup')} ${t('med.from')} ${selectedPharmacy.name.split('—')[0].trim()}`
                : t('med.selectPharmacy')}
            </button>
            {selectedPharmacy && cartLines.length > 0 && (
              <div className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Est. {deliveryMode === 'Home Delivery' ? 'delivery' : 'pickup'} in ~
                {deliveryMode === 'Home Delivery'
                  ? Math.max(15, Math.round((selectedPharmacy.distanceKm / 20) * 60 + 15))
                  : Math.max(5, Math.round((selectedPharmacy.distanceKm / 25) * 60 + 5))}{' '}
                min • {selectedPharmacy.distanceKm.toFixed(1)} km from home
              </div>
            )}
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
            <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {t('med.recent')}
            </div>
            <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
              {orders.slice(0, 4).map((o) => (
                <div key={o.id} className="bg-slate-900/70 border border-slate-800 rounded-lg px-2.5 py-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">{o.id}</span>
                    <span className="text-emerald-400 font-medium">{o.status}</span>
                  </div>
                  <div className="text-slate-400 truncate">{o.facilityName}</div>
                  <div className="text-slate-500 flex items-center gap-2 mt-0.5">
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
                <div className="text-[11px] text-slate-500">{t('med.noOrders')}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="text-[10px] text-slate-500">
        {t('med.demo')}
      </p>
    </div>
  );
}
