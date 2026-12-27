import { Check } from 'lucide-react';
import { formatDateTime } from '../../lib/format';
import type { Order, OrderStatus } from '../../lib/types';

export const FLOW: OrderStatus[] = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
export const LABEL: Record<OrderStatus, string> = {
  placed: 'Placed', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};
export const PAYMENT_LABEL = { COD: 'Cash on delivery', MOCK_UPI: 'UPI (mock)', MOCK_CARD: 'Card (mock)' };

export function StatusPill({ status }: { status: OrderStatus }) {
  const tone = status === 'delivered' ? 'bg-green-50 text-green-700' : status === 'cancelled' ? 'bg-red-50 text-red-700' : 'bg-aura-soft text-aura';
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{LABEL[status]}</span>;
}

export function Timeline({ order }: { order: Order }) {
  const at = (s: OrderStatus) => order.history?.find((h) => h.status === s)?.created_at;
  const current = FLOW.indexOf(order.status);
  // A cancelled order shows only what really happened.
  const steps = order.status === 'cancelled' ? (order.history ?? []).map((h) => h.status) : FLOW;
  return (
    <ol>
      {steps.map((s, i) => {
        const done = order.status === 'cancelled' || i <= current;
        const last = i === steps.length - 1;
        return (
          <li key={s} className="flex gap-3" aria-current={s === order.status ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <span className={`grid h-7 w-7 place-items-center rounded-full ${done ? (s === 'cancelled' ? 'bg-red-600 text-white' : 'bg-success text-white') : 'border-2 border-slate-200 bg-white'}`}>
                {done && <Check size={15} aria-hidden />}
              </span>
              {!last && <span className={`h-8 w-0.5 ${i < current || order.status === 'cancelled' ? 'bg-success' : 'bg-slate-200'}`} />}
            </div>
            <div className="pt-0.5">
              <p className={`text-sm font-medium ${done ? '' : 'text-slate-400'}`}>{LABEL[s]}</p>
              {at(s) && <p className="text-xs text-slate-500">{formatDateTime(at(s)!)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
