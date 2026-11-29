# PRAANA Backend

Production-oriented Node.js + TypeScript + PostgreSQL API for PRAANA.

## Architecture

- **HTTP layer**: Express routes, validation, auth middleware, error handling.
- **Application layer**: triage engine/use-case logic.
- **Data/infrastructure**: Prisma + PostgreSQL, env config, logging, security utilities.
- **Modules**: auth, triage, facilities, medicines, orders.

## Security & production defaults

- Helmet, CORS allowlist, rate limiting, JSON size limit.
- JWT auth + role-based access control (`PATIENT`, `CLINICIAN`, `ADMIN`).
- Zod request validation; Prisma parameterized queries (no SQL concatenation).
- Password hashing with bcrypt.
- Structured logging with Pino/redaction.
- Health (`/health`) and readiness (`/ready`) endpoints.
- Graceful shutdown.
- OpenAPI docs at `/api/docs`.

## Setup

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Tests

```bash
npm test
```

Integration tests expect a reachable `DATABASE_URL`; set env accordingly.

## Docker

```bash
docker compose up --build
```

## API base

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/triage`
- `GET /api/v1/triage`
- `PATCH /api/v1/triage/:id/status`
- `GET /api/v1/facilities`
- `GET /api/v1/medicines`
- `POST /api/v1/orders`
- `GET /api/v1/orders`
