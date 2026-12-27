import { Router } from 'express';
import { requireAuth, requireInternal } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/cart.controller';

export const router = Router();
const auth = requireAuth(env.JWT_ACCESS_SECRET);
const internal = requireInternal(env.INTERNAL_API_KEY);

router.get(['/cart', '/cart/items'], auth, c.get);
router.post('/cart/items', auth, c.add);
router.put('/cart/items/:product_id', auth, c.update);
router.delete('/cart/items/:product_id', auth, c.remove);
router.delete('/cart', auth, c.clear);
router.get('/internal/carts/:userId', internal, c.internalGet);
router.delete('/internal/carts/:userId', internal, c.internalClear);
