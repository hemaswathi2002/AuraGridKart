import { useState } from 'react';
import { EmptyState, ErrorState, ListSkeleton, Pager } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { FLOW, LABEL, PAYMENT_LABEL, StatusPill } from '../../features/order/status';
import { api } from '../../lib/api';
import { formatDateTime, formatPrice, orderCode } from '../../lib/format';
import type { Order, OrderStatus } from '../../lib/types';
import { useApi } from '../../lib/useApi';

const ALL: OrderStatus[] = [...FLOW, 'cancelled'];

export default function AdminOrders() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const query = new URLSearchParams({ page: String(page), limit: '15', ...(status ? { status } : {}), ...(search ? { search } : {}) });
  const { data, meta, error, loading, reload } = useApi<Order[]>(`/admin/orders?${query}`);
  const toast = useToast();

  async function change(o: Order, next: string) {
    if (next === 'cancelled' && !window.confirm(`Cancel ${orderCode(o.id)}?`)) return;
    try {
      await api.patch(`/admin/orders/${o.id}/status`, { status: next });
      toast.success(`${orderCode(o.id)} is now ${LABEL[next as OrderStatus].toLowerCase()}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
    reload();
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex flex-wrap gap-2">
          <input className="input w-56" placeholder="Name, email or order id" aria-label="Search orders" value={search} onChange={(e) => { setSearch(e.target.value.replace(/^AG-/i, '')); setPage(1); }} />
          <select className="input w-44" aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {ALL.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
          </select>
        </div>
      </div>
      {loading && <ListSkeleton rows={5} />}
      {error && <ErrorState message={error} retry={reload} />}
      {data?.length === 0 && <EmptyState title="No orders found" />}
      {!!data?.length && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
              <tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Change status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((o) => (
                <tr key={o.id}>
                  <td className="p-3"><strong className="block">{orderCode(o.id)}</strong><span className="text-slate-400">{formatDateTime(o.created_at)}</span></td>
                  <td className="p-3"><span className="block">{o.customer_name}</span><span className="text-slate-400">{o.customer_email}</span></td>
                  <td className="max-w-[220px] truncate p-3" title={o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}>{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</td>
                  <td className="p-3"><strong className="block">{formatPrice(o.total)}</strong><span className="text-slate-400">{PAYMENT_LABEL[o.payment_method]} · {o.payment_status}</span></td>
                  <td className="p-3"><StatusPill status={o.status} /></td>
                  <td className="p-3">
                    <select className="input w-44" aria-label={`Change status of ${orderCode(o.id)}`} value={o.status} disabled={o.status === 'delivered' || o.status === 'cancelled'} onChange={(e) => change(o, e.target.value)}>
                      {ALL.map((s) => <option key={s} value={s} disabled={s !== 'cancelled' && FLOW.indexOf(s) < FLOW.indexOf(o.status)}>{LABEL[s]}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {meta && <Pager page={page} limit={meta.limit} total={meta.total} onPage={setPage} />}
    </>
  );
}
