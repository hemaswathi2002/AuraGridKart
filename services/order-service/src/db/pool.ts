import { createLogger, createPool } from '@auragrid/shared';
import { env } from '../config/env';

export const log = createLogger('order-service');
export const pool = createPool(env.DATABASE_URL, log);
