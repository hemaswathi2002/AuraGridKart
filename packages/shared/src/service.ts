import express, { Express, Router } from 'express';
import type { Pool } from 'pg';
import { errorHandler, notFoundHandler, requestId, requestLogger, send, sendError } from './http';
import type { Logger } from './logger';

export function createService(name: string, log: Logger, router: Router, pool?: Pool, parseJson = true): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestId, requestLogger(log));
  app.get('/health', async (_req, res) => {
    try {
      if (pool) await pool.query('SELECT 1');
      send(res, { service: name, status: 'ok', uptime_s: Math.round(process.uptime()) });
    } catch (err) {
      log.error('health check failed', { error: String(err) });
      sendError(res, 503, 'UNHEALTHY', 'database unavailable');
    }
  });
  // The gateway streams bodies straight through, so it must not consume them.
  if (parseJson) app.use(express.json({ limit: '100kb' }));
  app.use(router);
  app.use(notFoundHandler, errorHandler(log));
  return app;
}

export function listen(app: Express, port: number, log: Logger, pool?: Pool): void {
  const server = app.listen(port, () => log.info('listening', { port }));
  const shutdown = (signal: string) => {
    log.info('shutting down', { signal });
    server.close(async () => {
      await pool?.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export function fatal(log: Logger) {
  return (err: unknown) => {
    log.error('startup failed', { error: String((err as Error)?.stack ?? err) });
    process.exit(1);
  };
}
