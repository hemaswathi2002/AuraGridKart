import { baseEnv, loadEnv, secret } from '@auragrid/shared';
import { z } from 'zod';

export const env = loadEnv({
  ...baseEnv,
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  INTERNAL_API_KEY: secret,
  SEED_ON_START: z.enum(['true', 'false']).default('false'),
});
