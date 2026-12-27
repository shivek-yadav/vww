import { useEffect, useRef, lazy, Suspense } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams, useNavigationType } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from '../context/AppContext';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PublicLayout } from '../components/Layout';
import { applyPageSeo, STATIC_ROUTE_SEO } from '../utils/seo';
import { trackEvent } from '../utils/tracker';
import { Loading } from '../components/UI';
import { Home } from '../features/public/pages/Home';

const lazyNamed = (loader, name) => lazy(() => loader().then(m => ({ default: m[name] })));

const About = lazyNamed(() => import('../features/public/pages/About'), 'About');
const MenuPage = lazyNamed(() => import('../features/public/pages/MenuPage'), 'MenuPage');
const ProductDetails = lazyNamed(() => import('../features/public/pages/ProductDetails'), 'ProductDetails');
const Gallery = lazyNamed(() => import('../features/public/pages/Gallery'), 'Gallery');
const Contact = lazyNamed(() => import('../features/public/pages/Contact'), 'Contact');
const BookingPage = lazyNamed(() => import('../features/public/pages/BookingPage'), 'BookingPage');
const TermsAndConditions = lazyNamed(() => import('../features/public/pages/TermsAndConditions'), 'TermsAndConditions');
const Login = lazyNamed(() => import('../features/auth/pages/Login'), 'Login');
const Register = lazyNamed(() => import('../features/auth/pages/Register'), 'Register');
const ForgotPassword = lazyNamed(() => import('../features/auth/pages/ForgotPassword'), 'ForgotPassword');
const ResetPassword = lazyNamed(() => import('../features/auth/pages/ResetPassword'), 'ResetPassword');
const Cart = lazyNamed(() => import('../features/customer/pages/Cart'), 'Cart');
const Checkout = lazyNamed(() => import('../features/customer/pages/Checkout'), 'Checkout');
const AccountLayout = lazyNamed(() => import('../features/customer/pages/AccountLayout'), 'AccountLayout');
const AccountHome = lazyNamed(() => import('../features/customer/pages/AccountHome'), 'AccountHome');
const MyOrders = lazyNamed(() => import('../features/customer/pages/MyOrders'), 'MyOrders');
const MyBookings = lazyNamed(() => import('../features/customer/pages/MyBookings'), 'MyBookings');
const AdminLogin = lazyNamed(() => import('../features/admin/pages/AdminLogin'), 'AdminLogin');
const AdminLayout = lazyNamed(() => import('../features/admin/pages/AdminLayout'), 'AdminLayout');
const AdminDashboard = lazyNamed(() => import('../features/admin/pages/AdminDashboard'), 'AdminDashboard');
const AdminMenu = lazyNamed(() => import('../features/admin/pages/AdminMenu'), 'AdminMenu');
const AdminCategories = lazyNamed(() => import('../features/admin/pages/AdminCategories'), 'AdminCategories');
const AdminBookings = lazyNamed(() => import('../features/admin/pages/AdminBookings'), 'AdminBookings');
const AdminOrders = lazyNamed(() => import('../features/admin/pages/AdminOrders'), 'AdminOrders');
const AdminCustomers = lazyNamed(() => import('../features/admin/pages/AdminCustomers'), 'AdminCustomers');
const AdminGallery = lazyNamed(() => import('../features/admin/pages/AdminGallery'), 'AdminGallery');
const AdminContent = lazyNamed(() => import('../features/admin/pages/AdminContent'), 'AdminContent');
const AdminCoupons = lazyNamed(() => import('../features/admin/pages/AdminCoupons'), 'AdminCoupons');
const AdminInquiries = lazyNamed(() => import('../features/admin/pages/AdminInquiries'), 'AdminInquiries');
const AdminReports = lazyNamed(() => import('../features/admin/pages/AdminReports'), 'AdminReports');
const AdminSettings = lazyNamed(() => import('../features/admin/pages/AdminSettings'), 'AdminSettings');
const AdminFaqs = lazyNamed(() => import('../features/admin/pages/AdminFaqs'), 'AdminFaqs');
const AdminTestimonials = lazyNamed(() => import('../features/admin/pages/AdminTestimonials'), 'AdminTestimonials');
const AdminActivity = lazyNamed(() => import('../features/admin/pages/AdminActivity'), 'AdminActivity');
function RequireRole({ role, children }) {
    const { user, authLoading } = useApp();
    const location = useLocation();
    if (authLoading)
        return <Loading />;
    if (!user || user.role !== role)
        return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} state={{ from: location.pathname }} replace/>;
    return children;
}
function NotFound() { return <div className="container notfound"><h1>404</h1><h2>Product or Page Not Found</h2><p>Let's get you back to our uniform and knitwear catalog.</p><a className="btn btn-gold" href="/">Return to Catalog</a></div>; }

function RedirectWithQuery({ to }) {
    const { search } = useLocation();
    return <Navigate to={`${to}${search}`} replace />;
}

function LegacyProductRedirect() {
    const { id } = useParams();
    const { search } = useLocation();
    return <Navigate to={`/products/${id}${search}`} replace />;
}

const scrollPositions = new Map();

function resolveRouteSeo(pathname) {
    if (STATIC_ROUTE_SEO[pathname]) return STATIC_ROUTE_SEO[pathname];
    if (pathname.startsWith('/account')) return STATIC_ROUTE_SEO['/account'];
    if (pathname.startsWith('/admin')) return STATIC_ROUTE_SEO['/admin'];
    return null;
}

function ScrollToTop() {
    const location = useLocation();
    const { pathname } = location;
    const navType = useNavigationType();
    const firstNavigationRef = useRef(true);

    useEffect(() => {
        const key = location.key || pathname;
        const save = () => scrollPositions.set(key, window.scrollY);
        window.addEventListener('scroll', save, { passive: true });
        return () => {
            scrollPositions.set(key, window.scrollY);
            window.removeEventListener('scroll', save);
        };
    }, [location.key, pathname]);

    useEffect(() => {
        if (navType === 'POP') {
            const savedY = scrollPositions.get(location.key || pathname);
            if (typeof savedY === 'number') {
                requestAnimationFrame(() => window.scrollTo({ top: savedY, left: 0, behavior: 'instant' }));
            }
        } else {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }

        // Dynamic pages (/category/:slug, /products?category=..., and /products/:slug) apply their own rich SEO & JSON-LD
        const isProductDetail = pathname.startsWith('/products/');
        const isCategoryPage = pathname.startsWith('/category/');
        const hasCategoryParam = pathname === '/products' && new URLSearchParams(location.search).has('category');
        if (!isProductDetail && !isCategoryPage && !hasCategoryParam) {
            const meta = resolveRouteSeo(pathname);
            const canonicalUrl = `https://www.vijaywoollenwork.in${pathname === '/' ? '/' : pathname}`;
            applyPageSeo({
                ...(meta || {}),
                canonicalUrl,
                jsonLd: null
            });
        }

        if (firstNavigationRef.current) {
            firstNavigationRef.current = false;
        } else if (typeof window.gtag === 'function') {
            window.gtag('config', 'G-QPBDKHYWWB', {
                page_path: `${pathname}${location.search || ''}`,
                page_title: document.title
            });
        }

        // First-party visitor & funnel analytics (non-blocking)
        if (!pathname.startsWith('/admin')) {
            trackEvent('page_view', { path: pathname, label: document.title });
            if (pathname === '/cart') {
                trackEvent('view_cart', { path: pathname, label: 'Quote Cart Page' });
            } else if (pathname === '/checkout') {
                trackEvent('begin_checkout', { path: pathname, label: 'Wholesale Checkout Page' });
            } else if (pathname.startsWith('/category/')) {
                const slug = pathname.replace('/category/', '').split('/')[0];
                trackEvent('view_category', { path: pathname, label: slug });
            }
        }
    }, [pathname, location.key, location.search, navType]);

    // Global delegated listener for WhatsApp, Phone Call, and Catalog PDF downloads
    useEffect(() => {
        const handleOutboundClick = (e) => {
            const anchor = e.target?.closest?.('a');
            if (!anchor) return;
            const href = String(anchor.getAttribute('href') || '').trim();
            if (!href) return;
            if (href.includes('wa.me/') || href.includes('api.whatsapp.com')) {
                trackEvent('whatsapp_click', { label: anchor.textContent?.trim().slice(0, 100) || 'WhatsApp' });
            } else if (href.startsWith('tel:')) {
                trackEvent('call_click', { label: href.replace('tel:', '') });
            } else if (/\.pdf(\?|$)/i.test(href)) {
                trackEvent('download_catalog', { label: anchor.textContent?.trim().slice(0, 100) || 'Catalog PDF' });
            }
        };
        document.addEventListener('click', handleOutboundClick, { passive: true });
        return () => document.removeEventListener('click', handleOutboundClick);
    }, []);
    return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <ErrorBoundary>
            <Suspense fallback={<Loading label="Loading page..." />}>
              <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="about-us" element={<RedirectWithQuery to="/about" />} />
            <Route path="about-factory" element={<RedirectWithQuery to="/about" />} />
            <Route path="products" element={<MenuPage />} />
            <Route path="category/:categorySlug" element={<MenuPage />} />
            <Route path="products/:id" element={<ProductDetails />} />
            <Route path="showcase" element={<Gallery />} />
            <Route path="wholesale-quote" element={<BookingPage />} />
            <Route path="contact" element={<Contact />} />
            <Route path="terms-and-conditions" element={<TermsAndConditions />} />
            <Route path="terms" element={<RedirectWithQuery to="/terms-and-conditions" />} />
            {/* Legacy URL redirects for SEO continuity */}
            <Route path="menu" element={<RedirectWithQuery to="/products" />} />
            <Route path="menu/:id" element={<LegacyProductRedirect />} />
            <Route path="product/:id" element={<LegacyProductRedirect />} />
            <Route path="catalog/:id" element={<LegacyProductRedirect />} />
            <Route path="gallery" element={<RedirectWithQuery to="/showcase" />} />
            <Route path="booking" element={<RedirectWithQuery to="/wholesale-quote" />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route
              path="account"
              element={
                <RequireRole role="customer">
                  <AccountLayout />
                </RequireRole>
              }
            >
              <Route index element={<AccountHome />} />
              <Route path="orders" element={<MyOrders />} />
              <Route path="sample-requests" element={<MyBookings />} />
              <Route path="bookings" element={<RedirectWithQuery to="/account/sample-requests" />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="admin/login" element={<AdminLogin />} />
          <Route
            path="admin"
            element={
              <RequireRole role="admin">
                <AdminLayout />
              </RequireRole>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="menu" element={<AdminMenu />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="coupons" element={<AdminCoupons />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="faqs" element={<AdminFaqs />} />
            <Route path="testimonials" element={<AdminTestimonials />} />
            <Route path="inquiries" element={<AdminInquiries />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="activity" element={<AdminActivity />} />
          </Route>
        </Routes>
            </Suspense>
          </ErrorBoundary>

        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              fontFamily: 'DM Sans,sans-serif',
              borderRadius: 12,
            },
          }}
        />

        <Analytics mode={import.meta.env.PROD ? 'production' : 'development'} />
      </BrowserRouter>
    </AppProvider>
    </ErrorBoundary>
  );
}
