import { pool } from '../db/pool';

const COLS = 'id, order_id, method, amount, status, created_at, updated_at';

export const insert = async (orderId: string, userId: string, method: string, amount: number) =>
  (
    await pool.query(
      `INSERT INTO payments.payments (order_id, user_id, method, amount) VALUES ($1,$2,$3,$4) RETURNING ${COLS}`,
      [orderId, userId, method, amount],
    )
  ).rows[0];

export async function listForOrder(orderId: string, userId: string, page: number, limit: number) {
  const args = [orderId, userId];
  const rows = await pool.query(
    `SELECT ${COLS} FROM payments.payments WHERE order_id=$1 AND user_id=$2 ORDER BY created_at DESC LIMIT $3 OFFSET $4`,
    [...args, limit, (page - 1) * limit],
  );
  const total = await pool.query('SELECT count(*)::int AS n FROM payments.payments WHERE order_id=$1 AND user_id=$2', args);
  return { rows: rows.rows, total: total.rows[0].n as number };
}
