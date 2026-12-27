import { AppError, conflict, notFound, serviceClient } from '@auragrid/shared';
import { env } from '../config/env';
import * as repo from '../repositories/cart.repository';
import { MAX_QTY, summarise, Product } from './totals';

const catalog = serviceClient(env.CATALOG_URL, env.INTERNAL_API_KEY);

const product = (id: string, requestId: string) =>
  catalog.call<Product>(`/internal/products/${id}`, { requestId }).catch((err) => {
    if (err instanceof AppError && err.status === 404) return null;
    throw err;
  });

export async function view(userId: string, requestId: string) {
  const lines = await repo.lines(userId);
  return summarise(lines, await Promise.all(lines.map((l) => product(l.product_id, requestId))));
}

/** mode "add" increments the existing quantity; "set" replaces it. */
export async function setQty(userId: string, productId: string, qty: number, mode: 'add' | 'set', requestId: string) {
  const existing = (await repo.lines(userId)).find((l) => l.product_id === productId);
  if (mode === 'set' && !existing) throw notFound('That item is not in your cart');
  const next = mode === 'add' ? (existing?.qty ?? 0) + qty : qty;
  const p = await product(productId, requestId);
  if (!p || p.status !== 'active') throw notFound('This product is no longer available');
  if (next > MAX_QTY) throw conflict(`You can buy at most ${MAX_QTY} of an item`, 'QTY_LIMIT');
  if (next > p.stock) throw conflict(p.stock ? `Only ${p.stock} left in stock` : 'Out of stock', 'OUT_OF_STOCK');
  await repo.upsert(userId, productId, next, p.price);
  return view(userId, requestId);
}
