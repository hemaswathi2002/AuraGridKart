import { baseEnv, loadEnv, secret } from '@auragrid/shared';
import { z } from 'zod';

export const env = loadEnv({
  ...baseEnv,
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: secret,
  INTERNAL_API_KEY: secret,
  SEED_ON_START: z.enum(['true', 'false']).default('false'),
});
