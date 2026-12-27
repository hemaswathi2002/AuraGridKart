import cors from 'cors';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Logger, requireAdmin, requireAuth, sendError } from '@auragrid/shared';
import { env } from '../config/env';
import { proxyTo } from '../middleware/proxy';

const limiter = (limit: number) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => sendError(res, 429, 'RATE_LIMITED', 'Too many requests, please wait a minute'),
  });

export function routes(log: Logger): Router {
  const r = Router();
  const to = (url: string) => proxyTo(url, log);
  const auth = requireAuth(env.JWT_ACCESS_SECRET);
  const admin = [auth, requireAdmin];
  const v1 = '/api/v1';

  r.use(cors({ origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()), exposedHeaders: ['x-request-id'] }));
  r.use(limiter(600));
  r.use([`${v1}/auth/login`, `${v1}/auth/register`], limiter(20));

  r.use([`${v1}/auth/me`, `${v1}/auth/logout`], auth);
  r.use(`${v1}/auth`, to(env.AUTH_URL));
  r.use(`${v1}/users`, auth, to(env.USER_URL));
  r.use([`${v1}/products`, `${v1}/categories`], to(env.CATALOG_URL));
  r.use(`${v1}/cart`, auth, to(env.CART_URL));
  r.use(`${v1}/orders`, auth, to(env.ORDER_URL));
  r.use(`${v1}/payments`, auth, to(env.PAYMENT_URL));
  r.use(`${v1}/media`, ...admin, to(env.MEDIA_URL));

  r.use(`${v1}/admin/users`, ...admin, to(env.USER_URL));
  r.use([`${v1}/admin/products`, `${v1}/admin/categories`], ...admin, to(env.CATALOG_URL));
  r.use([`${v1}/admin/orders`, `${v1}/admin/dashboard`], ...admin, to(env.ORDER_URL));
  return r;
}
