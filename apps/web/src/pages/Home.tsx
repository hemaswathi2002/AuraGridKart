import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { grid, GridSkeleton, ProductCard } from '../components/product/ProductCard';
import { EmptyState, ErrorState } from '../components/ui/States';
import { percentOff } from '../lib/format';
import type { Product } from '../lib/types';
import { useApi } from '../lib/useApi';

function Section({ title, products }: { title: string; products: Product[] }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        <Link to="/products" className="flex items-center gap-1 text-sm font-semibold text-aura">View all <ArrowRight size={16} aria-hidden /></Link>
      </div>
      <div className={grid}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  );
}

export default function Home() {
  const { data, error, loading, reload } = useApi<{ trending: Product[]; deals: Product[] }>('/products/featured');
  const best = data?.deals.length ? Math.max(...data.deals.map((p) => percentOff(p.price, p.mrp))) : 0;
  const heroImages = data?.deals.slice(0, 4) ?? [];

  return (
    <div className="page">
      <section className="overflow-hidden rounded-card bg-gradient-to-br from-navy via-[#2E1065] to-aura text-white">
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-deal">Deals of the season</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-5xl">{best ? `Up to ${best}% off` : 'Everyday essentials'},<br />delivered free.</h1>
            <p className="mt-3 max-w-md text-slate-300">Clear prices, a delivery date on every product, and checkout without surprise charges.</p>
            <Link to="/products" className="btn mt-6 bg-white text-navy hover:bg-aura-soft">Shop now <ArrowRight size={16} aria-hidden /></Link>
          </div>
          <div className="hidden grid-cols-4 gap-3 lg:grid">
            {heroImages.map((p, i) => (
              <Link key={p.id} to={`/products/${p.slug}`} className={`overflow-hidden rounded-card ${i % 2 ? 'mt-8' : 'mb-8'}`}>
                <img src={p.image_url ?? ''} alt={p.name} className="aspect-square w-full object-cover" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {loading && <div className="mt-10"><GridSkeleton /></div>}
      {error && <div className="mt-10"><ErrorState message={error} retry={reload} /></div>}
      {data && !data.trending.length && <div className="mt-10"><EmptyState title="The shelves are empty" text="Products added by the admin will appear here." /></div>}
      {!!data?.trending.length && (
        <>
          <Section title="Trending now" products={data.trending} />
          <Section title="Deals of the day" products={data.deals} />
        </>
      )}
    </div>
  );
}
