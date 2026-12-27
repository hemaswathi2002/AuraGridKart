import { pool } from '../db/pool';

export interface CategoryInput {
  name: string;
  slug: string;
  image_url: string | null;
}

const COLS = 'id, name, slug, image_url, parent_id';

export async function list(page: number, limit: number) {
  const rows = await pool.query(
    `SELECT ${COLS} FROM catalog.categories ORDER BY sort_order, name LIMIT $1 OFFSET $2`,
    [limit, (page - 1) * limit],
  );
  const total = await pool.query('SELECT count(*)::int AS n FROM catalog.categories');
  return { rows: rows.rows, total: total.rows[0].n as number };
}

export const bySlug = async (slug: string) =>
  (await pool.query(`SELECT ${COLS} FROM catalog.categories WHERE slug = $1`, [slug])).rows[0];

export const insert = async (c: CategoryInput) =>
  (
    await pool.query(`INSERT INTO catalog.categories (name, slug, image_url) VALUES ($1,$2,$3) RETURNING ${COLS}`, [
      c.name,
      c.slug,
      c.image_url,
    ])
  ).rows[0];

export const update = async (id: string, c: CategoryInput) =>
  (
    await pool.query(
      `UPDATE catalog.categories SET name=$2, slug=$3, image_url=$4 WHERE id=$1 RETURNING ${COLS}`,
      [id, c.name, c.slug, c.image_url],
    )
  ).rows[0];

export const remove = async (id: string): Promise<boolean> =>
  !!(await pool.query('DELETE FROM catalog.categories WHERE id = $1', [id])).rowCount;
