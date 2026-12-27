import { baseEnv, loadEnv, secret } from '@auragrid/shared';
import { z } from 'zod';

export const env = loadEnv({
  ...baseEnv,
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: secret,
  INTERNAL_API_KEY: secret,
  AUTH_URL: z.string().url(),
  USER_URL: z.string().url(),
  CATALOG_URL: z.string().url(),
  CART_URL: z.string().url(),
});
