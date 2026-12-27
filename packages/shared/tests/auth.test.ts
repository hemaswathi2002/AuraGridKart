import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { requireAdmin, requireInternal, verifyAccessToken } from '../src/auth';

const request = (headers: Record<string, string>) => ({ header: (n: string) => headers[n] }) as any;
const next = () => {};

describe('auth helpers', () => {
  const key = 'a-test-secret-of-enough-length';
  it('accepts a valid token and rejects a forged one', () => {
    const token = jwt.sign({ role: 'admin', email: 'x@y.z' }, key, { subject: 'u1' });
    expect(verifyAccessToken(token, key)).toEqual({ id: 'u1', role: 'admin', email: 'x@y.z' });
    expect(() => verifyAccessToken(token, key + 'x')).toThrow(/expired/);
  });
  it('blocks customers from admin routes', () => {
    expect(() => requireAdmin({ user: { role: 'customer' } } as any, {} as any, next)).toThrow(/Admin/);
  });
  it('requires the exact internal key', () => {
    expect(() => requireInternal(key)(request({}), {} as any, next)).toThrow();
    expect(() => requireInternal(key)(request({ 'x-internal-key': key }), {} as any, next)).not.toThrow();
  });
});
