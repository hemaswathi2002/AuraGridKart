import { useCallback, useEffect, useState } from 'react';
import { Meta, request } from './api';

interface State<T> {
  path: string | null;
  data?: T;
  meta?: Meta;
  error?: string;
}

/** GET with loading/error/retry. Results for a previous path are never shown for a new one. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<State<T>>({ path: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) return;
    let live = true;
    setState((s) => (s.path === path ? { ...s, error: undefined } : { path }));
    request<T>(path)
      .then((r) => live && setState({ path, data: r.data, meta: r.meta }))
      .catch((e: Error) => live && setState({ path, error: e.message }));
    return () => {
      live = false;
    };
  }, [path, tick]);

  const current: State<T> = state.path === path ? state : { path };
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...current, loading: !!path && current.data === undefined && !current.error, reload };
}
