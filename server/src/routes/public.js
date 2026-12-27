import { Router } from 'express';
import * as controller from '../controllers/public.controller.js';
import * as analyticsController from '../controllers/analytics.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
const router = Router();
const cachePublic = (seconds = 60) => (req, res, next) => {
    res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 5}`);
    next();
};
router.get('/settings/public', cachePublic(60), controller.get_settings_public);
router.get('/categories', cachePublic(60), controller.get_categories);
router.get('/products', cachePublic(60), controller.get_menu);
router.get('/products/:slug', cachePublic(60), controller.get_menu_slug);
router.get('/showcase', cachePublic(60), controller.get_gallery);
router.get('/faqs', cachePublic(120), controller.get_faqs);
router.get('/testimonials', cachePublic(120), controller.get_testimonials);
router.get('/pages/:slug', cachePublic(120), controller.get_pages_slug);
router.get('/sitemap.xml', controller.get_sitemap_xml);
router.get('/coupons/validate', controller.validate_coupon);
router.post('/analytics/track', optionalAuth, analyticsController.track_event);
router.post('/inquiries', optionalAuth, controller.post_inquiries);
router.post('/wholesale-orders', optionalAuth, controller.post_order_request);
// Legacy aliases kept for backwards compatibility
router.get('/menu', cachePublic(60), controller.get_menu);
router.get('/menu/:slug', cachePublic(60), controller.get_menu_slug);
router.get('/gallery', cachePublic(60), controller.get_gallery);
router.post('/order-request', optionalAuth, controller.post_order_request);
router.post('/orders', optionalAuth, controller.post_order_request);
export default router;
