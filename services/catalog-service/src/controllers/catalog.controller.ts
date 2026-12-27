import type { Request, Response } from 'express';
import { idParam, notFound, pageQuery, send, uuid } from '@auragrid/shared';
import { z } from 'zod';
import * as categories from '../repositories/category.repository';
import * as repo from '../repositories/product.repository';
import * as products from '../services/product.service';
import * as stock from '../services/stock.service';

const optional = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === '' ? undefined : v), s.optional());
const listQuery = z.object({
  ...pageQuery,
  category: optional(z.string().max(80)),
  search: optional(z.string().trim().max(80)),
  brand: optional(z.string().max(300).transform((s) => s.split(',').filter(Boolean))),
  min_price: optional(z.coerce.number().int().min(0)),
  max_price: optional(z.coerce.number().int().min(0)),
  rating: optional(z.coerce.number().min(0).max(5)),
  sort: z.enum(['price_asc', 'price_desc', 'newest', 'rating']).default('newest'),
});

const slug = z.string().regex(/^[a-z0-9-]{1,100}$/, 'use lowercase letters, numbers and hyphens');
// Site-relative paths are the seeded placeholders; everything else must be object storage or a CDN.
const imageUrl = z.string().max(500).regex(/^(https?:\/\/|\/placeholders\/)/, 'must be an http(s) URL');

const categoryBody = z.object({
  name: z.string().trim().min(2).max(60),
  slug,
  image_url: imageUrl.nullable().default(null),
});

const productShape = {
  category_id: uuid,
  name: z.string().trim().min(3).max(140),
  slug: slug.optional(),
  description: z.string().trim().max(4000),
  highlights: z.array(z.string().trim().min(1).max(120)).max(10),
  brand: z.string().trim().min(1).max(60),
  price: z.number().int().positive().max(100_000_000),
  mrp: z.number().int().positive().max(100_000_000),
  stock: z.number().int().min(0).max(1_000_000),
  delivery_days: z.number().int().min(1).max(30),
  image_urls: z.array(imageUrl).max(8),
};
const createBody = z
  .object({
    ...productShape,
    description: productShape.description.default(''),
    highlights: productShape.highlights.default([]),
    delivery_days: productShape.delivery_days.default(4),
    image_urls: productShape.image_urls.default([]),
  })
  .refine((p) => p.price <= p.mrp, { message: 'cannot be higher than MRP', path: ['price'] });
const updateBody = z.object(productShape).partial();

export async function listCategories(req: Request, res: Response) {
  const q = z.object(pageQuery).parse(req.query);
  const { rows, total } = await categories.list(q.page, q.limit);
  send(res, rows, 200, { ...q, total });
}
export async function getCategory(req: Request, res: Response) {
  const row = await categories.bySlug(String(req.params.slug));
  if (!row) throw notFound('Category not found');
  send(res, row);
}
export async function createCategory(req: Request, res: Response) {
  send(res, await categories.insert(categoryBody.parse(req.body)), 201);
}
export async function updateCategory(req: Request, res: Response) {
  const row = await categories.update(idParam.parse(req.params).id, categoryBody.parse(req.body));
  if (!row) throw notFound('Category not found');
  send(res, row);
}
export async function deleteCategory(req: Request, res: Response) {
  if (!(await categories.remove(idParam.parse(req.params).id))) throw notFound('Category not found');
  send(res, { deleted: true });
}

export async function listProducts(req: Request, res: Response) {
  const q = listQuery.parse(req.query);
  const { rows, total, brands } = await repo.list(q);
  send(res, rows, 200, { page: q.page, limit: q.limit, total, brands });
}
export async function featured(_req: Request, res: Response) {
  send(res, { trending: await repo.trending(8), deals: await repo.deals(8) });
}
export async function getProduct(req: Request, res: Response) {
  send(res, await products.getBySlug(String(req.params.slug)));
}
export async function related(req: Request, res: Response) {
  send(res, await repo.related(idParam.parse(req.params).id, 4));
}
export async function createProduct(req: Request, res: Response) {
  send(res, await products.create(createBody.parse(req.body)), 201);
}
export async function updateProduct(req: Request, res: Response) {
  send(res, await products.update(idParam.parse(req.params).id, updateBody.parse(req.body)));
}
export async function deleteProduct(req: Request, res: Response) {
  await products.archive(idParam.parse(req.params).id);
  send(res, { deleted: true });
}
export async function setStock(req: Request, res: Response) {
  const { stock: n } = z.object({ stock: productShape.stock }).parse(req.body);
  send(res, await products.setStock(idParam.parse(req.params).id, n));
}

export async function internalProduct(req: Request, res: Response) {
  const row = await repo.byId(idParam.parse(req.params).id);
  if (!row) throw notFound('Product not found');
  send(res, row);
}
export async function reserveStock(req: Request, res: Response) {
  const body = z
    .object({ order_id: uuid, items: z.array(z.object({ product_id: uuid, qty: z.number().int().min(1) })).min(1) })
    .parse(req.body);
  send(res, await stock.reserve(body.order_id, body.items));
}
export async function releaseStock(req: Request, res: Response) {
  await stock.release(z.object({ order_id: uuid }).parse(req.body).order_id);
  send(res, { released: true });
}
