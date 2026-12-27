import { Router } from 'express';
import { requireAdmin, requireAuth } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/media.controller';

export const router = Router();
const admin = [requireAuth(env.JWT_ACCESS_SECRET), requireAdmin];

router.post('/media/presign', ...admin, c.presign);
router.delete('/media', ...admin, c.remove);
