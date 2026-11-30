# PRAANA

**Speak in your language. Get care guidance and nearby help.**

PRAANA is a voice-first healthcare web app for rural and underserved communities. Patients speak or type symptoms in their own language; the app highlights distress cues, explains urgency in plain words, and helps them find nearby hospitals, clinics, and medical stores. It is decision support only — not a medical diagnosis.

## 🔴 Live website

- **Web app:** https://praana-production.up.railway.app
- **Backend API:** https://backend-production-b2a6b65c.up.railway.app/api/v1
- **API docs (Swagger):** https://backend-production-b2a6b65c.up.railway.app/api/docs
- **Source code:** https://github.com/Saipavanq/praana

## Features

- **Vernacular voice intake** — Web Speech API + Web Audio distress cues (breathing, cough, voice strain).
- **Plain-language care guidance** — "Emergency / Urgent / Normal" urgency, spoken guidance, and 24h follow-up.
- **Patient information** — name, age, gender, mobile, address, emergency contact, medical notes (saved in browser).
- **Two-step live GPS lock** — fast initial position, then high-accuracy `watchPosition`; smooth Leaflet markers.
- **Satellite hybrid map** — Esri World Imagery + CartoDB labels, toggle to standard OSM street view.
- **Nearby care finder** — Google Places (New) when a backend key is configured, otherwise free OpenStreetMap/Overpass — **no key required**.
- **Medical stores** — dedicated pharmacy/drugstore lookup for the Medicine Access module with real distances.
- **OSRM directions** — route drawn from live location to any selected facility.
- **Real-time live users** — Socket.io broadcasts throttled to 1s, in-memory store, cleanup on disconnect.
- **Backend** — Express + TypeScript + Prisma/PostgreSQL, Zod validation, JWT/RBAC, rate limiting, Pino logs, OpenAPI docs, health/readiness.

## Run with Docker (one command, no keys or .env needed)

```bash
docker compose up --build
```

Open **http://localhost:3000** — you'll see the PRAANA app main screen.

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api/v1
- API docs: http://localhost:4000/api/docs

Stop with `docker compose down`. Data persists in the `praana_pg_data` volume.

### No secrets required

The stack starts with **no environment file and no API keys**. `docker-compose.yml` provides safe local defaults. If `GOOGLE_MAPS_API_KEY` is not set, nearby search automatically uses free OpenStreetMap/Overpass data and the UI keeps working. See `.env.example` for all optional variables.

## Run locally without Docker

```bash
npm install && npm run dev          # frontend (http://localhost:5173)
cd backend && npm install && npm run dev   # backend (http://localhost:4000)
```

`cp .env.example .env` is optional; defaults work for development.

## Tech stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide, Leaflet, socket.io-client
- Backend: Node.js, Express 5, TypeScript, Prisma, PostgreSQL, Socket.io, Zod, JWT, Pino, Swagger
- Free services: Esri imagery, CARTO labels, OpenStreetMap/Overpass, OSRM — no paid keys required

## Notes

- Clinical outputs are simulated decision-support triage, not medical diagnosis. Always contact local emergency services in a real emergency.
- Browser geolocation requires HTTPS or localhost. The Docker app runs on localhost, so GPS works there.
- For public production, add authentication/consent for live location sharing and restrict any Google key in Google Cloud Console.
