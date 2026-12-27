import type { Request, Response } from 'express';
import { idParam, notFound, pageQuery, send, verifyAccessToken } from '@auragrid/shared';
import { z } from 'zod';
import { env } from '../config/env';
import * as repo from '../repositories/user.repository';
import * as auth from '../services/auth.service';

const email = z.string().trim().toLowerCase().email('enter a valid email address');
const registerBody = z.object({
  name: z.string().trim().min(2, 'enter your name').max(80),
  email,
  password: z.string().min(8, 'must be at least 8 characters').max(72),
});

export async function register(req: Request, res: Response) {
  const b = registerBody.parse(req.body);
  send(res, await auth.register(b.name, b.email, b.password), 201);
}

export async function login(req: Request, res: Response) {
  const b = z.object({ email, password: z.string().min(1).max(72) }).parse(req.body);
  send(res, await auth.login(b.email, b.password));
}

export async function refresh(req: Request, res: Response) {
  send(res, await auth.refresh(z.object({ refresh_token: z.string().min(1) }).parse(req.body).refresh_token));
}

export async function logout(req: Request, res: Response) {
  await repo.revokeAllTokens(req.user!.id);
  send(res, { logged_out: true });
}

async function userOr404(id: string) {
  const user = await repo.findById(id);
  if (!user) throw notFound('User not found');
  return user;
}

export async function me(req: Request, res: Response) {
  send(res, await userOr404(req.user!.id));
}

export async function verifyToken(req: Request, res: Response) {
  const { token } = z.object({ token: z.string() }).parse(req.body);
  send(res, verifyAccessToken(token, env.JWT_ACCESS_SECRET));
}

export async function listUsers(req: Request, res: Response) {
  const q = z.object({ ...pageQuery, search: z.string().trim().max(80).optional() }).parse(req.query);
  const { rows, total } = await repo.listUsers(q.search, q.page, q.limit);
  send(res, rows, 200, { page: q.page, limit: q.limit, total });
}

export async function getUser(req: Request, res: Response) {
  send(res, await userOr404(idParam.parse(req.params).id));
}

export async function updateUser(req: Request, res: Response) {
  const { name } = z.object({ name: z.string().trim().min(2).max(80) }).parse(req.body);
  const user = await repo.updateName(idParam.parse(req.params).id, name);
  if (!user) throw notFound('User not found');
  send(res, user);
}

export async function setStatus(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const { status } = z.object({ status: z.enum(['active', 'blocked']) }).parse(req.body);
  const user = await repo.updateStatus(id, status);
  if (!user) throw notFound('User not found');
  if (status === 'blocked') await repo.revokeAllTokens(id);
  send(res, user);
}
