import { baseEnv, loadEnv, secret } from '@auragrid/shared';
import { z } from 'zod';

export const env = loadEnv({
  ...baseEnv,
  JWT_ACCESS_SECRET: secret,
  S3_ENDPOINT: z.string().url(),
  // The host the *browser* uses. Differs from S3_ENDPOINT only inside Docker (minio vs localhost).
  S3_PRESIGN_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_PUBLIC_URL: z.string().url(),
  S3_AUTO_CREATE_BUCKET: z.enum(['true', 'false']).default('false'),
});
