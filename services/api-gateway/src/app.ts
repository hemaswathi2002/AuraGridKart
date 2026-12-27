import { createService, Logger } from '@auragrid/shared';
import { env } from './config/env';
import { routes } from './routes';

export function buildApp(log: Logger) {
  const app = createService('api-gateway', log, routes(log), undefined, false);
  if (env.TRUST_PROXY) app.set('trust proxy', env.TRUST_PROXY);
  return app;
}
