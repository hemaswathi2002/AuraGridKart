import { IndianRupee, Package, ShoppingBag, Truck, Users } from 'lucide-react';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { formatPrice } from '../../lib/format';
import { useApi } from '../../lib/useApi';

interface Stats {
  total_orders: number;
  open_orders: number;
  revenue: number;
  products: number;
  users: number;
}

export default function Dashboard() {
  const { data, error, loading, reload } = useApi<Stats>('/admin/dashboard/stats');
  const cards = data && [
    { label: 'Revenue', value: formatPrice(data.revenue), icon: IndianRupee, hint: 'Paid and COD orders, excluding cancelled' },
    { label: 'Orders', value: data.total_orders, icon: ShoppingBag },
    { label: 'Open orders', value: data.open_orders, icon: Truck },
    { label: 'Active products', value: data.products, icon: Package },
    { label: 'Users', value: data.users, icon: Users },
  ];
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Dashboard</h1>
      {error && <ErrorState message={error} retry={reload} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-28" />)}
        {cards?.map((c) => (
          <div key={c.label} className="card p-5">
            <p className="flex items-center justify-between text-sm text-slate-500">{c.label} <c.icon size={18} className="text-aura" aria-hidden /></p>
            <p className="mt-2 text-3xl font-bold">{c.value}</p>
            {c.hint && <p className="mt-1 text-xs text-slate-400">{c.hint}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
