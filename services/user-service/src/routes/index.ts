import { Router } from 'express';
import { requireAdmin, requireAuth, requireInternal } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/user.controller';

export const router = Router();
const auth = requireAuth(env.JWT_ACCESS_SECRET);

router.get('/users/me/profile', auth, c.getProfile);
router.put('/users/me/profile', auth, c.updateProfile);
router.get('/users/me/addresses', auth, c.listAddresses);
router.post('/users/me/addresses', auth, c.createAddress);
router.put('/users/me/addresses/:id', auth, c.updateAddress);
router.delete('/users/me/addresses/:id', auth, c.deleteAddress);

router.get('/admin/users', auth, requireAdmin, c.listUsers);
router.patch('/admin/users/:id/status', auth, requireAdmin, c.setStatus);

router.get('/internal/users/:userId/addresses/:id', requireInternal(env.INTERNAL_API_KEY), c.internalAddress);
