import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../features/auth/AuthContext';

export default function Login({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const signup = mode === 'register';

  if (user && !busy) return <Navigate to={from} replace />;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const value = (k: string) => String(f.get(k) ?? '');
    setBusy(true);
    setError('');
    try {
      const u = signup ? await register(value('name'), value('email'), value('password')) : await login(value('email'), value('password'));
      toast.success(signup ? 'Welcome to AuraGrid' : `Welcome back, ${u.name.split(' ')[0]}`);
      navigate(from === '/' && u.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="page flex justify-center py-10">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="text-2xl font-bold">{signup ? 'Create your account' : 'Sign in'}</h1>
        {signup && <label className="block"><span className="label">Name</span><input name="name" className="input" required minLength={2} autoComplete="name" /></label>}
        <label className="block"><span className="label">Email</span><input name="email" type="email" className="input" required autoComplete="email" /></label>
        <label className="block">
          <span className="label">Password</span>
          <input name="password" type="password" className="input" required minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} />
          {signup && <span className="mt-1 block text-xs text-slate-500">At least 8 characters.</span>}
        </label>
        {error && <p role="alert" className="rounded-btn bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
        <p className="text-center text-sm text-slate-500">
          {signup ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={signup ? '/login' : '/register'} state={location.state} className="font-semibold text-aura">{signup ? 'Sign in' : 'Create one'}</Link>
        </p>
      </form>
    </div>
  );
}
