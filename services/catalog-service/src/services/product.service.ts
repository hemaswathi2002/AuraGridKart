import { randomBytes } from 'node:crypto';
import { notFound, withTransaction, badRequest } from '@auragrid/shared';
import { pool } from '../db/pool';
import * as repo from '../repositories/product.repository';

export interface ProductInput {
  category_id: string;
  name: string;
  slug?: string;
  description: string;
  highlights: string[];
  brand: string;
  price: number;
  mrp: number;
  stock: number;
  delivery_days: number;
  image_urls: string[];
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

async function detail(product: any) {
  return { ...product, images: await repo.images(product.id), variants: await repo.variants(product.id) };
}

export async function getBySlug(slug: string) {
  const product = await repo.bySlug(slug);
  if (!product) throw notFound('This product is no longer available');
  return detail(product);
}

export async function create(input: ProductInput) {
  // A random suffix is only added when the readable slug is taken.
  let slug = input.slug ?? (slugify(input.name) || 'product');
  if (!input.slug && (await pool.query('SELECT 1 FROM catalog.products WHERE slug=$1', [slug])).rowCount) {
    slug = `${slug}-${randomBytes(3).toString('hex')}`;
  }
  const id = await withTransaction(pool, async (db) => {
    const res = await db.query(
      `INSERT INTO catalog.products
         (category_id, name, slug, description, highlights, brand, price, mrp, stock, delivery_days)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [input.category_id, input.name, slug, input.description, input.highlights, input.brand, input.price,
       input.mrp, input.stock, input.delivery_days],
    );
    await repo.replaceImages(db, res.rows[0].id, input.image_urls);
    return res.rows[0].id as string;
  });
  return detail(await repo.byId(id));
}

export async function update(id: string, patch: Partial<ProductInput>) {
  await withTransaction(pool, async (db) => {
    const current = (await db.query('SELECT * FROM catalog.products WHERE id=$1 FOR UPDATE', [id])).rows[0];
    if (!current) throw notFound('Product not found');
    const n = { ...current, ...patch };
    if (n.price > n.mrp) throw badRequest('price: cannot be higher than MRP');
    await db.query(
      `UPDATE catalog.products SET category_id=$2, name=$3, slug=$4, description=$5, highlights=$6, brand=$7,
         price=$8, mrp=$9, stock=$10, delivery_days=$11, updated_at=now() WHERE id=$1`,
      [id, n.category_id, n.name, n.slug, n.description, n.highlights, n.brand, n.price, n.mrp, n.stock,
       n.delivery_days],
    );
    if (patch.image_urls) await repo.replaceImages(db, id, patch.image_urls);
  });
  return detail(await repo.byId(id));
}

export async function archive(id: string) {
  const res = await pool.query("UPDATE catalog.products SET status='archived', updated_at=now() WHERE id=$1", [id]);
  if (!res.rowCount) throw notFound('Product not found');
}

export async function setStock(id: string, stock: number) {
  const res = await pool.query('UPDATE catalog.products SET stock=$2, updated_at=now() WHERE id=$1', [id, stock]);
  if (!res.rowCount) throw notFound('Product not found');
  return repo.byId(id);
}
