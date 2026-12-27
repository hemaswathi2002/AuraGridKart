import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler, RequestHandler, Response } from 'express';
import { z, ZodError } from 'zod';
import { AppError } from './errors';
import type { Logger } from './logger';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
      user?: { id: string; role: 'customer' | 'admin'; email: string };
    }
  }
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  [key: string]: unknown;
}

export function send(res: Response, data: unknown, status = 200, meta?: PageMeta): void {
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}), request_id: res.req.requestId });
}

export function sendError(res: Response, status: number, code: string, message: string): void {
  res.status(status).json({ success: false, error: { code, message }, request_id: res.req.requestId });
}

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const uuid = z.string().uuid('must be a valid id');
export const idParam = z.object({ id: uuid });

export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.header('x-request-id');
  req.requestId = incoming && /^[\w-]{8,64}$/.test(incoming) ? incoming : randomUUID();
  res.setHeader('x-request-id', req.requestId);
  next();
};

export const requestLogger =
  (log: Logger): RequestHandler =>
  (req, res, next) => {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const path = req.originalUrl.split('?')[0];
      if (path === '/health' && res.statusCode < 400) return;
      log.info('request', {
        request_id: req.requestId,
        method: req.method,
        path,
        status: res.statusCode,
        duration_ms: Math.round(Number(process.hrtime.bigint() - started) / 1e6),
        user_id: req.user?.id,
      });
    });
    next();
  };

export const notFoundHandler: RequestHandler = (_req, res) => sendError(res, 404, 'NOT_FOUND', 'Route not found');

export const errorHandler =
  (log: Logger): ErrorRequestHandler =>
  (err, req, res, _next) => {
    if (err instanceof ZodError) {
      const message = err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
      return sendError(res, 400, 'VALIDATION_ERROR', message);
    }
    if (err instanceof AppError) return sendError(res, err.status, err.code, err.message);
    if (err?.type === 'entity.parse.failed') return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid JSON body');
    if (err?.type === 'entity.too.large') return sendError(res, 400, 'VALIDATION_ERROR', 'Request body is too large');
    if (err?.code === '23505') return sendError(res, 409, 'DUPLICATE', 'That value already exists');
    if (err?.code === '23503') return sendError(res, 409, 'IN_USE', 'This record is linked to other data');
    log.error('unhandled error', { request_id: req.requestId, error: String(err?.stack ?? err) });
    sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong on our side');
  };
