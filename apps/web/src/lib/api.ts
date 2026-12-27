import type { User } from './types';

const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const KEY = 'ag.session';

export interface Session {
  user: User;
  access_token: string;
  refresh_token: string;
}

export interface Meta {
  page: number;
  limit: number;
  total: number;
  brands?: string[];
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export function getSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function setSession(session: Session | null) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('ag:session'));
}

let refreshing: Promise<boolean> | null = null;

/** One refresh at a time, shared by every request that hit a 401. */
function refresh(): Promise<boolean> {
  refreshing ??= (async () => {
    const session = getSession();
    if (!session) return false;
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    if (res.ok) {
      setSession({ ...session, access_token: (await res.json()).data.access_token });
      return true;
    }
    if (res.status === 401) setSession(null);
    return false;
  })()
    .catch(() => false)
    .finally(() => (refreshing = null));
  return refreshing;
}

export async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
  retried = false,
): Promise<{ data: T; meta?: Meta }> {
  const token = getSession()?.access_token;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 401 && token && !retried && (await refresh())) return request(path, options, true);
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new ApiError(res.status, json?.error?.code ?? 'ERROR', json?.error?.message ?? 'Something went wrong');
  }
  return json;
}

export const api = {
  get: async <T>(path: string) => (await request<T>(path)).data,
  post: async <T>(path: string, body?: unknown) => (await request<T>(path, { method: 'POST', body: body ?? {} })).data,
  put: async <T>(path: string, body: unknown) => (await request<T>(path, { method: 'PUT', body })).data,
  patch: async <T>(path: string, body: unknown) => (await request<T>(path, { method: 'PATCH', body })).data,
  del: async <T>(path: string, body?: unknown) => (await request<T>(path, { method: 'DELETE', body })).data,
};
