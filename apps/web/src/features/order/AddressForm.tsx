import { FormEvent, useState } from 'react';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../lib/api';
import type { Address } from '../../lib/types';

export function AddressForm({ onSaved, onCancel }: { onSaved: (a: Address) => void; onCancel?: () => void }) {
  const toast = useToast();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      const saved = await api.post<Address>('/users/me/addresses', { ...f, is_default: f.is_default === 'on' });
      toast.success('Address saved');
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={wide ? 'sm:col-span-2' : ''}>
      <span className="label">{label}</span>
      <input name={name} className="input" required {...props} />
    </label>
  );

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {field('line1', 'House / street', { autoComplete: 'address-line1' }, true)}
      {field('line2', 'Area / landmark (optional)', { required: false, autoComplete: 'address-line2' }, true)}
      {field('city', 'City', { autoComplete: 'address-level2' })}
      {field('state', 'State', { autoComplete: 'address-level1' })}
      {field('pincode', 'Pincode', { inputMode: 'numeric', pattern: '[1-9][0-9]{5}', maxLength: 6, title: '6 digit pincode' })}
      {field('phone', 'Mobile number', { inputMode: 'numeric', pattern: '[6-9][0-9]{9}', maxLength: 10, title: '10 digit mobile number' })}
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="is_default" className="h-4 w-4 accent-aura" /> Make this my default address
      </label>
      {error && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{error}</p>}
      <div className="flex gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={busy}>Save address</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
