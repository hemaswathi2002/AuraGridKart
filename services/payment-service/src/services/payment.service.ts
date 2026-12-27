import { businessRule, conflict, notFound, serviceClient, withTransaction } from '@auragrid/shared';
import { env } from '../config/env';
import { pool } from '../db/pool';
import * as repo from '../repositories/payment.repository';

const orders = serviceClient(env.ORDER_URL, env.INTERNAL_API_KEY);

export async function initiate(userId: string, orderId: string, method: string, requestId: string) {
  const order = await orders.call<{ user_id: string; total: number; status: string; payment_status: string }>(
    `/internal/orders/${orderId}`,
    { requestId },
  );
  if (order.user_id !== userId) throw notFound('Order not found');
  if (order.status === 'cancelled') throw businessRule('This order was cancelled');
  if (order.payment_status === 'paid') throw businessRule('This order is already paid');
  return repo.insert(orderId, userId, method, order.total);
}

export function confirm(userId: string, paymentId: string, status: 'success' | 'failed', requestId: string) {
  return withTransaction(pool, async (db) => {
    const p = (
      await db.query('SELECT * FROM payments.payments WHERE id=$1 AND user_id=$2 FOR UPDATE', [paymentId, userId])
    ).rows[0];
    if (!p) throw notFound('Payment not found');
    if (p.status !== 'pending') throw conflict('This payment was already processed', 'PAYMENT_PROCESSED');
    await orders.call(`/internal/orders/${p.order_id}/payment`, {
      method: 'PATCH',
      body: { payment_status: status === 'success' ? 'paid' : 'failed', payment_method: p.method },
      requestId,
    });
    const res = await db.query(
      'UPDATE payments.payments SET status=$2, updated_at=now() WHERE id=$1 RETURNING id, order_id, method, amount, status',
      [paymentId, status],
    );
    return res.rows[0];
  });
}
