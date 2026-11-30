# Live Medical Tracker

Real-time user location tracking and nearby medical facility finder built with **Node.js, Express, Socket.io, and Leaflet.js**. Uses 100% free, no-API-key services: browser Geolocation, Esri World Imagery, OpenStreetMap/Overpass, and OSRM.

## Features

- **Two-step GPS lock**: fast initial `getCurrentPosition` (low accuracy, cached up to 10s) then `watchPosition` (high accuracy, `maximumAge: 0`) for live street-level tracking.
- **Real-time broadcasting**: location emitted over Socket.io at most once per second; server keeps active users in an in-memory `Map` and cleans up on disconnect.
- **Smooth markers**: existing markers update via `setLatLng()`/`setIcon()` (no delete/recreate).
- **Satellite hybrid default**: Esri World Imagery + CartoDB Voyager labels overlay, with toggle to standard OSM street view.
- **Nearby medical finder**: Overpass API query within 3km for `amenity~"hospital|clinic|pharmacy|doctors"`.
- **Backend cache**: Overpass responses cached in-memory by rounded lat/lng for 10 minutes.
- **Directions**: OSRM route drawn on map from live user location to selected facility.

## Folder structure

```text
live-medical-tracker/
  package.json
  server.js
  README.md
  public/
    index.html
    style.css
    app.js
```

## Run locally

```bash
cd live-medical-tracker
npm install
npm start
```

Open: http://localhost:3000

For auto-restart during development (Node 18+):

```bash
npm run dev
```

## Notes / production hardening

- **HTTPS required for geolocation** on non-localhost origins. Use HTTPS in production (reverse proxy or platform TLS).
- **Overpass rate limits**: backend caches for 10 minutes, uses endpoint fallback, and returns stale cache if live fetch fails.
- **Scaling**: in-memory user/cache state is per-process. For multi-instance deployment, use Socket.io adapter (Redis) and shared cache.
- **Privacy**: locations are broadcast to connected clients; add auth/rooms and consent controls before public deployment.