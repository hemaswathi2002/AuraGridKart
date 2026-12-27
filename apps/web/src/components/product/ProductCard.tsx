import { ShoppingCart, Star, Truck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../features/cart/CartContext';
import { deliveryDate, formatPrice, percentOff } from '../../lib/format';
import type { Product } from '../../lib/types';
import { Skeleton } from '../ui/States';

export function Rating({ value, count }: { value: number; count: number }) {
  if (!count) return <span className="text-xs text-slate-400">No ratings yet</span>;
  return (
    <span className="flex items-center gap-1 text-xs text-slate-500" aria-label={`Rated ${value} out of 5 by ${count} people`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={13} aria-hidden className={n <= Math.round(value) ? 'fill-deal text-deal' : 'text-slate-300'} />
      ))}
      <span aria-hidden>{value.toFixed(1)} ({count})</span>
    </span>
  );
}

export function Price({ price, mrp, large = false }: { price: number; mrp: number; large?: boolean }) {
  const off = percentOff(price, mrp);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold ${large ? 'text-3xl' : 'text-lg'}`}>{formatPrice(price)}</span>
      {off > 0 && (
        <>
          <s className="text-sm text-slate-400"><span className="sr-only">MRP </span>{formatPrice(mrp)}</s>
          <span className="text-sm font-semibold text-success">{off}% off</span>
        </>
      )}
    </p>
  );
}

export function ProductCard({ product: p }: { product: Product }) {
  const { add } = useCart();
  const [busy, setBusy] = useState(false);
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:shadow-lift">
      <Link to={`/products/${p.slug}`} className="block aspect-square overflow-hidden bg-slate-100">
        <img src={p.image_url ?? '/favicon.svg'} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{p.brand}</p>
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5">
          <Link to={`/products/${p.slug}`} className="hover:text-aura">{p.name}</Link>
        </h3>
        <Rating value={p.rating} count={p.rating_count} />
        <Price price={p.price} mrp={p.mrp} />
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <Truck size={14} aria-hidden /> Free delivery by {deliveryDate(p.delivery_days)}
        </p>
        <button
          className="btn-secondary mt-auto w-full !px-2"
          disabled={busy || p.stock === 0}
          onClick={async () => {
            setBusy(true);
            await add(p);
            setBusy(false);
          }}
        >
          <ShoppingCart size={16} aria-hidden /> {p.stock === 0 ? 'Out of stock' : 'Add to Cart'}
        </button>
      </div>
    </article>
  );
}

export const grid = 'grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4';
export const GridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div className={grid} aria-busy="true" aria-label="Loading products">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="card overflow-hidden">
        <Skeleton className="aspect-square !rounded-none" />
        <div className="space-y-2 p-4">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-11" />
        </div>
      </div>
    ))}
  </div>
);
