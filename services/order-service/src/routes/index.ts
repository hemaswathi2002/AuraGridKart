import { Router } from 'express';
import { requireAdmin, requireAuth, requireInternal } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/order.controller';

export const router = Router();
const auth = requireAuth(env.JWT_ACCESS_SECRET);
const admin = [auth, requireAdmin];
const internal = requireInternal(env.INTERNAL_API_KEY);

router.post('/orders', auth, c.create);
router.get('/orders', auth, c.listMine);
router.get('/orders/:id', auth, c.getMine);
router.post('/orders/:id/cancel', auth, c.cancel);

router.get('/admin/orders', ...admin, c.listAll);
router.get('/admin/orders/:id', ...admin, c.getAny);
router.patch('/admin/orders/:id/status', ...admin, c.setStatus);
router.get('/admin/dashboard/stats', ...admin, c.stats);

router.get('/internal/orders/:id', internal, c.getAny);
router.patch('/internal/orders/:id/payment', internal, c.setPayment);
