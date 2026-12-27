import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorState, ListSkeleton } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { MockPayment } from '../features/order/MockPayment';
import { PAYMENT_LABEL, StatusPill, Timeline } from '../features/order/status';
import { api } from '../lib/api';
import { formatDay, formatPrice, orderCode } from '../lib/format';
import type { Order } from '../lib/types';
import { useApi } from '../lib/useApi';

export default function OrderDetail() {
  const { id } = useParams();
  const { data: o, error, loading, reload } = useApi<Order>(`/orders/${encodeURIComponent(id!)}`);
  const [paying, setPaying] = useState(false);
  const toast = useToast();
  const open = !!o && o.status !== 'delivered' && o.status !== 'cancelled';

  // Keeps the tracking timeline current without a manual refresh.
  useEffect(() => {
    if (!open) return;
    const t = setInterval(reload, 15_000);
    return () => clearInterval(t);
  }, [open, reload]);

  if (loading) return <div className="page"><ListSkeleton /></div>;
  if (!o) return <div className="page"><ErrorState message={error ?? 'Order not found'} retry={reload} /></div>;

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await api.post(`/orders/${o!.id}/cancel`);
      toast.success('Order cancelled');
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  const unpaid = o.payment_method !== 'COD' && open && o.payment_status !== 'paid';

  return (
    <div className="page max-w-4xl">
      <Link to="/orders" className="text-sm text-slate-500 hover:text-aura">← All orders</Link>
      <div className="mb-5 mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Order {orderCode(o.id)}</h1>
        <div className="flex items-center gap-2">
          <StatusPill status={o.status} />
          <button onClick={reload} className="grid h-11 w-11 place-items-center rounded-btn hover:bg-white" aria-label="Refresh status"><RefreshCw size={18} /></button>
        </div>
      </div>
      {unpaid && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-amber-300 bg-amber-50 p-4 text-sm">
          <span>Payment {o.payment_status === 'failed' ? 'failed' : 'is pending'}. We pack the order once it is paid.</span>
          <button className="btn-primary" onClick={() => setPaying(true)}>Pay {formatPrice(o.total)}</button>
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="mb-1 font-semibold">Tracking</h2>
            {open && <p className="mb-4 text-sm text-success">Expected by {formatDay(new Date(o.expected_delivery))}</p>}
            <div className="mt-3"><Timeline order={o} /></div>
          </section>
          <section className="card divide-y divide-slate-100 px-5">
            {o.items.map((i) => (
              <div key={i.product_id} className="flex items-center gap-3 py-4 text-sm">
                <img src={i.image_url ?? '/favicon.svg'} alt="" className="h-16 w-16 rounded-btn object-cover" />
                <Link to={`/products/${i.slug}`} className="flex-1 hover:text-aura">{i.name} <span className="text-slate-400">× {i.qty}</span></Link>
                <strong>{formatPrice(i.price * i.qty)}</strong>
              </div>
            ))}
          </section>
        </div>
        <aside className="card h-fit space-y-4 p-5 text-sm">
          <div>
            <h2 className="font-semibold">Total</h2>
            <p className="text-2xl font-bold">{formatPrice(o.total)}</p>
            <p className="text-slate-500">{PAYMENT_LABEL[o.payment_method]} · {o.payment_status}</p>
          </div>
          <div>
            <h2 className="font-semibold">Delivering to</h2>
            <p className="text-slate-600">{o.address.line1}{o.address.line2 && `, ${o.address.line2}`}<br />{o.address.city}, {o.address.state} {o.address.pincode}<br />{o.address.phone}</p>
          </div>
          {(o.status === 'placed' || o.status === 'packed') && <button className="btn-secondary w-full" onClick={cancel}>Cancel order</button>}
        </aside>
      </div>
      {paying && <MockPayment payment={{ orderId: o.id, method: o.payment_method, amount: o.total }} onDone={() => { setPaying(false); reload(); }} />}
    </div>
  );
}
