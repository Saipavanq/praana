/* global L, io */
(() => {
  'use strict';

  // --- Config ---
  const EMIT_INTERVAL_MS = 1000;
  const INITIAL_MAP = { lat: 20.5937, lng: 78.9629, zoom: 5 };
  const MEDICAL_RADIUS_M = 3000;
  const MEDICAL_REFRESH_MS = 15000; // re-query when moved; backend cache makes it cheap
  const MIN_MOVE_FOR_MEDICAL_M = 150;

  // --- Elements ---
  const gpsStatusEl = document.getElementById('gpsStatus');
  const coordsEl = document.getElementById('coords');
  const accuracyEl = document.getElementById('accuracy');
  const userCountEl = document.getElementById('userCount');
  const facilityCountEl = document.getElementById('facilityCount');
  const noticeEl = document.getElementById('notice');
  const locateBtn = document.getElementById('locateBtn');
  const layerBtn = document.getElementById('layerBtn');

  // --- State ---
  let map;
  let satelliteLayer;
  let streetLayer;
  let activeBase = 'satellite';
  let selfId = null;
  let selfPos = null;
  let lastEmittedAt = 0;
  let lastMedicalFetchAt = 0;
  let lastMedicalFetchPos = null;
  let medicalFetchInFlight = false;
  let watchId = null;
  let routeLayer = null;
  let routeTargetId = null;

  const userMarkers = new Map(); // socketId -> marker
  const facilityMarkers = new Map(); // facilityId -> marker
  const socket = io({ transports: ['websocket', 'polling'] });

  // --- Helpers ---
  function setStatus(text, cls = 'warn') {
    gpsStatusEl.textContent = text;
    gpsStatusEl.className = `value ${cls}`;
  }
  function setNotice(msg, isError = false) {
    noticeEl.textContent = msg || '';
    noticeEl.className = `notice${isError ? ' error' : ''}`;
  }
  function fmtCoord(lat, lng) { return `${lat.toFixed(5)}, ${lng.toFixed(5)}`; }
  function haversineM(lat1, lon1, lat2, lon2) {
    const toRad = (d) => d * Math.PI / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function escapeHtml(str = '') {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // --- Icons ---
  function userIcon(isSelf, heading) {
    const deg = typeof heading === 'number' && Number.isFinite(heading) ? heading : 0;
    const opacity = typeof heading === 'number' && Number.isFinite(heading) ? 1 : 0;
    return L.divIcon({
      className: 'user-marker',
      html: `<div class="user-dot ${isSelf ? 'self' : ''}" style="--heading:${deg}deg;--heading-opacity:${opacity}"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
  }

  function facilityIcon(category) {
    const cls = category === 'hospital' ? 'facility-hospital' : category === 'clinic' ? 'facility-clinic' : 'facility-pharmacy';
    const symbol = category === 'hospital' ? '+' : category === 'clinic' ? 'C' : 'Rx';
    return L.divIcon({
      className: 'facility-icon',
      html: `<div class="facility-pin ${cls}"><span>${symbol}</span></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -28],
    });
  }

  // --- Map ---
  function initMap() {
    map = L.map('map', { zoomControl: true }).setView([INITIAL_MAP.lat, INITIAL_MAP.lng], INITIAL_MAP.zoom);

    const esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    });
    const labels = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20,
      pane: 'shadowPane',
    });
    satelliteLayer = L.layerGroup([esri, labels]).addTo(map);

    streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    locateBtn.addEventListener('click', () => {
      if (selfPos) map.setView([selfPos.lat, selfPos.lng], Math.max(map.getZoom(), 16), { animate: true });
      else setNotice('Location not available yet. Please allow GPS permission.', true);
    });

    layerBtn.addEventListener('click', () => {
      if (activeBase === 'satellite') {
        map.removeLayer(satelliteLayer);
        streetLayer.addTo(map);
        activeBase = 'street';
        layerBtn.textContent = 'Satellite View';
      } else {
        map.removeLayer(streetLayer);
        satelliteLayer.addTo(map);
        activeBase = 'satellite';
        layerBtn.textContent = 'Standard View';
      }
    });
  }

  // --- Users ---
  function upsertUserMarker(user, isSelf) {
    if (!user || !Number.isFinite(user.lat) || !Number.isFinite(user.lng)) return;
    const key = user.id;
    const existing = userMarkers.get(key);
    const icon = userIcon(isSelf, user.heading);
    if (existing) {
      existing.setLatLng([user.lat, user.lng]);
      existing.setIcon(icon);
    } else {
      const marker = L.marker([user.lat, user.lng], { icon, zIndexOffset: isSelf ? 1000 : 500 });
      marker.bindPopup(isSelf ? '<b>You</b><br/>Live location' : `<b>User</b><br/>${escapeHtml(key.slice(0, 8))}`);
      marker.addTo(map);
      userMarkers.set(key, marker);
    }
  }

  function removeUserMarker(id) {
    const m = userMarkers.get(id);
    if (m) { map.removeLayer(m); userMarkers.delete(id); }
    userCountEl.textContent = String(userMarkers.size);
  }

  // --- Medical facilities ---
  async function fetchFacilities(force = false) {
    if (!selfPos) return;
    const now = Date.now();
    const movedM = lastMedicalFetchPos ? haversineM(selfPos.lat, selfPos.lng, lastMedicalFetchPos.lat, lastMedicalFetchPos.lng) : Infinity;
    if (!force && medicalFetchInFlight) return;
    if (!force && now - lastMedicalFetchAt < MEDICAL_REFRESH_MS && movedM < MIN_MOVE_FOR_MEDICAL_M) return;

    medicalFetchInFlight = true;
    lastMedicalFetchAt = now;
    lastMedicalFetchPos = { ...selfPos };
    try {
      const url = `/api/medical?lat=${encodeURIComponent(selfPos.lat)}&lng=${encodeURIComponent(selfPos.lng)}&radiusM=${MEDICAL_RADIUS_M}`;
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load medical facilities.');
      renderFacilities(Array.isArray(data.facilities) ? data.facilities : []);
      if (data.source === 'stale-cache') setNotice('Showing cached medical places; live update failed temporarily.');
      else if (data.source === 'cache') setNotice('Nearby medical places loaded (cached for speed).');
      else setNotice('Nearby medical places updated.');
    } catch (err) {
      console.error(err);
      setNotice(err.message || 'Unable to load nearby medical places.', true);
    } finally {
      medicalFetchInFlight = false;
    }
  }

  function clearRoute() {
    if (routeLayer) { map.removeLayer(routeLayer); routeLayer = null; }
    routeTargetId = null;
  }

  async function drawRouteTo(facility) {
    if (!selfPos) { setNotice('Your location is not available yet.', true); return; }
    setNotice(`Getting directions to ${facility.name}…`);
    try {
      const url = `/api/route?fromLat=${selfPos.lat}&fromLng=${selfPos.lng}&toLat=${facility.lat}&toLng=${facility.lng}`;
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not get directions.');
      clearRoute();
      routeLayer = L.geoJSON(data.geometry, { style: { color: '#38bdf8', weight: 5, opacity: 0.9 } }).addTo(map);
      routeTargetId = facility.id;
      map.fitBounds(routeLayer.getBounds(), { padding: [40, 40] });
      setNotice(`Route: ${data.distanceKm} km • ~${data.durationMin} min to ${facility.name}.`);
    } catch (err) {
      console.error(err);
      setNotice(err.message || 'Unable to draw route.', true);
    }
  }
  // expose for popup button
  window.__routeTo = (id) => {
    const marker = facilityMarkers.get(id);
    const facility = marker?.__facility;
    if (facility) drawRouteTo(facility);
  };

  function renderFacilities(facilities) {
    const seen = new Set();
    for (const f of facilities) {
      seen.add(f.id);
      const existing = facilityMarkers.get(f.id);
      const popupHtml = `
        <div class="popup-title">${escapeHtml(f.name)}</div>
        <div class="popup-meta">${escapeHtml(f.category.toUpperCase())}${f.address ? ` • ${escapeHtml(f.address)}` : ''}</div>
        <div><b>Distance:</b> ${Number(f.distanceKm).toFixed(2)} km from you</div>
        ${f.phone ? `<div><b>Phone:</b> ${escapeHtml(f.phone)}</div>` : ''}
        ${f.openingHours ? `<div><b>Hours:</b> ${escapeHtml(f.openingHours)}</div>` : ''}
        <div class="popup-actions">
          <button class="popup-btn" onclick="window.__routeTo('${escapeHtml(f.id)}')">Get Directions</button>
        </div>`;

      if (existing) {
        existing.setLatLng([f.lat, f.lng]);
        existing.setPopupContent(popupHtml);
        existing.__facility = f;
      } else {
        const m = L.marker([f.lat, f.lng], { icon: facilityIcon(f.category) }).bindPopup(popupHtml);
        m.__facility = f;
        m.addTo(map);
        facilityMarkers.set(f.id, m);
      }
    }
    // remove stale
    for (const [id, marker] of facilityMarkers.entries()) {
      if (!seen.has(id)) { map.removeLayer(marker); facilityMarkers.delete(id); }
    }
    facilityCountEl.textContent = String(facilityMarkers.size);

    // refresh active route distance/name if target still exists
    if (routeTargetId && !facilityMarkers.has(routeTargetId)) clearRoute();
  }

  // --- Geolocation ---
  function handlePosition(pos, isInitial) {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const heading = pos.coords.heading;
    const accuracy = pos.coords.accuracy;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    selfPos = { lat, lng, heading: Number.isFinite(heading) ? heading : null, accuracy };
    coordsEl.textContent = fmtCoord(lat, lng);
    accuracyEl.textContent = Number.isFinite(accuracy) ? `±${Math.round(accuracy)} m` : '—';
    setStatus(isInitial ? 'Initial lock' : 'Live tracking', 'ok');

    upsertUserMarker({ id: selfId || 'self', lat, lng, heading: selfPos.heading }, true);

    if (isInitial) {
      map.setView([lat, lng], 16, { animate: true });
      fetchFacilities(true);
    } else {
      fetchFacilities(false);
    }

    const now = Date.now();
    if (now - lastEmittedAt >= EMIT_INTERVAL_MS) {
      lastEmittedAt = now;
      socket.emit('location:update', { lat, lng, heading: selfPos.heading });
    }
  }

  function handleGeoError(err) {
    console.warn('Geolocation error', err);
    const code = err && err.code;
    if (code === 1) {
      setStatus('Permission denied', 'danger');
      setNotice('Location permission denied. Enable location access to see your live position and nearby medical places.', true);
    } else if (code === 2) {
      setStatus('Position unavailable', 'danger');
      setNotice('GPS position unavailable. Check device location services.', true);
    } else if (code === 3) {
      setStatus('GPS timeout', 'warn');
      setNotice('GPS timeout. Retrying with live watch…', true);
    } else {
      setStatus('GPS error', 'danger');
      setNotice('Unable to read your location.', true);
    }
  }

  function startGeolocation() {
    if (!('geolocation' in navigator)) {
      setStatus('Not supported', 'danger');
      setNotice('Geolocation is not supported by this browser.', true);
      return;
    }

    setStatus('Requesting permission…', 'warn');
    // Fast initial lock
    navigator.geolocation.getCurrentPosition(
      (pos) => handlePosition(pos, true),
      (err) => { handleGeoError(err); /* still start watch */ },
      { enableHighAccuracy: false, maximumAge: 10000, timeout: 10000 }
    );

    // High-accuracy live watch
    watchId = navigator.geolocation.watchPosition(
      (pos) => handlePosition(pos, false),
      handleGeoError,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  }

  // --- Socket events ---
  socket.on('connect', () => {
    selfId = socket.id;
    if (selfPos) socket.emit('location:update', { lat: selfPos.lat, lng: selfPos.lng, heading: selfPos.heading });
  });

  socket.on('user:self', ({ id }) => { if (id) selfId = id; });

  socket.on('users:snapshot', (users) => {
    if (!Array.isArray(users)) return;
    for (const u of users) {
      if (u.id === selfId) continue;
      upsertUserMarker(u, false);
    }
    userCountEl.textContent = String(userMarkers.size);
  });

  socket.on('user:location', (user) => {
    if (!user || user.id === selfId) return;
    upsertUserMarker(user, false);
    userCountEl.textContent = String(userMarkers.size);
  });

  socket.on('user:offline', ({ id }) => { if (id) removeUserMarker(id); });

  socket.on('disconnect', () => setNotice('Disconnected from live server. Reconnecting…', true));
  socket.io.on('reconnect', () => setNotice('Reconnected to live server.'));

  // --- Init ---
  initMap();
  startGeolocation();

  window.addEventListener('beforeunload', () => {
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    socket.close();
  });
})();
