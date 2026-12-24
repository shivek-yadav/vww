import { Router } from 'express';
import { wrap } from '../../lib/utils.js';
import { catalogConfig } from '../../services/catalog.config.js';
import { catalogHandlers, post_menu_bulk, patch_menu_bulk, delete_menu_bulk } from '../../controllers/admin/catalog.controller.js';
import { requireAuth, requireAdmin } from '../../middlewares/auth.middleware.js';
import authRoutes from './auth.routes.js';
import ordersRoutes from './orders.routes.js';
import bookingsRoutes from './bookings.routes.js';
import customersRoutes from './customers.routes.js';
import inquiriesRoutes from './inquiries.routes.js';
import contentRoutes from './content.routes.js';
import settingsRoutes from './settings.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import mediaRoutes from './media.routes.js';
const router = Router();
router.use(authRoutes);
router.use(requireAuth, requireAdmin);
router.post('/menu/bulk', wrap(post_menu_bulk));
router.post('/products/bulk', wrap(post_menu_bulk));
router.patch('/menu/bulk', wrap(patch_menu_bulk));
router.patch('/products/bulk', wrap(patch_menu_bulk));
router.post('/menu/bulk-delete', wrap(delete_menu_bulk));
router.post('/products/bulk-delete', wrap(delete_menu_bulk));
router.delete('/menu/bulk', wrap(delete_menu_bulk));
router.delete('/products/bulk', wrap(delete_menu_bulk));
for (const [name, config] of Object.entries(catalogConfig)) {
    const handlers = catalogHandlers(name, config);
    const aliases = name === 'menu' ? ['menu', 'products'] : name === 'gallery' ? ['gallery', 'showcase'] : [name];
    for (const routeName of aliases) {
        router.get(`/${routeName}`, wrap(handlers.list));
        router.post(`/${routeName}`, wrap(handlers.create));
        router.patch(`/${routeName}/:id`, wrap(handlers.update));
        router.delete(`/${routeName}/:id`, wrap(handlers.remove));
    }
}
router.use(ordersRoutes);
router.use(bookingsRoutes);
router.use(customersRoutes);
router.use(inquiriesRoutes);
router.use(contentRoutes);
router.use(settingsRoutes);
router.use(dashboardRoutes);
router.use(mediaRoutes);
export default router;
