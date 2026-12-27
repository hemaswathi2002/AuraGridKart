import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, ListSkeleton, Pager } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import type { Product } from '../../lib/types';
import { useApi } from '../../lib/useApi';

export default function AdminProducts() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const query = new URLSearchParams({ page: String(page), limit: '15', ...(search ? { search } : {}) });
  const { data, meta, error, loading, reload } = useApi<Product[]>(`/products?${query}`);
  const toast = useToast();

  async function remove(p: Product) {
    if (!window.confirm(`Remove "${p.name}" from the store?`)) return;
    try {
      await api.del(`/admin/products/${p.id}`);
      toast.success('Product removed');
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  const icon = 'grid h-11 w-11 place-items-center rounded-btn hover:bg-aura-soft';

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="flex gap-2">
          <input className="input w-56" placeholder="Search products" aria-label="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <Link to="/admin/products/new" className="btn-primary whitespace-nowrap"><Plus size={16} aria-hidden /> Add product</Link>
        </div>
      </div>
      {loading && <ListSkeleton rows={5} />}
      {error && <ErrorState message={error} retry={reload} />}
      {data?.length === 0 && <EmptyState title="No products found" />}
      {!!data?.length && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase text-slate-400">
              <tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <Link to={`/products/${p.slug}`} className="flex items-center gap-3 hover:text-aura">
                      <img src={p.image_url ?? '/favicon.svg'} alt="" className="h-11 w-11 rounded-lg object-cover" />
                      <span><span className="block font-medium">{p.name}</span><span className="text-slate-400">{p.brand}</span></span>
                    </Link>
                  </td>
                  <td className="p-3">{p.category_name}</td>
                  <td className="p-3 font-medium">{formatPrice(p.price)}</td>
                  <td className={`p-3 ${p.stock <= 5 ? 'font-semibold text-red-600' : ''}`}>{p.stock}</td>
                  <td className="p-3">
                    <div className="flex justify-end">
                      <Link to={`/admin/products/${p.slug}/edit`} className={icon} aria-label={`Edit ${p.name}`}><Pencil size={17} /></Link>
                      <button className={`${icon} hover:text-red-600`} aria-label={`Remove ${p.name}`} onClick={() => remove(p)}><Trash2 size={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {meta && <Pager page={page} limit={meta.limit} total={meta.total} onPage={setPage} />}
    </>
  );
}
