import { AppError } from './errors';
import type { PageMeta } from './http';

export interface CallOptions {
  method?: string;
  body?: unknown;
  requestId: string;
}

/** Service-to-service calls. Upstream 4xx errors are passed through; outages become 503. */
export function serviceClient(baseUrl: string, internalKey: string) {
  async function raw<T>(path: string, opts: CallOptions): Promise<{ data: T; meta?: PageMeta }> {
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        method: opts.method ?? 'GET',
        headers: {
          'x-internal-key': internalKey,
          'x-request-id': opts.requestId,
          ...(opts.body ? { 'content-type': 'application/json' } : {}),
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new AppError(503, 'UPSTREAM_UNAVAILABLE', 'A service is temporarily unavailable, please retry');
    }
    const json = (await res.json().catch(() => null)) as any;
    if (!res.ok || !json?.success) {
      const status = res.status >= 500 ? 503 : res.status;
      throw new AppError(status, json?.error?.code ?? 'UPSTREAM_ERROR', json?.error?.message ?? 'Upstream error');
    }
    return json;
  }
  return {
    raw,
    call: async <T>(path: string, opts: CallOptions): Promise<T> => (await raw<T>(path, opts)).data,
  };
}
