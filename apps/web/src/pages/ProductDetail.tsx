import { Check, MapPin, PackageX, ShoppingCart, Zap } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QtyStepper } from '../components/cart/Cart';
import { grid, Price, ProductCard, Rating } from '../components/product/ProductCard';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { useCart } from '../features/cart/CartContext';
import { deliveryDate } from '../lib/format';
import type { Product, ProductDetail as Detail } from '../lib/types';
import { useApi } from '../lib/useApi';

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: p, error, loading, reload } = useApi<Detail>(`/products/${encodeURIComponent(slug!)}`);
  const related = useApi<Product[]>(p ? `/products/${p.id}/related` : null);
  const { add, ensure } = useCart();
  const navigate = useNavigate();
  const [image, setImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState('');
  const [checked, setChecked] = useState('');

  useEffect(() => {
    setImage(0);
    setQty(1);
    setChecked('');
    if (p) document.title = `${p.name} · AuraGridKart`;
    return () => {
      document.title = 'AuraGridKart';
    };
  }, [p]);

  if (loading) {
    return (
      <div className="page grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-square" />
        <div className="space-y-4"><Skeleton className="h-8" /><Skeleton className="h-6 w-1/2" /><Skeleton className="h-12 w-1/3" /><Skeleton className="h-40" /></div>
      </div>
    );
  }
  if (error || !p) {
    return (
      <div className="page">
        {error?.includes('no longer available') ? (
          <EmptyState icon={PackageX} title="Product not found" text={error}><Link to="/products" className="btn-primary">Browse products</Link></EmptyState>
        ) : (
          <ErrorState message={error ?? 'Unknown error'} retry={reload} />
        )}
      </div>
    );
  }

  const soldOut = p.stock === 0;
  const buyNow = async () => {
    if (await ensure(p, qty)) navigate('/checkout');
  };
  const checkPin = (e: FormEvent) => {
    e.preventDefault();
    setChecked(/^[1-9]\d{5}$/.test(pincode) ? pincode : 'invalid');
  };
  const actions = (
    <>
      <button className="btn-secondary flex-1" disabled={soldOut} onClick={() => add(p, qty)}><ShoppingCart size={17} aria-hidden /> Add to Cart</button>
      <button className="btn-primary flex-1" disabled={soldOut} onClick={buyNow}><Zap size={17} aria-hidden /> Buy Now</button>
    </>
  );

  return (
    <div className="page pb-28 md:pb-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link to="/" className="hover:text-aura">Home</Link> / <Link to={`/products?category=${p.category_slug}`} className="hover:text-aura">{p.category_name}</Link>
      </nav>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="h-fit lg:sticky lg:top-24">
          <div className="card aspect-square overflow-hidden">
            <img src={p.images[image]?.url ?? '/favicon.svg'} alt={p.name} className="h-full w-full object-cover" />
          </div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto p-1">
              {p.images.map((img, i) => (
                <button key={img.id} onClick={() => setImage(i)} aria-label={`Show image ${i + 1}`} aria-pressed={i === image} className={`h-20 w-20 shrink-0 overflow-hidden rounded-btn border-2 ${i === image ? 'border-aura' : 'border-transparent'}`}>
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">{p.brand}</p>
            <h1 className="text-2xl font-bold sm:text-3xl">{p.name}</h1>
            <Rating value={p.rating} count={p.rating_count} />
            <Price price={p.price} mrp={p.mrp} large />
            <p className="text-xs text-slate-500">Inclusive of all taxes. Free delivery.</p>
          </div>

          <div className="card space-y-3 p-4">
            <p className="flex items-center gap-2 text-sm"><MapPin size={17} className="text-aura" aria-hidden /> <strong>Delivery by {deliveryDate(p.delivery_days)}</strong></p>
            <form onSubmit={checkPin} className="flex gap-2">
              <input className="input" inputMode="numeric" maxLength={6} placeholder="Enter pincode" aria-label="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))} />
              <button className="btn-secondary">Check</button>
            </form>
            {checked === 'invalid' && <p role="alert" className="text-sm text-red-600">Enter a valid 6 digit pincode.</p>}
            {checked && checked !== 'invalid' && <p className="text-sm text-success">Delivers to {checked} by {deliveryDate(p.delivery_days)} (estimate).</p>}
          </div>

          <p className={`text-sm font-semibold ${soldOut ? 'text-red-600' : p.stock <= 5 ? 'text-amber-600' : 'text-success'}`}>
            {soldOut ? 'Out of stock' : p.stock <= 5 ? `Only ${p.stock} left` : 'In stock'}
          </p>
          {!soldOut && (
            <div className="flex items-center gap-3 text-sm font-medium">Quantity <QtyStepper value={qty} max={p.stock} onChange={setQty} label={p.name} /></div>
          )}
          <div className="hidden gap-3 md:flex">{actions}</div>

          {!!p.highlights.length && (
            <section>
              <h2 className="mb-2 font-semibold">Highlights</h2>
              <ul className="space-y-1.5 text-sm">
                {p.highlights.map((h) => <li key={h} className="flex gap-2"><Check size={17} className="shrink-0 text-success" aria-hidden /> {h}</li>)}
              </ul>
            </section>
          )}
          <section>
            <h2 className="mb-2 font-semibold">Description</h2>
            <p className="whitespace-pre-line text-sm leading-6 text-slate-600">{p.description || 'No description yet.'}</p>
          </section>
          <section className="card p-4">
            <h2 className="font-semibold">Reviews</h2>
            <p className="mt-1 text-sm text-slate-500">Written reviews are coming in a later version.</p>
          </section>
        </div>
      </div>

      {!!related.data?.length && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold">You may also like</h2>
          <div className={grid}>{related.data.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-slate-200 bg-white p-3 md:hidden">{actions}</div>
    </div>
  );
}
