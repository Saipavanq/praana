import { createApp } from './app.js';
import { env } from './shared/config/env.js';
import { logger } from './shared/logging/logger.js';
import { prisma } from './shared/db/prisma.js';
import { attachLiveLocation } from './modules/geo/http/live-location.js';

const app = createApp();
const server = app.listen(env.PORT, '0.0.0.0', () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'PRAANA API listening');
});
attachLiveLocation(server);

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => { logger.error({ err }, 'Unhandled rejection'); });
process.on('uncaughtException', (err) => { logger.error({ err }, 'Uncaught exception'); process.exit(1); });
