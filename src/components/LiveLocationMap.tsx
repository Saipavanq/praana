import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
// map component

type FacilityLike = {
  id: string;
  name: string;
  category: 'hospital' | 'clinic' | 'pharmacy' | 'ems';
  lat: number;
  lng: number;
  address?: string;
  distanceKm?: number;
};

interface Props {
  userPos: { lat: number; lng: number; heading?: number | null } | null;
  facilities: FacilityLike[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  routeGeometry?: any | null;
  height?: number;
}

function userIcon(heading?: number | null) {
  const deg = typeof heading === 'number' && Number.isFinite(heading) ? heading : 0;
  const opacity = typeof heading === 'number' && Number.isFinite(heading) ? 1 : 0;
  return L.divIcon({
    className: 'praana-user-marker',
    html: `<div class="praana-user-dot" style="--heading:${deg}deg;--heading-opacity:${opacity}"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function facilityIcon(category: FacilityLike['category'], name: string) {
  const cls = category === 'hospital' ? 'praana-fac-hospital' : category === 'clinic' ? 'praana-fac-clinic' : category === 'pharmacy' ? 'praana-fac-pharmacy' : 'praana-fac-ems';
  const symbol = category === 'hospital' ? 'H' : category === 'clinic' ? 'C' : category === 'pharmacy' ? 'Rx' : 'E';
  const label = escapeHtml(name.length > 26 ? `${name.slice(0, 25)}…` : name);
  return L.divIcon({
    className: 'praana-fac-icon',
    html: `<div class="praana-fac-wrap"><div class="praana-fac-badge ${cls}"><span>${symbol}</span></div><div class="praana-fac-label">${label}</div></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}

function escapeHtml(str: string) {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export function LiveLocationMap({ userPos, facilities, selectedId, onSelect, routeGeometry, height = 320 }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const facilityMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const routeRef = useRef<L.GeoJSON | null>(null);
  const satelliteRef = useRef<L.LayerGroup | null>(null);
  const streetRef = useRef<L.TileLayer | null>(null);
  const modeRef = useRef<'satellite' | 'street'>('satellite');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true }).setView([20.5937, 78.9629], 5);
    const esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    });
    const labels = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20,
    });
    const satellite = L.layerGroup([esri, labels]).addTo(map);
    const street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });
    satelliteRef.current = satellite;
    streetRef.current = street;
    mapRef.current = map;

    const Toggle = L.Control.extend({
      options: { position: 'topright' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'praana-map-toggle');
        btn.type = 'button';
        btn.textContent = 'Standard View';
        L.DomEvent.disableClickPropagation(btn);
        btn.onclick = () => {
          if (!mapRef.current || !satelliteRef.current || !streetRef.current) return;
          if (modeRef.current === 'satellite') {
            mapRef.current.removeLayer(satelliteRef.current);
            streetRef.current.addTo(mapRef.current);
            modeRef.current = 'street';
            btn.textContent = 'Satellite View';
          } else {
            mapRef.current.removeLayer(streetRef.current);
            satelliteRef.current.addTo(mapRef.current);
            modeRef.current = 'satellite';
            btn.textContent = 'Standard View';
          }
        };
        return btn;
      },
    });
    new Toggle().addTo(map);

    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!userPos) return;
    const icon = userIcon(userPos.heading);
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userPos.lat, userPos.lng]);
      userMarkerRef.current.setIcon(icon);
    } else {
      userMarkerRef.current = L.marker([userPos.lat, userPos.lng], { icon, zIndexOffset: 1000 }).addTo(map).bindPopup('You');
      map.setView([userPos.lat, userPos.lng], 15, { animate: true });
    }
  }, [userPos?.lat, userPos?.lng, userPos?.heading]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();
    for (const f of facilities) {
      seen.add(f.id);
      const existing = facilityMarkersRef.current.get(f.id);
      const popup = `<div style="font:13px/1.35 system-ui"><b>${escapeHtml(f.name)}</b><div style="color:#64748b;font-size:12px">${escapeHtml(f.category.toUpperCase())}${f.distanceKm != null ? ` • ${f.distanceKm.toFixed(2)} km` : ''}</div><div style="color:#475569;font-size:12px">${escapeHtml(f.address || '')}</div></div>`;
      if (existing) {
        existing.setLatLng([f.lat, f.lng]);
        existing.setIcon(facilityIcon(f.category, f.name));
        existing.setPopupContent(popup);
      } else {
        const m = L.marker([f.lat, f.lng], { icon: facilityIcon(f.category, f.name) }).addTo(map);
        m.bindPopup(popup);
        m.on('click', () => onSelect?.(f.id));
        facilityMarkersRef.current.set(f.id, m);
      }
    }
    for (const [id, m] of facilityMarkersRef.current.entries()) {
      if (!seen.has(id)) { m.remove(); facilityMarkersRef.current.delete(id); }
    }
  }, [facilities, onSelect]);

  useEffect(() => {
    if (!selectedId) return;
    const m = facilityMarkersRef.current.get(selectedId);
    if (m) m.openPopup();
  }, [selectedId, facilities]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (routeRef.current) { routeRef.current.remove(); routeRef.current = null; }
    if (routeGeometry) {
      routeRef.current = L.geoJSON(routeGeometry, { style: { color: '#38bdf8', weight: 5, opacity: 0.9 } }).addTo(map);
      try { map.fitBounds(routeRef.current.getBounds(), { padding: [30, 30] }); } catch {}
    }
  }, [routeGeometry]);

  return <div ref={containerRef} style={{ height, width: '100%', borderRadius: 12, overflow: 'hidden' }} aria-label="Live satellite map" />;
}