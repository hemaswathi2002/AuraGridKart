import { CheckCircle2, CircleAlert } from 'lucide-react';
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

interface Toast {
  id: number;
  text: string;
  kind: 'success' | 'error';
}
const Ctx = createContext<{ success(t: string): void; error(t: string): void }>(null!);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const value = useMemo(
    () => ({ success: (t: string) => push('success', t), error: (t: string) => push('error', t) }),
    [push],
  );
  return (
    <Ctx.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <div key={t.id} className="flex items-center gap-2 rounded-btn bg-navy px-4 py-3 text-sm text-white shadow-lift">
            {t.kind === 'success' ? <CheckCircle2 size={18} className="text-green-400" /> : <CircleAlert size={18} className="text-deal" />}
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
