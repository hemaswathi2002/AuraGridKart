import { ImagePlus, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, ListSkeleton } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../lib/api';
import type { Category, ProductDetail } from '../../lib/types';
import { useApi } from '../../lib/useApi';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ProductForm() {
  const { slug } = useParams();
  const product = useApi<ProductDetail>(slug ? `/products/${encodeURIComponent(slug)}` : null);
  const categories = useApi<Category[]>('/categories?limit=100');
  const error = product.error ?? categories.error;

  if (error) return <ErrorState message={error} retry={() => { product.reload(); categories.reload(); }} />;
  if (product.loading || !categories.data) return <ListSkeleton rows={5} />;
  return <Form key={product.data?.id ?? 'new'} product={product.data} categories={categories.data} />;
}

function Form({ product, categories }: { product?: ProductDetail; categories: Category[] }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [images, setImages] = useState<string[]>(product?.images.map((i) => i.url) ?? []);
  const [fresh, setFresh] = useState<Record<string, string>>({}); // uploaded this session: url -> storage key
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /** Browser uploads straight to object storage; our API only signs the request. */
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        if (!TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP image`);
        if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name}: image must be 5 MB or smaller`);
        const signed = await api.post<{ upload_url: string; public_url: string; key: string }>('/media/presign', {
          file_name: file.name, file_type: file.type, file_size: file.size, folder: 'products',
        });
        const res = await fetch(signed.upload_url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);
        setImages((list) => [...list, signed.public_url]);
        setFresh((f) => ({ ...f, [signed.public_url]: signed.key }));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function removeImage(url: string) {
    setImages((list) => list.filter((u) => u !== url));
    if (fresh[url]) api.del('/media', { key: fresh[url] }).catch(() => {});
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const paise = (v: string) => Math.round(Number(v) * 100);
    const body = {
      category_id: f.category_id, name: f.name, brand: f.brand, description: f.description,
      highlights: f.highlights.split('\n').map((h) => h.trim()).filter(Boolean),
      price: paise(f.price), mrp: paise(f.mrp), stock: Number(f.stock), delivery_days: Number(f.delivery_days), image_urls: images,
    };
    setBusy(true);
    setError('');
    try {
      if (product) await api.put(`/admin/products/${product.id}`, body);
      else await api.post('/admin/products', body);
      toast.success(product ? 'Product updated' : 'Product added');
      navigate('/admin/products');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const number = (name: string, label: string, value: number | undefined, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label><span className="label">{label}</span><input name={name} type="number" className="input" required defaultValue={value} {...props} /></label>
  );

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">{product ? 'Edit product' : 'Add product'}</h1>
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">Name</span><input name="name" className="input" required minLength={3} maxLength={140} defaultValue={product?.name} /></label>
        <label><span className="label">Brand</span><input name="brand" className="input" required defaultValue={product?.brand} /></label>
        <label>
          <span className="label">Category</span>
          <select name="category_id" className="input" required defaultValue={product?.category_id ?? ''}>
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {number('price', 'Selling price (₹)', product && product.price / 100, { min: 1, step: '0.01' })}
        {number('mrp', 'MRP (₹)', product && product.mrp / 100, { min: 1, step: '0.01' })}
        {number('stock', 'Stock', product?.stock, { min: 0, step: 1 })}
        {number('delivery_days', 'Delivery in (days)', product?.delivery_days ?? 4, { min: 1, max: 30, step: 1 })}
        <label className="sm:col-span-2"><span className="label">Highlights (one per line)</span><textarea name="highlights" rows={3} className="input py-2" defaultValue={product?.highlights.join('\n')} /></label>
        <label className="sm:col-span-2"><span className="label">Description</span><textarea name="description" rows={5} className="input py-2" maxLength={4000} defaultValue={product?.description} /></label>
      </section>

      <section className="card p-5">
        <h2 className="label">Images (first is the cover)</h2>
        <div className="flex flex-wrap gap-3">
          {images.map((url, i) => (
            <div key={url} className="relative h-28 w-28 overflow-hidden rounded-btn border border-slate-200">
              <img src={url} alt={`Product image ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => removeImage(url)} aria-label={`Remove image ${i + 1}`} className="absolute right-1 top-1 rounded-full bg-navy/80 p-1.5 text-white"><X size={14} /></button>
            </div>
          ))}
          <label className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-btn border-2 border-dashed border-slate-300 text-xs text-slate-500 focus-within:border-aura hover:border-aura">
            <ImagePlus size={22} aria-hidden /> {uploading ? 'Uploading…' : 'Upload'}
            <input type="file" accept={TYPES.join(',')} multiple className="sr-only" disabled={uploading} onChange={upload} />
          </label>
        </div>
      </section>

      {error && <p role="alert" className="rounded-btn bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button className="btn-primary" disabled={busy || uploading}>{product ? 'Save changes' : 'Add product'}</button>
        <Link to="/admin/products" className="btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}
