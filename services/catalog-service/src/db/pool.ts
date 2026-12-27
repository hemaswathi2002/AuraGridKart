import { createLogger, createPool } from '@auragrid/shared';
import { env } from '../config/env';

export const log = createLogger('catalog-service');
export const pool = createPool(env.DATABASE_URL, log);
