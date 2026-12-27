import { Router } from 'express';
import { requireAuth } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/payment.controller';

export const router = Router();
const auth = requireAuth(env.JWT_ACCESS_SECRET);

router.post('/payments/mock/initiate', auth, c.initiate);
router.post('/payments/mock/confirm', auth, c.confirm);
router.get('/payments/order/:order_id', auth, c.forOrder);
