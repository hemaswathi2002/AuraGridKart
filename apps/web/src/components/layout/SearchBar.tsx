import { Clock, Search } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { formatPrice } from '../../lib/format';
import type { Category, Product } from '../../lib/types';
import { useApi } from '../../lib/useApi';

const RECENT = 'ag.recentSearches';
const readRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(RECENT) ?? '[]');
  } catch {
    return [];
  }
};

export function SearchBar() {
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get('search') ?? '');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setText(new URLSearchParams(location.search).get('search') ?? '');
    setOpen(false);
  }, [location]);
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { data, loading } = useApi<Product[]>(open && term.length > 1 ? `/products?search=${encodeURIComponent(term)}&limit=5` : null);
  const categories = useApi<Category[]>(open ? '/categories' : null);
  const recent = open ? readRecent() : [];

  function go(q: string) {
    const value = q.trim();
    if (value) localStorage.setItem(RECENT, JSON.stringify([value, ...readRecent().filter((r) => r !== value)].slice(0, 5)));
    setOpen(false);
    navigate(value ? `/products?search=${encodeURIComponent(value)}` : '/products');
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    go(text);
  };

  return (
    <div
      className="relative w-full"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <form onSubmit={submit} role="search">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} aria-hidden />
        <input
          className="min-h-[44px] w-full rounded-btn border-0 bg-white pl-11 pr-4 text-sm text-navy outline-none focus:ring-2 focus:ring-aura"
          placeholder="Search for products, brands and categories"
          aria-label="Search products"
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
        />
      </form>
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-auto rounded-card border border-slate-100 bg-white p-2 text-navy shadow-lift">
          {term.length > 1 ? (
            <>
              {loading && <p className="p-3 text-sm text-slate-500">Searching…</p>}
              {data?.map((p) => (
                <Link key={p.id} to={`/products/${p.slug}`} className="flex items-center gap-3 rounded-btn p-2 hover:bg-aura-soft">
                  <img src={p.image_url ?? '/favicon.svg'} alt="" className="h-11 w-11 rounded-lg object-cover" />
                  <span className="flex-1 truncate text-sm">{p.name}</span>
                  <span className="text-sm font-semibold">{formatPrice(p.price)}</span>
                </Link>
              ))}
              {data?.length === 0 && (
                <div className="p-3">
                  <p className="text-sm font-medium">No results for “{term}”</p>
                  <p className="mt-1 text-sm text-slate-500">Try a shorter word, or browse a category:</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {categories.data?.slice(0, 5).map((c) => (
                      <Link key={c.id} to={`/products?category=${c.slug}`} className="rounded-full border border-slate-200 px-3 py-1.5 text-sm hover:border-aura">
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="px-3 py-2 text-xs font-semibold uppercase text-slate-400">{recent.length ? 'Recent searches' : 'Popular'}</p>
              {(recent.length ? recent : ['headphones', 'running shoes', 'yoga mat']).map((r) => (
                <button key={r} type="button" onClick={() => go(r)} className="flex w-full items-center gap-3 rounded-btn p-3 text-left text-sm hover:bg-aura-soft">
                  <Clock size={16} className="text-slate-400" aria-hidden /> {r}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
