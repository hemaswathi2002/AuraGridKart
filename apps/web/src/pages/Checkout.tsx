import { Banknote, CreditCard, Plus, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PriceSummary } from '../components/cart/Cart';
import { EmptyState, ErrorState, ListSkeleton } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useCart } from '../features/cart/CartContext';
import { AddressForm } from '../features/order/AddressForm';
import { MockPayment, PendingPayment } from '../features/order/MockPayment';
import { api } from '../lib/api';
import { formatPrice } from '../lib/format';
import type { Address, Order, PaymentMethod } from '../lib/types';
import { useApi } from '../lib/useApi';

const METHODS = [
  { id: 'COD', label: 'Cash on delivery', hint: 'Pay when it arrives', icon: Banknote },
  { id: 'MOCK_UPI', label: 'UPI (mock)', hint: 'Simulated payment', icon: Smartphone },
  { id: 'MOCK_CARD', label: 'Card (mock)', hint: 'Simulated payment, no card details needed', icon: CreditCard },
] as const;

export default function Checkout() {
  const { items, count, subtotal, savings, loading, reload } = useCart();
  const addresses = useApi<Address[]>('/users/me/addresses?limit=50');
  const [chosen, setChosen] = useState('');
  const [adding, setAdding] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('COD');
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState<PendingPayment | null>(null);
  const navigate = useNavigate();
  const toast = useToast();

  const addressId = chosen || addresses.data?.[0]?.id || '';
  const done = (orderId: string) => navigate(`/orders/${orderId}`, { replace: true });

  async function placeOrder() {
    setBusy(true);
    try {
      const order = await api.post<Order>('/orders', { address_id: addressId, payment_method: method });
      if (method === 'COD') {
        toast.success('Order placed');
        await reload();
        done(order.id);
      } else {
        // Keep this screen (with its summary) until the payment is settled.
        setPayment({ orderId: order.id, method, amount: order.total });
      }
    } catch (e) {
      toast.error((e as Error).message);
      await reload();
      setBusy(false);
    }
  }

  if (!payment && loading) return <div className="page"><ListSkeleton /></div>;
  if (!payment && !items.length) {
    return (
      <div className="page">
        <EmptyState title="Nothing to check out" text="Add something to your cart first."><Link to="/products" className="btn-primary">Browse products</Link></EmptyState>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="mb-5 text-2xl font-bold">Checkout</h1>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">1. Delivery address</h2>
            {addresses.loading && <ListSkeleton rows={1} />}
            {addresses.error && <ErrorState message={addresses.error} retry={addresses.reload} />}
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.data?.map((a) => (
                <label key={a.id} className={`flex cursor-pointer gap-3 rounded-btn border-2 p-3 text-sm ${a.id === addressId ? 'border-aura bg-aura-soft' : 'border-slate-200'}`}>
                  <input type="radio" name="address" className="mt-1 accent-aura" checked={a.id === addressId} onChange={() => setChosen(a.id)} />
                  <span>{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />Phone: {a.phone}</span>
                </label>
              ))}
            </div>
            {addresses.data && (adding || !addresses.data.length ? (
              <div className="mt-4">
                <AddressForm
                  onSaved={(a) => { setChosen(a.id); setAdding(false); addresses.reload(); }}
                  onCancel={addresses.data.length ? () => setAdding(false) : undefined}
                />
              </div>
            ) : (
              <button className="btn-secondary mt-4" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> Add new address</button>
            ))}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">2. Payment</h2>
            <div className="space-y-2">
              {METHODS.map((m) => (
                <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-btn border-2 p-3 ${method === m.id ? 'border-aura bg-aura-soft' : 'border-slate-200'}`}>
                  <input type="radio" name="method" className="accent-aura" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <m.icon size={20} className="text-aura" aria-hidden />
                  <span className="text-sm"><strong className="block">{m.label}</strong><span className="text-slate-500">{m.hint}</span></span>
                </label>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">3. Order summary</h2>
            <ul className="divide-y divide-slate-100">
              {items.map((i) => (
                <li key={i.product_id} className="flex items-center gap-3 py-2 text-sm">
                  <img src={i.image_url ?? '/favicon.svg'} alt="" className="h-12 w-12 rounded-lg object-cover" />
                  <span className="flex-1">{i.name} <span className="text-slate-400">× {i.qty}</span></span>
                  <strong>{formatPrice(i.price * i.qty)}</strong>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <PriceSummary count={count} subtotal={subtotal} savings={savings}>
          <button className="btn-primary w-full" disabled={busy || !addressId || !items.length} onClick={placeOrder}>
            {busy ? 'Placing order…' : `Place order · ${formatPrice(subtotal)}`}
          </button>
          {!addressId && <p className="text-xs text-slate-500">Add a delivery address to continue.</p>}
        </PriceSummary>
      </div>
      {payment && <MockPayment payment={payment} onDone={async () => { await reload(); done(payment.orderId); }} />}
    </div>
  );
}
