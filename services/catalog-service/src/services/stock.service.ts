import { conflict, withTransaction } from '@auragrid/shared';
import { pool } from '../db/pool';
import * as products from '../repositories/product.repository';

export interface Line {
  product_id: string;
  qty: number;
}

/** Checks and decrements stock for a whole order in one transaction: all lines or none. */
export function reserve(orderId: string, lines: Line[]) {
  return withTransaction(pool, async (db) => {
    const claimed = await db.query(
      'INSERT INTO catalog.stock_reservations (order_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [orderId],
    );
    if (!claimed.rowCount) {
      const prior = (await db.query('SELECT * FROM catalog.stock_reservations WHERE order_id=$1', [orderId])).rows[0];
      if (prior.released) throw conflict('This order was already cancelled', 'RESERVATION_RELEASED');
      return prior.items;
    }
    const items = [];
    // Fixed lock order prevents two orders from deadlocking each other.
    for (const line of [...lines].sort((a, b) => a.product_id.localeCompare(b.product_id))) {
      const res = await db.query(
        `UPDATE catalog.products SET stock = stock - $2, updated_at = now()
         WHERE id = $1 AND status = 'active' AND stock >= $2`,
        [line.product_id, line.qty],
      );
      const p = await products.byId(line.product_id, db);
      if (!res.rowCount) {
        const label = p ? `"${p.name}"` : 'An item';
        const left = p?.status === 'active' ? p.stock : 0;
        throw conflict(left ? `${label} has only ${left} left` : `${label} is out of stock`, 'OUT_OF_STOCK');
      }
      items.push({
        product_id: p.id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        image_url: p.image_url,
        delivery_days: p.delivery_days,
        qty: line.qty,
      });
    }
    await db.query('UPDATE catalog.stock_reservations SET items=$2 WHERE order_id=$1', [orderId, JSON.stringify(items)]);
    return items;
  });
}

/** Safe to call repeatedly, and before a late reserve arrives (leaves a tombstone). */
export function release(orderId: string) {
  return withTransaction(pool, async (db) => {
    const tombstone = await db.query(
      'INSERT INTO catalog.stock_reservations (order_id, released) VALUES ($1, true) ON CONFLICT DO NOTHING',
      [orderId],
    );
    if (tombstone.rowCount) return;
    const res = await db.query(
      'UPDATE catalog.stock_reservations SET released=true WHERE order_id=$1 AND NOT released RETURNING items',
      [orderId],
    );
    for (const item of (res.rows[0]?.items ?? []) as Line[]) {
      await db.query('UPDATE catalog.products SET stock = stock + $2 WHERE id = $1', [item.product_id, item.qty]);
    }
  });
}
