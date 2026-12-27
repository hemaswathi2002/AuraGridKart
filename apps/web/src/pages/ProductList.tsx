import { SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { grid, GridSkeleton, ProductCard } from '../components/product/ProductCard';
import { EmptyState, ErrorState, Pager } from '../components/ui/States';
import type { Category, Product } from '../lib/types';
import { useApi } from '../lib/useApi';

const PRICES = [
  { label: 'Under ₹500', min: '', max: '49999' },
  { label: '₹500 – ₹1,500', min: '50000', max: '150000' },
  { label: '₹1,500 – ₹5,000', min: '150000', max: '500000' },
  { label: 'Over ₹5,000', min: '500000', max: '' },
];
const SORTS = [['newest', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['rating', 'Top rated']];

export default function ProductList() {
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(false);
  const page = Number(params.get('page')) || 1;
  const brands = params.get('brand')?.split(',').filter(Boolean) ?? [];

  const query = new URLSearchParams(params);
  query.set('limit', '12');
  const { data, meta, error, loading, reload } = useApi<Product[]>(`/products?${query}`);
  const categories = useApi<Category[]>('/categories');

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    if (!('page' in changes)) next.delete('page');
    for (const [k, v] of Object.entries(changes)) v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  }
  const clear = () => update({ category: '', brand: '', min_price: '', max_price: '', rating: '' });

  const option = (type: 'radio' | 'checkbox', name: string, label: string, checked: boolean, onChange: () => void) => (
    <label key={label} className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm">
      <input type={type} name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-aura" /> {label}
    </label>
  );
  const group = 'border-b border-slate-100 pb-4';

  const filters = (scope: string) => (
    <div className="space-y-4">
      <fieldset className={group}>
        <legend className="mb-1 font-semibold">Category</legend>
        {option('radio', `${scope}cat`, 'All', !params.get('category'), () => update({ category: '', brand: '' }))}
        {categories.data?.map((c) => option('radio', `${scope}cat`, c.name, params.get('category') === c.slug, () => update({ category: c.slug, brand: '' })))}
      </fieldset>
      <fieldset className={group}>
        <legend className="mb-1 font-semibold">Price</legend>
        {option('radio', `${scope}price`, 'Any price', !params.get('min_price') && !params.get('max_price'), () => update({ min_price: '', max_price: '' }))}
        {PRICES.map((r) =>
          option('radio', `${scope}price`, r.label, (params.get('min_price') ?? '') === r.min && (params.get('max_price') ?? '') === r.max, () => update({ min_price: r.min, max_price: r.max })),
        )}
      </fieldset>
      {!!meta?.brands?.length && (
        <fieldset className={group}>
          <legend className="mb-1 font-semibold">Brand</legend>
          {meta.brands.map((b) =>
            option('checkbox', `${scope}brand`, b, brands.includes(b), () => update({ brand: (brands.includes(b) ? brands.filter((x) => x !== b) : [...brands, b]).join(',') })),
          )}
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-1 font-semibold">Rating</legend>
        {option('radio', `${scope}rating`, 'Any rating', !params.get('rating'), () => update({ rating: '' }))}
        {['4.5', '4'].map((r) => option('radio', `${scope}rating`, `${r}★ and above`, params.get('rating') === r, () => update({ rating: r })))}
      </fieldset>
    </div>
  );

  const search = params.get('search');
  const title = search ? `Results for “${search}”` : categories.data?.find((c) => c.slug === params.get('category'))?.name ?? 'All products';

  return (
    <div className="page lg:flex lg:gap-6">
      <aside className="card hidden h-fit w-60 shrink-0 p-5 lg:block" aria-label="Filters">{filters('side')}</aside>
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold sm:text-2xl">
            {title} {meta && <span className="text-sm font-normal text-slate-500">({meta.total})</span>}
          </h1>
          <div className="flex w-full gap-2 sm:w-auto">
            <button className="btn-secondary flex-1 lg:hidden" onClick={() => setSheet(true)}>
              <SlidersHorizontal size={16} aria-hidden /> Filters
            </button>
            <select className="input flex-1 sm:w-48" aria-label="Sort by" value={params.get('sort') ?? 'newest'} onChange={(e) => update({ sort: e.target.value })}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>

        {loading && <GridSkeleton />}
        {error && <ErrorState message={error} retry={reload} />}
        {data?.length === 0 && (
          <EmptyState icon={SearchX} title="No products match" text="Try removing a filter or searching for something broader.">
            <button className="btn-primary" onClick={clear}>Clear filters</button>
            {categories.data?.slice(0, 4).map((c) => <Link key={c.id} className="btn-secondary" to={`/products?category=${c.slug}`}>{c.name}</Link>)}
          </EmptyState>
        )}
        {!!data?.length && <div className={grid.replace('lg:grid-cols-4', 'lg:grid-cols-3 xl:grid-cols-4')}>{data.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
        {meta && <Pager page={page} limit={meta.limit} total={meta.total} onPage={(p) => { update({ page: String(p) }); window.scrollTo(0, 0); }} />}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 bg-navy/50 lg:hidden" onClick={() => setSheet(false)}>
          <div role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col rounded-t-3xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
              <h2 className="text-lg font-semibold">Filters</h2>
              <button className="grid h-11 w-11 place-items-center" aria-label="Close filters" onClick={() => setSheet(false)}><X /></button>
            </div>
            <div className="overflow-auto p-5">{filters('sheet')}</div>
            <div className="flex gap-3 border-t border-slate-100 p-4">
              <button className="btn-secondary flex-1" onClick={clear}>Clear</button>
              <button className="btn-primary flex-1" onClick={() => setSheet(false)}>Show {meta?.total ?? ''} results</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
