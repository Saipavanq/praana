import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { randomUUID } from 'crypto';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './shared/config/env.js';
import { logger } from './shared/logging/logger.js';
import { errorHandler, notFound } from './shared/http/error-handler.js';
import { authRouter } from './modules/auth/http/auth.routes.js';
import { triageRouter } from './modules/triage/http/triage.routes.js';
import { facilitiesRouter } from './modules/facilities/http/facilities.routes.js';
import { medicinesRouter } from './modules/medicines/http/medicines.routes.js';
import { ordersRouter } from './modules/orders/http/orders.routes.js';
import { geoRouter } from './modules/geo/http/geo.routes.js';
import { openapiSpec } from './openapi.js';
import { prisma } from './shared/db/prisma.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use((req, _res, next) => { req.id = req.headers['x-request-id']?.toString() || randomUUID(); next(); });
  app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== 'test', genReqId: (req) => req.id }));
  app.use('/api/', rateLimit({ windowMs: env.RATE_LIMIT_WINDOW_MS, max: env.RATE_LIMIT_MAX, standardHeaders: true, legacyHeaders: false }));

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'praana-api' }));
  app.get('/ready', async (_req, res) => {
    try { await prisma.$queryRaw`SELECT 1`; res.json({ status: 'ready' }); }
    catch { res.status(503).json({ status: 'not_ready' }); }
  });
  app.get('/api/v1', (_req, res) => res.json({ name: 'PRAANA API', version: 'v1', docs: '/api/docs' }));

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));
  app.get('/api/openapi.json', (_req, res) => res.json(openapiSpec));

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/triage', triageRouter);
  app.use('/api/v1/facilities', facilitiesRouter);
  app.use('/api/v1/medicines', medicinesRouter);
  app.use('/api/v1/orders', ordersRouter);
  app.use('/api/v1/geo', geoRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
