import { ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PriceSummary, QtyStepper } from '../components/cart/Cart';
import { Price } from '../components/product/ProductCard';
import { EmptyState, ErrorState, ListSkeleton } from '../components/ui/States';
import { useCart } from '../features/cart/CartContext';
import { deliveryDate } from '../lib/format';

export default function CartPage() {
  const { items, count, subtotal, savings, loading, error, setQty, remove, reload } = useCart();

  if (loading && !items.length) return <div className="page"><ListSkeleton /></div>;
  if (error && !items.length) return <div className="page"><ErrorState message={error} retry={reload} /></div>;
  if (!items.length) {
    return (
      <div className="page">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Items you add will wait here for you.">
          <Link to="/products" className="btn-primary">Start shopping</Link>
        </EmptyState>
      </div>
    );
  }
  const blocked = items.some((i) => !i.available);

  return (
    <div className="page">
      <h1 className="mb-5 text-2xl font-bold">Your cart</h1>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.product_id} className="card flex gap-4 p-4">
              <Link to={`/products/${i.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-btn bg-slate-100 sm:h-28 sm:w-28">
                <img src={i.image_url ?? '/favicon.svg'} alt={i.name} className="h-full w-full object-cover" />
              </Link>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs uppercase text-slate-400">{i.brand}</p>
                <Link to={`/products/${i.slug}`} className="line-clamp-2 text-sm font-medium hover:text-aura">{i.name}</Link>
                <Price price={i.price} mrp={i.mrp} />
                {i.available ? (
                  <p className="text-xs text-slate-500">Delivery by {deliveryDate(i.delivery_days)}</p>
                ) : (
                  <p className="text-xs font-medium text-red-600">{i.stock ? `Only ${i.stock} left, reduce the quantity` : 'No longer available, please remove'}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <QtyStepper value={i.qty} max={Math.max(i.stock, 1)} label={i.name} onChange={(n) => setQty(i.product_id, n)} />
                  {!i.available && i.stock > 0 && <button className="btn-secondary" onClick={() => setQty(i.product_id, Math.min(i.stock, 10))}>Set to {Math.min(i.stock, 10)}</button>}
                  <button className="flex min-h-[44px] items-center gap-1.5 text-sm text-slate-500 hover:text-red-600" onClick={() => remove(i.product_id)}>
                    <Trash2 size={16} aria-hidden /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <PriceSummary count={count} subtotal={subtotal} savings={savings}>
          {blocked ? (
            <button className="btn-primary w-full" disabled>Fix items to continue</button>
          ) : (
            <Link to="/checkout" className="btn-primary w-full">Checkout</Link>
          )}
        </PriceSummary>
      </div>
    </div>
  );
}
