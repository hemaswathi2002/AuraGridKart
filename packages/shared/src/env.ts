import { z } from 'zod';

export const baseEnv = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SERVICE_PORT: z.coerce.number().int().positive(),
};

export const secret = z.string().min(16, 'must be at least 16 characters');

/** Validates process.env once at boot. Fails fast with a readable message. */
export function loadEnv<T extends z.ZodRawShape>(shape: T): z.infer<z.ZodObject<T>> {
  const result = z.object(shape).safeParse(process.env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    console.error(JSON.stringify({ level: 'error', msg: 'invalid environment', problems }));
    process.exit(1);
  }
  if (process.env.NODE_ENV === 'production') {
    const placeholders = Object.keys(shape).filter((k) => process.env[k]?.includes('change-me'));
    if (placeholders.length) {
      console.error(JSON.stringify({ level: 'error', msg: 'placeholder secrets in production', keys: placeholders }));
      process.exit(1);
    }
  }
  return result.data as z.infer<z.ZodObject<T>>;
}
