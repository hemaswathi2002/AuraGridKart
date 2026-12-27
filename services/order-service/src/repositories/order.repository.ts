import { pool } from '../db/pool';

const SELECT = `
  SELECT o.id, o.user_id, o.customer_name, o.customer_email, o.total, o.status, o.payment_method, o.payment_status,
         o.address_snapshot_json AS address, to_char(o.expected_delivery, 'YYYY-MM-DD') AS expected_delivery,
         o.created_at, o.updated_at,
         (SELECT json_agg(json_build_object('product_id', i.product_id, 'name', i.name_snapshot,
            'slug', i.slug_snapshot, 'image_url', i.image_snapshot, 'price', i.price_snapshot, 'qty', i.qty))
          FROM orders.order_items i WHERE i.order_id = o.id) AS items
  FROM orders.orders o`;

export async function list(f: { userId?: string; status?: string; search?: string; page: number; limit: number }) {
  const sql: string[] = [];
  const args: unknown[] = [];
  const add = (clause: string, v: unknown) => {
    args.push(v);
    sql.push(clause.replaceAll('?', `$${args.length}`));
  };
  if (f.userId) add('o.user_id = ?', f.userId);
  if (f.status) add('o.status = ?', f.status);
  if (f.search) {
    add(
      '(o.id::text ILIKE ? OR o.customer_name ILIKE ? OR o.customer_email ILIKE ?)',
      `%${f.search.replace(/[\\%_]/g, '\\$&')}%`,
    );
  }
  const where = sql.length ? ' WHERE ' + sql.join(' AND ') : '';
  const rows = await pool.query(
    `${SELECT}${where} ORDER BY o.created_at DESC LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
    [...args, f.limit, (f.page - 1) * f.limit],
  );
  const total = await pool.query(`SELECT count(*)::int AS n FROM orders.orders o${where}`, args);
  return { rows: rows.rows, total: total.rows[0].n as number };
}

export async function find(id: string, userId?: string) {
  const order = (
    await pool.query(`${SELECT} WHERE o.id = $1 AND ($2::uuid IS NULL OR o.user_id = $2)`, [id, userId ?? null])
  ).rows[0];
  if (!order) return undefined;
  const history = await pool.query(
    'SELECT status, created_at FROM orders.order_status_history WHERE order_id=$1 ORDER BY id',
    [id],
  );
  return { ...order, history: history.rows };
}

export async function stats() {
  return (
    await pool.query(
      `SELECT count(*)::int AS total_orders,
              count(*) FILTER (WHERE status NOT IN ('delivered','cancelled'))::int AS open_orders,
              COALESCE(sum(total) FILTER (WHERE status <> 'cancelled'
                AND (payment_status = 'paid' OR payment_method = 'COD')), 0)::bigint AS revenue
       FROM orders.orders`,
    )
  ).rows[0];
}
