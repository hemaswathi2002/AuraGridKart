import { createLogger, listen } from '@auragrid/shared';
import { buildApp } from './app';
import { env } from './config/env';

const log = createLogger('api-gateway');
listen(buildApp(log), env.SERVICE_PORT, log);
