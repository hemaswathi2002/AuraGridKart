import { pool } from '../db/pool';

export interface CartLine {
  product_id: string;
  qty: number;
  price_at_add: number;
}

export const lines = async (userId: string): Promise<CartLine[]> =>
  (
    await pool.query(
      `SELECT i.product_id, i.qty, i.price_at_add FROM cart.cart_items i
       JOIN cart.carts c ON c.id = i.cart_id WHERE c.user_id = $1 ORDER BY i.created_at`,
      [userId],
    )
  ).rows;

export async function upsert(userId: string, productId: string, qty: number, price: number) {
  const cart = await pool.query(
    `INSERT INTO cart.carts (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id RETURNING id`,
    [userId],
  );
  await pool.query(
    `INSERT INTO cart.cart_items (cart_id, product_id, qty, price_at_add) VALUES ($1,$2,$3,$4)
     ON CONFLICT (cart_id, product_id) DO UPDATE SET qty = EXCLUDED.qty`,
    [cart.rows[0].id, productId, qty, price],
  );
}

export const remove = (userId: string, productId: string) =>
  pool.query(
    `DELETE FROM cart.cart_items WHERE product_id = $2
     AND cart_id = (SELECT id FROM cart.carts WHERE user_id = $1)`,
    [userId, productId],
  );

export const clear = (userId: string) =>
  pool.query('DELETE FROM cart.cart_items WHERE cart_id = (SELECT id FROM cart.carts WHERE user_id = $1)', [userId]);
