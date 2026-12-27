import { PackageOpen } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, ListSkeleton, Pager } from '../components/ui/States';
import { StatusPill } from '../features/order/status';
import { formatDateTime, formatPrice, orderCode } from '../lib/format';
import type { Order } from '../lib/types';
import { useApi } from '../lib/useApi';

export default function Orders() {
  const [page, setPage] = useState(1);
  const { data, meta, error, loading, reload } = useApi<Order[]>(`/orders?page=${page}&limit=10`);

  return (
    <div className="page max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold">My orders</h1>
      {loading && <ListSkeleton />}
      {error && <ErrorState message={error} retry={reload} />}
      {data?.length === 0 && (
        <EmptyState icon={PackageOpen} title="No orders yet" text="When you place an order you can track it here."><Link to="/products" className="btn-primary">Start shopping</Link></EmptyState>
      )}
      <ul className="space-y-3">
        {data?.map((o) => (
          <li key={o.id}>
            <Link to={`/orders/${o.id}`} className="card flex gap-4 p-4 transition hover:shadow-lift">
              <img src={o.items[0]?.image_url ?? '/favicon.svg'} alt="" className="h-20 w-20 rounded-btn object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{orderCode(o.id)}</strong>
                  <StatusPill status={o.status} />
                </div>
                <p className="truncate text-sm text-slate-600">{o.items.map((i) => i.name).join(', ')}</p>
                <p className="mt-1 text-sm text-slate-500">{formatDateTime(o.created_at)} · <strong className="text-navy">{formatPrice(o.total)}</strong></p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {meta && <Pager page={page} limit={meta.limit} total={meta.total} onPage={setPage} />}
    </div>
  );
}
