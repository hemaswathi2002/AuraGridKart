import type { Request, Response } from 'express';
import { send, uuid } from '@auragrid/shared';
import { z } from 'zod';
import * as repo from '../repositories/cart.repository';
import * as cart from '../services/cart.service';
import { MAX_QTY } from '../services/totals';

const qty = z.number().int().min(1).max(MAX_QTY);
const productParam = z.object({ product_id: uuid });

export async function get(req: Request, res: Response) {
  send(res, await cart.view(req.user!.id, req.requestId));
}
export async function add(req: Request, res: Response) {
  const b = z.object({ product_id: uuid, qty: qty.default(1) }).parse(req.body);
  send(res, await cart.setQty(req.user!.id, b.product_id, b.qty, 'add', req.requestId), 201);
}
export async function update(req: Request, res: Response) {
  const { product_id } = productParam.parse(req.params);
  const b = z.object({ qty }).parse(req.body);
  send(res, await cart.setQty(req.user!.id, product_id, b.qty, 'set', req.requestId));
}
export async function remove(req: Request, res: Response) {
  await repo.remove(req.user!.id, productParam.parse(req.params).product_id);
  send(res, await cart.view(req.user!.id, req.requestId));
}
export async function clear(req: Request, res: Response) {
  await repo.clear(req.user!.id);
  send(res, await cart.view(req.user!.id, req.requestId));
}
export async function internalGet(req: Request, res: Response) {
  send(res, await repo.lines(z.object({ userId: uuid }).parse(req.params).userId));
}
export async function internalClear(req: Request, res: Response) {
  await repo.clear(z.object({ userId: uuid }).parse(req.params).userId);
  send(res, { cleared: true });
}
