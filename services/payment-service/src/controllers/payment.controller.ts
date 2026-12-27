import type { Request, Response } from 'express';
import { pageQuery, send, uuid } from '@auragrid/shared';
import { z } from 'zod';
import * as repo from '../repositories/payment.repository';
import * as payments from '../services/payment.service';

export async function initiate(req: Request, res: Response) {
  const b = z.object({ order_id: uuid, method: z.enum(['MOCK_UPI', 'MOCK_CARD']) }).parse(req.body);
  send(res, await payments.initiate(req.user!.id, b.order_id, b.method, req.requestId), 201);
}
export async function confirm(req: Request, res: Response) {
  const b = z.object({ payment_id: uuid, status: z.enum(['success', 'failed']) }).parse(req.body);
  send(res, await payments.confirm(req.user!.id, b.payment_id, b.status, req.requestId));
}
export async function forOrder(req: Request, res: Response) {
  const { order_id } = z.object({ order_id: uuid }).parse(req.params);
  const q = z.object(pageQuery).parse(req.query);
  const { rows, total } = await repo.listForOrder(order_id, req.user!.id, q.page, q.limit);
  send(res, rows, 200, { ...q, total });
}
