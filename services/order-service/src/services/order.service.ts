import { randomUUID } from 'node:crypto';
import { AppError, businessRule, conflict, notFound, serviceClient, withTransaction } from '@auragrid/shared';
import { env } from '../config/env';
import { log, pool } from '../db/pool';
import * as repo from '../repositories/order.repository';
import { customerCanCancel, Status, transitionError } from './status';

const auth = serviceClient(env.AUTH_URL, env.INTERNAL_API_KEY);
const users = serviceClient(env.USER_URL, env.INTERNAL_API_KEY);
const catalog = serviceClient(env.CATALOG_URL, env.INTERNAL_API_KEY);
const carts = serviceClient(env.CART_URL, env.INTERNAL_API_KEY);

interface Reserved {
  product_id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string | null;
  delivery_days: number;
  qty: number;
}

const releaseStock = (orderId: string, requestId: string) =>
  catalog.call('/internal/products/release-stock', { method: 'POST', body: { order_id: orderId }, requestId });

export async function place(userId: string, addressId: string, method: string, requestId: string) {
  // A session-level lock stops a double-click from turning one cart into two orders.
  const lock = await pool.connect();
  try {
    const got = await lock.query('SELECT pg_try_advisory_lock(727005, hashtext($1)) AS ok', [userId]);
    if (!got.rows[0].ok) throw conflict('Your order is already being placed', 'ORDER_IN_PROGRESS');
    try {
      return await placeLocked(userId, addressId, method, requestId);
    } finally {
      await lock.query('SELECT pg_advisory_unlock(727005, hashtext($1))', [userId]);
    }
  } finally {
    lock.release();
  }
}

async function placeLocked(userId: string, addressId: string, method: string, requestId: string) {
  const [account, address, lines] = await Promise.all([
    auth.call<{ name: string; email: string }>(`/internal/users/${userId}`, { requestId }),
    users.call<Record<string, unknown>>(`/internal/users/${userId}/addresses/${addressId}`, { requestId }),
    carts.call<{ product_id: string; qty: number }[]>(`/internal/carts/${userId}`, { requestId }),
  ]);
  if (!lines.length) throw businessRule('Your cart is empty');

  const orderId = randomUUID();
  try {
    const items = await catalog.call<Reserved[]>('/internal/products/reserve-stock', {
      method: 'POST',
      body: { order_id: orderId, items: lines.map(({ product_id, qty }) => ({ product_id, qty })) },
      requestId,
    });
    const total = items.reduce((n, i) => n + i.price * i.qty, 0);
    const days = Math.max(...items.map((i) => i.delivery_days));
    await withTransaction(pool, async (db) => {
      await db.query(
        `INSERT INTO orders.orders (id, user_id, customer_name, customer_email, total, payment_method,
           address_snapshot_json, expected_delivery)
         VALUES ($1,$2,$3,$4,$5,$6,$7, current_date + $8::int)`,
        [orderId, userId, account.name, account.email, total, method, JSON.stringify(address), days],
      );
      for (const i of items) {
        await db.query(
          `INSERT INTO orders.order_items (order_id, product_id, name_snapshot, slug_snapshot, image_snapshot,
             price_snapshot, qty) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [orderId, i.product_id, i.name, i.slug, i.image_url, i.price, i.qty],
        );
      }
      await db.query("INSERT INTO orders.order_status_history (order_id, status) VALUES ($1,'placed')", [orderId]);
    });
  } catch (err) {
    // Compensating action: also covers a reserve call that timed out but succeeded.
    if (!(err instanceof AppError && err.status === 409)) {
      await releaseStock(orderId, requestId).catch((e) =>
        log.error('stock release failed, reconcile manually', { order_id: orderId, error: String(e) }),
      );
    }
    throw err;
  }
  // The order is committed; a cart that fails to clear must not fail the request.
  await carts
    .call(`/internal/carts/${userId}`, { method: 'DELETE', requestId })
    .catch((e) => log.warn('cart not cleared', { order_id: orderId, error: String(e) }));
  return repo.find(orderId);
}

export async function get(id: string, userId?: string) {
  const order = await repo.find(id, userId);
  if (!order) throw notFound('Order not found');
  return order;
}

async function changeStatus(id: string, userId: string | undefined, to: Status, requestId: string) {
  await withTransaction(pool, async (db) => {
    const o = (
      await db.query('SELECT * FROM orders.orders WHERE id=$1 AND ($2::uuid IS NULL OR user_id=$2) FOR UPDATE', [
        id,
        userId ?? null,
      ])
    ).rows[0];
    if (!o) throw notFound('Order not found');
    if (userId && !customerCanCancel(o.status)) throw businessRule('This order can no longer be cancelled');
    const problem = transitionError(o.status, to, o.payment_method, o.payment_status);
    if (problem) throw businessRule(problem);

    let payment = o.payment_status;
    if (to === 'cancelled' && payment === 'paid') payment = 'refunded'; // mock refund
    if (to === 'delivered' && o.payment_method === 'COD') payment = 'paid';
    // Release is idempotent, so it is safe to call before committing: a failure here rolls back.
    if (to === 'cancelled') await releaseStock(id, requestId);
    await db.query('UPDATE orders.orders SET status=$2, payment_status=$3, updated_at=now() WHERE id=$1', [
      id,
      to,
      payment,
    ]);
    await db.query('INSERT INTO orders.order_status_history (order_id, status) VALUES ($1,$2)', [id, to]);
  });
  return repo.find(id);
}

export const cancel = (id: string, userId: string, requestId: string) =>
  changeStatus(id, userId, 'cancelled', requestId);
export const setStatus = (id: string, status: Status, requestId: string) =>
  changeStatus(id, undefined, status, requestId);

export async function setPayment(id: string, status: 'paid' | 'failed', method: string) {
  const res = await pool.query(
    `UPDATE orders.orders SET payment_status=$2, payment_method=$3, updated_at=now()
     WHERE id=$1 AND status <> 'cancelled' AND payment_status IN ('pending','failed')`,
    [id, status, method],
  );
  if (!res.rowCount) throw businessRule('This order cannot accept a payment');
  return repo.find(id);
}

export async function dashboard(requestId: string) {
  const [orders, products, accounts] = await Promise.all([
    repo.stats(),
    catalog.raw('/products?limit=1', { requestId }),
    auth.raw('/internal/users?limit=1', { requestId }),
  ]);
  return {
    total_orders: orders.total_orders,
    open_orders: orders.open_orders,
    revenue: Number(orders.revenue),
    products: products.meta!.total,
    users: accounts.meta!.total,
  };
}
