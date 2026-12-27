import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import type { PaymentMethod } from '../../lib/types';

export interface PendingPayment {
  orderId: string;
  method: PaymentMethod;
  amount: number;
}

/** Stands in for a real gateway screen: the user chooses the outcome. */
export function MockPayment({ payment, onDone }: { payment: PendingPayment; onDone: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function finish(status: 'success' | 'failed') {
    setBusy(true);
    try {
      const p = await api.post<{ id: string }>('/payments/mock/initiate', { order_id: payment.orderId, method: payment.method });
      await api.post('/payments/mock/confirm', { payment_id: p.id, status });
      if (status === 'success') toast.success('Payment successful');
      else toast.error('Payment failed. You can retry from the order page.');
    } catch (e) {
      toast.error((e as Error).message);
    }
    onDone();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="pay-title" className="card w-full max-w-sm p-6 text-center">
        <ShieldCheck className="mx-auto text-aura" size={40} aria-hidden />
        <h2 id="pay-title" className="mt-3 text-lg font-semibold">Mock {payment.method === 'MOCK_UPI' ? 'UPI' : 'card'} payment</h2>
        <p className="mt-1 text-3xl font-bold">{formatPrice(payment.amount)}</p>
        <p className="mt-2 text-sm text-slate-500">No money moves. Choose what the gateway should report.</p>
        <button className="btn-primary mt-5 w-full" disabled={busy} onClick={() => finish('success')}>Pay successfully</button>
        <button className="btn-secondary mt-2 w-full" disabled={busy} onClick={() => finish('failed')}>Simulate failure</button>
      </div>
    </div>
  );
}
