import type { Request, Response } from 'express';
import { idParam, pageQuery, send, uuid } from '@auragrid/shared';
import { z } from 'zod';
import * as repo from '../repositories/user.repository';
import * as users from '../services/user.service';

const phone = z.string().regex(/^[6-9]\d{9}$/, 'enter a 10 digit mobile number');
const addressBody = z.object({
  line1: z.string().trim().min(3, 'enter your street address').max(160),
  line2: z.string().trim().max(160).default(''),
  city: z.string().trim().min(2, 'enter your city').max(60),
  state: z.string().trim().min(2, 'enter your state').max(60),
  pincode: z.string().regex(/^[1-9]\d{5}$/, 'enter a 6 digit pincode'),
  phone,
  is_default: z.boolean().default(false),
});

export async function getProfile(req: Request, res: Response) {
  send(res, await users.getProfile(req.user!.id, req.requestId));
}

export async function updateProfile(req: Request, res: Response) {
  const b = z.object({ name: z.string().trim().min(2).max(80), phone: phone.nullable().default(null) }).parse(req.body);
  send(res, await users.updateProfile(req.user!.id, b.name, b.phone, req.requestId));
}

export async function listAddresses(req: Request, res: Response) {
  const q = z.object(pageQuery).parse(req.query);
  const { rows, total } = await repo.listAddresses(req.user!.id, q.page, q.limit);
  send(res, rows, 200, { ...q, total });
}

export async function createAddress(req: Request, res: Response) {
  send(res, await repo.saveAddress(req.user!.id, addressBody.parse(req.body)), 201);
}

export async function updateAddress(req: Request, res: Response) {
  send(res, await users.updateAddress(req.user!.id, idParam.parse(req.params).id, addressBody.parse(req.body)));
}

export async function deleteAddress(req: Request, res: Response) {
  await users.removeAddress(req.user!.id, idParam.parse(req.params).id);
  send(res, { deleted: true });
}

export async function listUsers(req: Request, res: Response) {
  const q = z.object({ ...pageQuery, search: z.string().trim().max(80).optional() }).parse(req.query);
  const params = new URLSearchParams({ page: String(q.page), limit: String(q.limit) });
  if (q.search) params.set('search', q.search);
  const result = await users.listUsers(params.toString(), req.requestId);
  send(res, result.data, 200, result.meta);
}

export async function setStatus(req: Request, res: Response) {
  const { status } = z.object({ status: z.enum(['active', 'blocked']) }).parse(req.body);
  send(res, await users.setStatus(req.user!.id, idParam.parse(req.params).id, status, req.requestId));
}

export async function internalAddress(req: Request, res: Response) {
  const p = z.object({ userId: uuid, id: uuid }).parse(req.params);
  send(res, await users.getAddress(p.userId, p.id));
}
