import { LayoutDashboard, LogOut, Package, ShoppingBag, Store } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from '../../components/layout/Layout';
import { useAuth } from '../../features/auth/AuthContext';

const links = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const link = 'flex min-h-[44px] items-center gap-2.5 whitespace-nowrap rounded-btn px-3 text-sm font-medium';
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-navy p-3 text-white md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col">
        <div className="mb-3 px-2"><Logo /></div>
        <nav className="flex gap-1 overflow-x-auto md:flex-1 md:flex-col" aria-label="Admin">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `${link} ${isActive ? 'bg-aura' : 'text-slate-300 hover:bg-white/10'}`}>
              <l.icon size={18} aria-hidden /> {l.label}
            </NavLink>
          ))}
          <Link to="/" className={`${link} text-slate-300 hover:bg-white/10`}><Store size={18} aria-hidden /> View store</Link>
          <button onClick={logout} className={`${link} text-slate-300 hover:bg-white/10`}><LogOut size={18} aria-hidden /> Sign out</button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1"><div className="page"><Outlet /></div></main>
    </div>
  );
}
