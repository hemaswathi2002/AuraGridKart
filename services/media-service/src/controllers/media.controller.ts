import type { Request, Response } from 'express';
import { send } from '@auragrid/shared';
import { z } from 'zod';
import * as storage from '../services/storage.service';

export const presignBody = z.object({
  file_name: z.string().min(1).max(200), // accepted for the API contract, never used in the object key
  file_type: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  file_size: z.number().int().positive().max(storage.MAX_BYTES, 'image must be 5 MB or smaller'),
  folder: z.enum(['products', 'categories']),
});
export const keySchema = z.string().regex(/^(products|categories)\/[0-9a-f-]{36}\.(jpg|png|webp)$/, 'invalid key');

export async function presign(req: Request, res: Response) {
  const b = presignBody.parse(req.body);
  send(res, await storage.presign(b.folder, b.file_type, b.file_size));
}

export async function remove(req: Request, res: Response) {
  await storage.remove(z.object({ key: keySchema }).parse(req.body).key);
  send(res, { deleted: true });
}
