import { baseEnv, loadEnv, secret } from '@auragrid/shared';
import { z } from 'zod';

export const env = loadEnv({
  ...baseEnv,
  JWT_ACCESS_SECRET: secret,
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  AUTH_URL: z.string().url(),
  USER_URL: z.string().url(),
  CATALOG_URL: z.string().url(),
  CART_URL: z.string().url(),
  ORDER_URL: z.string().url(),
  PAYMENT_URL: z.string().url(),
  MEDIA_URL: z.string().url(),
});
