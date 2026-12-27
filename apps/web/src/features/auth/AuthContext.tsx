import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, getSession, Session, setSession } from '../../lib/api';
import type { User } from '../../lib/types';

interface Auth {
  user: User | null;
  login(email: string, password: string): Promise<User>;
  register(name: string, email: string, password: string): Promise<User>;
  logout(): void;
}
const Ctx = createContext<Auth>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getSession()?.user ?? null);

  useEffect(() => {
    const sync = () => setUser((prev) => {
      const next = getSession()?.user ?? null;
      return prev?.id === next?.id ? prev : next;
    });
    window.addEventListener('ag:session', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('ag:session', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const start = (s: Session) => {
    setSession(s);
    return s.user;
  };
  const value: Auth = {
    user,
    login: async (email, password) => start(await api.post<Session>('/auth/login', { email, password })),
    register: async (name, email, password) => start(await api.post<Session>('/auth/register', { name, email, password })),
    logout: () => {
      api.post('/auth/logout').catch(() => {});
      setSession(null);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
