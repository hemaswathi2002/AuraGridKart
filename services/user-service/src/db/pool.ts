import { createLogger, createPool } from '@auragrid/shared';
import { env } from '../config/env';

export const log = createLogger('user-service');
export const pool = createPool(env.DATABASE_URL, log);
