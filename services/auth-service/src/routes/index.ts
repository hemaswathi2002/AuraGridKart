import { Router } from 'express';
import { requireAuth, requireInternal } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/auth.controller';

export const router = Router();
const auth = requireAuth(env.JWT_ACCESS_SECRET);
const internal = requireInternal(env.INTERNAL_API_KEY);

router.post('/auth/register', c.register);
router.post('/auth/login', c.login);
router.post('/auth/refresh', c.refresh);
router.post('/auth/logout', auth, c.logout);
router.get('/auth/me', auth, c.me);

router.post('/internal/verify-token', internal, c.verifyToken);
router.get('/internal/users', internal, c.listUsers);
router.get('/internal/users/:id', internal, c.getUser);
router.patch('/internal/users/:id', internal, c.updateUser);
router.patch('/internal/users/:id/status', internal, c.setStatus);
