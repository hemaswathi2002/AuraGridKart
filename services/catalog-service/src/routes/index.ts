import { Router } from 'express';
import { requireAdmin, requireAuth, requireInternal } from '@auragrid/shared';
import { env } from '../config/env';
import * as c from '../controllers/catalog.controller';

export const router = Router();
const admin = [requireAuth(env.JWT_ACCESS_SECRET), requireAdmin];
const internal = requireInternal(env.INTERNAL_API_KEY);

router.get('/categories', c.listCategories);
router.get('/categories/:slug', c.getCategory);
router.get('/products', c.listProducts);
router.get('/products/featured', c.featured); // must precede /:slug
router.get('/products/:id/related', c.related);
router.get('/products/:slug', c.getProduct);

router.post('/admin/categories', ...admin, c.createCategory);
router.put('/admin/categories/:id', ...admin, c.updateCategory);
router.delete('/admin/categories/:id', ...admin, c.deleteCategory);
router.post('/admin/products', ...admin, c.createProduct);
router.put('/admin/products/:id', ...admin, c.updateProduct);
router.delete('/admin/products/:id', ...admin, c.deleteProduct);
router.patch('/admin/products/:id/stock', ...admin, c.setStock);

router.get('/internal/products/:id', internal, c.internalProduct);
router.post('/internal/products/reserve-stock', internal, c.reserveStock);
router.post('/internal/products/release-stock', internal, c.releaseStock);
