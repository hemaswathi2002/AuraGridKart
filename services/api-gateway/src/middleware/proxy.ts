import { request } from 'node:http';
import type { RequestHandler } from 'express';
import { Logger, sendError } from '@auragrid/shared';

const HOP_BY_HOP = ['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'host', 'x-internal-key'];

/** Forwards /api/v1/<path> to <target>/<path>. */
export function proxyTo(target: string, log: Logger): RequestHandler {
  return (req, res) => {
    const headers = { ...req.headers, 'x-request-id': req.requestId, 'x-forwarded-for': req.ip };
    for (const h of HOP_BY_HOP) delete (headers as Record<string, unknown>)[h];
    if (req.headers['transfer-encoding']) headers['transfer-encoding'] = req.headers['transfer-encoding'];

    const path = req.originalUrl.replace(/^\/api\/v1/, '');
    const upstream = request(new URL(target), { method: req.method, path, headers, timeout: 10_000 }, (up) => {
      for (const [k, v] of Object.entries(up.headers)) {
        if (v !== undefined && !HOP_BY_HOP.includes(k)) res.setHeader(k, v);
      }
      res.status(up.statusCode ?? 502);
      up.pipe(res);
    });
    upstream.on('timeout', () => upstream.destroy(new Error('upstream timeout')));
    upstream.on('error', (err) => {
      log.error('proxy error', { request_id: req.requestId, target, path, error: err.message });
      if (!res.headersSent) sendError(res, 503, 'UPSTREAM_UNAVAILABLE', 'This service is temporarily unavailable');
      else res.destroy();
    });
    req.pipe(upstream);
  };
}
