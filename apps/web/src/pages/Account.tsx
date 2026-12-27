import { MapPin, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { EmptyState, ErrorState, ListSkeleton } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { AddressForm } from '../features/order/AddressForm';
import { api } from '../lib/api';
import type { Address } from '../lib/types';
import { useApi } from '../lib/useApi';

export default function Account() {
  const profile = useApi<{ name: string; email: string; phone: string | null }>('/users/me/profile');
  const addresses = useApi<Address[]>('/users/me/addresses?limit=50');
  const [adding, setAdding] = useState(false);
  const toast = useToast();

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api.put('/users/me/profile', { name: f.get('name'), phone: f.get('phone') || null });
      toast.success('Profile saved');
      profile.reload();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }
  async function remove(id: string) {
    try {
      await api.del(`/users/me/addresses/${id}`);
      toast.success('Address removed');
      addresses.reload();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="page max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Account</h1>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Profile</h2>
        {profile.loading && <ListSkeleton rows={1} />}
        {profile.error && <ErrorState message={profile.error} retry={profile.reload} />}
        {profile.data && (
          <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Name</span><input name="name" className="input" defaultValue={profile.data.name} required minLength={2} /></label>
            <label><span className="label">Mobile</span><input name="phone" className="input" defaultValue={profile.data.phone ?? ''} pattern="[6-9][0-9]{9}" maxLength={10} /></label>
            <p className="text-sm text-slate-500 sm:col-span-2">{profile.data.email}</p>
            <button className="btn-primary w-fit">Save profile</button>
          </form>
        )}
      </section>
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Addresses</h2>
          {!adding && <button className="btn-secondary" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> Add</button>}
        </div>
        {adding && <div className="card p-5"><AddressForm onSaved={() => { setAdding(false); addresses.reload(); }} onCancel={() => setAdding(false)} /></div>}
        {addresses.loading && <ListSkeleton rows={2} />}
        {addresses.error && <ErrorState message={addresses.error} retry={addresses.reload} />}
        {addresses.data?.length === 0 && !adding && <EmptyState icon={MapPin} title="No saved addresses" />}
        {addresses.data?.map((a) => (
          <div key={a.id} className="card flex items-start justify-between gap-3 p-4 text-sm">
            <p>
              {a.line1}{a.line2 && `, ${a.line2}`}, {a.city}, {a.state} {a.pincode}<br />{a.phone}
              {a.is_default && <span className="ml-2 rounded-full bg-aura-soft px-2 py-0.5 text-xs font-semibold text-aura">Default</span>}
            </p>
            <button className="grid h-11 w-11 place-items-center text-slate-400 hover:text-red-600" aria-label={`Delete address ${a.line1}`} onClick={() => remove(a.id)}><Trash2 size={18} /></button>
          </div>
        ))}
      </section>
    </div>
  );
}
