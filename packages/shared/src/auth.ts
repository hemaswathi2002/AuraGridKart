import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { forbidden, unauthorized } from './errors';

export function verifyAccessToken(token: string, secretKey: string) {
  try {
    const p = jwt.verify(token, secretKey, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    return { id: String(p.sub), role: p.role as 'customer' | 'admin', email: String(p.email) };
  } catch {
    throw unauthorized('Your session has expired, please sign in again');
  }
}

export const requireAuth =
  (secretKey: string): RequestHandler =>
  (req, _res, next) => {
    const header = req.header('authorization') ?? '';
    if (!header.startsWith('Bearer ')) throw unauthorized();
    req.user = verifyAccessToken(header.slice(7), secretKey);
    next();
  };

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw forbidden('Admin access required');
  next();
};

/** Guards /internal/* routes. The gateway never proxies these and strips the header from clients. */
export const requireInternal =
  (key: string): RequestHandler =>
  (req, _res, next) => {
    const given = Buffer.from(req.header('x-internal-key') ?? '');
    const expected = Buffer.from(key);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw forbidden();
    next();
  };
