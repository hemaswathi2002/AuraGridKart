import { LayoutGrid, Package, ShoppingCart, Store, User } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { useCart } from '../../features/cart/CartContext';
import type { Category } from '../../lib/types';
import { useApi } from '../../lib/useApi';
import { categoryIcon } from './categoryIcons';
import { SearchBar } from './SearchBar';

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 text-white" aria-label="AuraGridKart home">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className="text-lg font-bold tracking-tight">AuraGrid</span>
    </Link>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const ref = useRef<HTMLDetailsElement>(null);
  const location = useLocation();
  useEffect(() => {
    ref.current?.removeAttribute('open');
  }, [location]);

  if (!user) {
    return (
      <Link to="/login" className="flex min-h-[44px] items-center gap-2 rounded-btn px-3 text-sm font-medium hover:bg-white/10">
        <User size={20} aria-hidden /> <span>Sign in</span>
      </Link>
    );
  }
  const item = 'block w-full rounded-btn px-3 py-2.5 text-left text-sm hover:bg-aura-soft';
  return (
    <details ref={ref} className="relative">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded-btn px-3 text-sm font-medium hover:bg-white/10">
        <User size={20} aria-hidden />
        <span className="hidden max-w-[120px] truncate sm:inline">{user.name.split(' ')[0]}</span>
        <span className="sr-only">Account menu</span>
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-card border border-slate-100 bg-white p-2 text-navy shadow-lift">
        <Link to="/orders" className={item}>My orders</Link>
        <Link to="/account" className={item}>Account &amp; addresses</Link>
        {user.role === 'admin' && <Link to="/admin" className={item}>Admin dashboard</Link>}
        <button className={item} onClick={logout}>Sign out</button>
      </div>
    </details>
  );
}

function CategoryStrip() {
  const { data, loading } = useApi<Category[]>('/categories');
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const active = pathname === '/products' ? params.get('category') : null;
  return (
    <nav aria-label="Categories" className="border-b border-slate-100 bg-white">
      <ul className="page flex gap-2 overflow-x-auto !py-2 [scrollbar-width:none] lg:justify-center">
        {loading && Array.from({ length: 8 }, (_, i) => <li key={i} className="skeleton h-14 w-20 shrink-0" />)}
        {data?.map((c) => {
          const Icon = categoryIcon(c.slug);
          return (
            <li key={c.id} className="shrink-0">
              <Link
                to={`/products?category=${c.slug}`}
                aria-current={active === c.slug ? 'page' : undefined}
                className={`flex min-w-[84px] flex-col items-center gap-1 rounded-btn px-3 py-2 text-xs font-medium hover:bg-aura-soft hover:text-aura ${active === c.slug ? 'bg-aura-soft text-aura' : 'text-slate-600'}`}
              >
                <Icon size={20} aria-hidden />
                <span className="whitespace-nowrap">{c.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Layout() {
  const { count } = useCart();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const browsing = pathname === '/' || pathname === '/products';

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <header className="sticky top-0 z-40 bg-navy text-white">
        <div className="page flex flex-wrap items-center gap-x-4 gap-y-2 !py-3 md:flex-nowrap">
          <Logo />
          <div className="order-last w-full md:order-none md:mx-auto md:max-w-2xl">
            <SearchBar />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <span className="hidden items-center gap-2 px-3 text-sm text-slate-400 lg:flex" title="Seller accounts arrive in v2">
              <Store size={18} aria-hidden /> Sell <span className="rounded bg-white/10 px-1.5 text-[10px] uppercase">Soon</span>
            </span>
            <NavLink to="/cart" className="relative flex min-h-[44px] items-center gap-2 rounded-btn px-3 text-sm font-medium hover:bg-white/10" aria-label={`Cart, ${count} items`}>
              <ShoppingCart size={20} aria-hidden />
              <span className="hidden sm:inline">Cart</span>
              {count > 0 && <span className="absolute right-0 top-1 min-w-[18px] rounded-full bg-deal px-1 text-center text-[11px] font-bold leading-[18px] text-navy">{count}</span>}
            </NavLink>
            <AccountMenu />
          </div>
        </div>
      </header>
      {browsing && <CategoryStrip />}
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-12 border-t border-slate-100 bg-white">
        <div className="page flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
          <p>AuraGridKart is a learning project. No real orders or payments.</p>
          <div className="flex gap-5">
            <Link to="/products" className="flex items-center gap-1.5 hover:text-aura"><LayoutGrid size={16} aria-hidden /> All products</Link>
            <Link to="/orders" className="flex items-center gap-1.5 hover:text-aura"><Package size={16} aria-hidden /> Orders</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
