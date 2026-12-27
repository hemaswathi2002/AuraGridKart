import type { PoolClient } from 'pg';
import { pool } from '../db/pool';

const SELECT = `
  SELECT p.id, p.category_id, c.slug AS category_slug, c.name AS category_name, p.name, p.slug, p.description,
         p.highlights, p.brand, p.price, p.mrp, p.stock, p.status, p.rating::float AS rating, p.rating_count,
         p.delivery_days, p.created_at,
         (SELECT url FROM catalog.product_images i WHERE i.product_id = p.id ORDER BY sort_order LIMIT 1) AS image_url
  FROM catalog.products p JOIN catalog.categories c ON c.id = p.category_id`;

export interface Filters {
  category?: string;
  search?: string;
  brand?: string[];
  min_price?: number;
  max_price?: number;
  rating?: number;
  sort: 'price_asc' | 'price_desc' | 'newest' | 'rating';
  page: number;
  limit: number;
}

const ORDER = {
  price_asc: 'p.price ASC, p.id',
  price_desc: 'p.price DESC, p.id',
  newest: 'p.created_at DESC, p.id',
  rating: 'p.rating DESC, p.rating_count DESC, p.id',
};

function where(f: Partial<Filters>) {
  const sql: string[] = ["p.status = 'active'"];
  const args: unknown[] = [];
  const add = (clause: string, value: unknown) => {
    args.push(value);
    sql.push(clause.replaceAll('?', `$${args.length}`));
  };
  if (f.category) add('c.slug = ?', f.category);
  if (f.search) {
    for (const word of f.search.split(/\s+/).filter(Boolean).slice(0, 6)) {
      add('(p.name ILIKE ? OR p.brand ILIKE ? OR c.name ILIKE ?)', `%${word.replace(/[\\%_]/g, '\\$&')}%`);
    }
  }
  if (f.brand?.length) add('p.brand = ANY(?)', f.brand);
  if (f.min_price !== undefined) add('p.price >= ?', f.min_price);
  if (f.max_price !== undefined) add('p.price <= ?', f.max_price);
  if (f.rating !== undefined) add('p.rating >= ?', f.rating);
  return { clause: ' WHERE ' + sql.join(' AND '), args };
}

export async function list(f: Filters) {
  const { clause, args } = where(f);
  const rows = await pool.query(
    `${SELECT}${clause} ORDER BY ${ORDER[f.sort]} LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
    [...args, f.limit, (f.page - 1) * f.limit],
  );
  const total = await pool.query(
    `SELECT count(*)::int AS n FROM catalog.products p JOIN catalog.categories c ON c.id = p.category_id${clause}`,
    args,
  );
  // Brand facet ignores brand/price/rating filters so the user can widen their choice.
  const facet = where({ category: f.category, search: f.search });
  const brands = await pool.query(
    `SELECT DISTINCT p.brand FROM catalog.products p JOIN catalog.categories c ON c.id = p.category_id${facet.clause} ORDER BY p.brand`,
    facet.args,
  );
  return { rows: rows.rows, total: total.rows[0].n as number, brands: brands.rows.map((r) => r.brand as string) };
}

export const trending = async (limit: number) =>
  (await pool.query(`${SELECT} WHERE p.status='active' ORDER BY p.rating_count DESC LIMIT $1`, [limit])).rows;

export const deals = async (limit: number) =>
  (
    await pool.query(`${SELECT} WHERE p.status='active' ORDER BY (p.mrp - p.price)::float / p.mrp DESC LIMIT $1`, [
      limit,
    ])
  ).rows;

export const bySlug = async (slug: string) =>
  (await pool.query(`${SELECT} WHERE p.slug = $1 AND p.status = 'active'`, [slug])).rows[0];

export const byId = async (id: string, db: Pick<PoolClient, 'query'> = pool) =>
  (await db.query(`${SELECT} WHERE p.id = $1`, [id])).rows[0];

export const related = async (id: string, limit: number) =>
  (
    await pool.query(
      `${SELECT} WHERE p.status='active' AND p.id <> $1
       AND p.category_id = (SELECT category_id FROM catalog.products WHERE id = $1)
       ORDER BY p.rating DESC LIMIT $2`,
      [id, limit],
    )
  ).rows;

export const images = async (productId: string) =>
  (
    await pool.query('SELECT id, url, sort_order FROM catalog.product_images WHERE product_id=$1 ORDER BY sort_order', [
      productId,
    ])
  ).rows;

export const variants = async (productId: string) =>
  (
    await pool.query('SELECT id, size, color, price_delta, stock FROM catalog.product_variants WHERE product_id=$1', [
      productId,
    ])
  ).rows;

export async function replaceImages(db: PoolClient, productId: string, urls: string[]) {
  await db.query('DELETE FROM catalog.product_images WHERE product_id = $1', [productId]);
  for (const [i, url] of urls.entries()) {
    await db.query('INSERT INTO catalog.product_images (product_id, url, sort_order) VALUES ($1,$2,$3)', [
      productId,
      url,
      i,
    ]);
  }
}
