import { useEffect, useRef } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams, useNavigationType } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from '../context/AppContext';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PublicLayout } from '../components/Layout';
import { Loading } from '../components/UI';
import { Home } from '../features/public/pages/Home';
import { About } from '../features/public/pages/About';
import { MenuPage } from '../features/public/pages/MenuPage';
import { ProductDetails } from '../features/public/pages/ProductDetails';
import { Gallery } from '../features/public/pages/Gallery';
import { Contact } from '../features/public/pages/Contact';
import { BookingPage } from '../features/public/pages/BookingPage';
import { TermsAndConditions } from '../features/public/pages/TermsAndConditions';
import { Login } from '../features/auth/pages/Login';
import { Register } from '../features/auth/pages/Register';
import { ForgotPassword } from '../features/auth/pages/ForgotPassword';
import { ResetPassword } from '../features/auth/pages/ResetPassword';
import { Cart } from '../features/customer/pages/Cart';
import { Checkout } from '../features/customer/pages/Checkout';
import { AccountLayout } from '../features/customer/pages/AccountLayout';
import { AccountHome } from '../features/customer/pages/AccountHome';
import { MyOrders } from '../features/customer/pages/MyOrders';
import { MyBookings } from '../features/customer/pages/MyBookings';
import { AdminLogin } from '../features/admin/pages/AdminLogin';
import { AdminLayout } from '../features/admin/pages/AdminLayout';
import { AdminDashboard } from '../features/admin/pages/AdminDashboard';
import { AdminMenu } from '../features/admin/pages/AdminMenu';
import { AdminCategories } from '../features/admin/pages/AdminCategories';
import { AdminBookings } from '../features/admin/pages/AdminBookings';
import { AdminOrders } from '../features/admin/pages/AdminOrders';
import { AdminCustomers } from '../features/admin/pages/AdminCustomers';
import { AdminGallery } from '../features/admin/pages/AdminGallery';
import { AdminContent } from '../features/admin/pages/AdminContent';
import { AdminCoupons } from '../features/admin/pages/AdminCoupons';
import { AdminInquiries } from '../features/admin/pages/AdminInquiries';
import { AdminReports } from '../features/admin/pages/AdminReports';
import { AdminSettings } from '../features/admin/pages/AdminSettings';
import { AdminFaqs } from '../features/admin/pages/AdminFaqs';
import { AdminTestimonials } from '../features/admin/pages/AdminTestimonials';
import { AdminActivity } from '../features/admin/pages/AdminActivity';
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

const ROUTE_SEO = {
    '/': {
        title: 'Vijay Woollen Work | Manufacturer of School Uniforms & Winter Knitwear in Ludhiana',
        description: 'Direct Ludhiana factory wholesale supplier of School Uniform Sweaters, Blazers, Shirts, Pants, Skirts, NCC Sweaters, Tracksuits & Corporate Apparel.'
    },
    '/products': {
        title: 'Uniform & Knitwear Product Catalog | Vijay Woollen Work',
        description: 'Browse 300+ factory-direct school uniform sweaters, full dress sets, blazers, polo t-shirts, tracksuits & ladies winter knitwear with wholesale rates.'
    },
    '/about': {
        title: 'About Our Ludhiana Factory | Vijay Woollen Work',
        description: 'MSME Udyam & GST registered school uniform and winter knitwear manufacturing unit in Purana Bazaar, Ludhiana, Punjab since 2016.'
    },
    '/showcase': {
        title: 'Factory Showcase, Rate Lists & YouTube Videos | Vijay Woollen Work',
        description: 'View official Vijay Woollen Work wholesale rate lists, uniform manufacturing showcase, packaging, and factory production videos.'
    },
    '/wholesale-quote': {
        title: 'Request Bulk Wholesale Quotation & Samples | Vijay Woollen Work',
        description: 'Submit wholesale bulk requirements for school sweaters, blazers, shirts, pants, or private label manufacturing directly to our Ludhiana factory.'
    },
    '/contact': {
        title: 'Contact Factory & Wholesale Inquiries | Vijay Woollen Work',
        description: 'Contact Vijay Woollen Work in Ludhiana, Punjab (+91 84272 57106) for wholesale school uniform orders, samples, and pan-India dispatch.'
    },
    '/terms-and-conditions': {
        title: 'Terms & Conditions | Vijay Woollen Work',
        description: 'Wholesale trade terms, MOQs, 5% GST invoicing, proforma advance, production timeline, and Ludhiana jurisdiction for Vijay Woollen Work.'
    }
};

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
        const meta = ROUTE_SEO[pathname];
        if (meta) {
            document.title = meta.title;
            const descEl = document.querySelector('meta[name="description"]');
            if (descEl) descEl.setAttribute('content', meta.description);
            const ogTitle = document.querySelector('meta[property="og:title"]');
            if (ogTitle) ogTitle.setAttribute('content', meta.title);
            const ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc) ogDesc.setAttribute('content', meta.description);
        }
        const canonical = document.querySelector('link[rel="canonical"]');
        if (canonical && !pathname.startsWith('/products/')) {
            canonical.setAttribute('href', `https://www.vijaywoollenwork.in${pathname === '/' ? '/' : pathname}`);
        }
        const ogUrl = document.querySelector('meta[property="og:url"]');
        if (ogUrl && !pathname.startsWith('/products/')) {
            ogUrl.setAttribute('content', `https://www.vijaywoollenwork.in${pathname === '/' ? '/' : pathname}`);
        }
        if (firstNavigationRef.current) {
            firstNavigationRef.current = false;
        } else if (typeof window.gtag === 'function') {
            window.gtag('config', 'G-QPBDKHYWWB', {
                page_path: `${pathname}${location.search || ''}`,
                page_title: document.title
            });
        }
    }, [pathname, location.key, location.search, navType]);
    return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <ErrorBoundary>
            <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="about-us" element={<RedirectWithQuery to="/about" />} />
            <Route path="about-factory" element={<RedirectWithQuery to="/about" />} />
            <Route path="products" element={<MenuPage />} />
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
