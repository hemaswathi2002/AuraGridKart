import type { Request, Response } from 'express';
import { businessRule, idParam, pageQuery, send, uuid } from '@auragrid/shared';
import { z } from 'zod';
import * as repo from '../repositories/order.repository';
import * as orders from '../services/order.service';

const status = z.enum(['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']);
const method = z.enum(['COD', 'MOCK_UPI', 'MOCK_CARD']);
const listQuery = z.object({ ...pageQuery, status: status.optional(), search: z.string().trim().max(80).optional() });
const id = (req: Request) => idParam.parse(req.params).id;

export async function create(req: Request, res: Response) {
  const b = z.object({ address_id: uuid, payment_method: method, coupon_code: z.string().optional() }).parse(req.body);
  if (b.coupon_code) throw businessRule('Coupons are not available yet');
  send(res, await orders.place(req.user!.id, b.address_id, b.payment_method, req.requestId), 201);
}

async function sendList(req: Request, res: Response, userId?: string) {
  const q = listQuery.parse(req.query);
  const { rows, total } = await repo.list({ ...q, search: userId ? undefined : q.search, userId });
  send(res, rows, 200, { page: q.page, limit: q.limit, total });
}
export const listMine = (req: Request, res: Response) => sendList(req, res, req.user!.id);
export const listAll = (req: Request, res: Response) => sendList(req, res);

export async function getMine(req: Request, res: Response) {
  send(res, await orders.get(id(req), req.user!.id));
}
export async function getAny(req: Request, res: Response) {
  send(res, await orders.get(id(req)));
}
export async function cancel(req: Request, res: Response) {
  send(res, await orders.cancel(id(req), req.user!.id, req.requestId));
}
export async function setStatus(req: Request, res: Response) {
  const b = z.object({ status }).parse(req.body);
  send(res, await orders.setStatus(id(req), b.status, req.requestId));
}
export async function stats(req: Request, res: Response) {
  send(res, await orders.dashboard(req.requestId));
}
export async function setPayment(req: Request, res: Response) {
  const b = z.object({ payment_status: z.enum(['paid', 'failed']), payment_method: method }).parse(req.body);
  send(res, await orders.setPayment(id(req), b.payment_status, b.payment_method));
}
