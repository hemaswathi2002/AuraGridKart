import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { MAX_QTY } from '../../features/cart/CartContext';
import { formatPrice } from '../../lib/format';

export function QtyStepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  const btn = 'grid h-11 w-11 place-items-center hover:bg-aura-soft disabled:opacity-30';
  return (
    <div className="inline-flex items-center overflow-hidden rounded-btn border border-slate-200 bg-white">
      <button type="button" className={btn} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={`Decrease quantity of ${label}`}>
        <Minus size={16} />
      </button>
      <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" className={btn} disabled={value >= Math.min(max, MAX_QTY)} onClick={() => onChange(value + 1)} aria-label={`Increase quantity of ${label}`}>
        <Plus size={16} />
      </button>
    </div>
  );
}

export function PriceSummary({ count, subtotal, savings, children }: { count: number; subtotal: number; savings: number; children?: ReactNode }) {
  return (
    <aside className="card h-fit space-y-3 p-5 lg:sticky lg:top-24">
      <h2 className="font-semibold">Price details</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between"><dt>Total MRP ({count} items)</dt><dd>{formatPrice(subtotal + savings)}</dd></div>
        <div className="flex justify-between text-success"><dt>Discount</dt><dd>−{formatPrice(savings)}</dd></div>
        <div className="flex justify-between"><dt>Delivery</dt><dd className="text-success">Free</dd></div>
        <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold"><dt>You pay</dt><dd>{formatPrice(subtotal)}</dd></div>
      </dl>
      {savings > 0 && <p className="rounded-btn bg-green-50 p-3 text-sm font-medium text-success">You save {formatPrice(savings)} on this order</p>}
      <p className="text-xs text-slate-500">No extra charges at checkout.</p>
      {children}
    </aside>
  );
}
