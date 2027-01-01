import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
    Phone, Mail, MapPin, Instagram, Facebook, Youtube, Twitter, Linkedin, Menu as MenuIcon, X,
    ShoppingBag, UserRound, ArrowRight, Clock, Heart, LogOut, Sparkles,
    ShieldCheck, CalendarDays, Award, MessageCircle, FileText, Factory,
    ChevronRight, Building2, Package
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SyncStatusPill } from './SyncStatusPill';

export function Header() {
    const { settings, cartCount, user, logout } = useApp();
    const [mobile, setMobile] = useState(false);
    const [account, setAccount] = useState(false);
    const popRef = useRef(null);
    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        setMobile(false);
        setAccount(false);
    }, [location]);

    // Prevent body scroll when mobile drawer is open
    useEffect(() => {
        if (mobile) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [mobile]);

    useEffect(() => {
        function handleClickOutside(e) {
            if (popRef.current && !popRef.current.contains(e.target)) {
                setAccount(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const links = [
        { to: '/', label: 'Home' },
        { to: '/products', label: 'Product Catalog' },
        { to: '/about', label: 'About Factory' },
        { to: '/showcase', label: 'Showcase' },
        { to: '/contact', label: 'Contact & Orders' }
    ];

    const phoneNumber = settings.phone || '+91 84272 57106';
    const cleanPhone = phoneNumber.replace(/[^0-9+]/g, '');

    return (
        <>
            {/* Dynamic Announcement Bar configured by Admin */}
            {settings.announcementEnabled && settings.announcement && (
                <div className="announcement-bar">
                    <div className="container announcement-inner">
                        <span className="announcement-text">
                            <Sparkles size={14} className="announcement-sparkle" />
                            {settings.announcement}
                        </span>
                    </div>
                </div>
            )}

            {/* Topbar */}
            <div className="topbar">
                <div className="container topbar-inner">
                    <div className="topbar-left" style={{ display: 'flex', gap: '18px', alignItems: 'center' }}>
                        <span className="topbar-location">
                            <MapPin size={13} />
                            Ludhiana, Punjab · India's Knitwear Capital
                        </span>
                        <span className="desktop-only-badge">
                            <Award size={13} />
                            GST: 03AWNPV3468J1ZX · MSME Udyam Certified
                        </span>
                    </div>
                    <div className="topbar-right" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <a href="https://wa.me/918427257106?text=Hi%20Vijay%20Woollen%20Work,%20I%20would%20like%20to%20inquire%20about%20bulk%20uniform%20rates." target="_blank" rel="noreferrer" style={{ color: '#e2e8f0', fontWeight: '600' }}>
                            <MessageCircle size={13} style={{ color: '#4ade80' }} />
                            <span className="topbar-label-prefix">WhatsApp:</span> +91 84272 57106
                        </a>
                        <a href={`tel:${cleanPhone}`} className="topbar-phone" style={{ color: '#ffffff', fontWeight: '700' }}>
                            <Phone size={13} />
                            <span className="topbar-label-prefix">Direct Mill:</span> {phoneNumber}
                        </a>
                    </div>
                </div>
            </div>

            {/* Site Header */}
            <header className="site-header">
                <div className="container nav-inner">
                    <Link to="/" className="brand" aria-label="Vijay Woollen Work Home" style={{ minWidth: 0 }}>
                        <img 
                            src="/vww/branding/Vijay Woollen Works Logo.png" 
                            alt="Vijay Woollen Work" 
                            width="42"
                            height="42"
                            decoding="async"
                            className="brand-logo-img"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <span className="brand-copy" style={{ minWidth: 0 }}>
                            <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                VIJAY WOOLLEN WORK
                            </strong>
                            <small className="brand-tagline">
                                UNIFORMS & WINTER KNITWEAR MANUFACTURER
                            </small>
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="main-nav desktop-nav" aria-label="Main navigation">
                        {links.map(({ to, label }) => (
                            <NavLink to={to} key={to} end={to === '/'}>
                                {label}
                            </NavLink>
                        ))}
                    </nav>

                    {/* Actions Right */}
                    <div className="nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <Link to="/cart" className="nav-icon cart-icon" aria-label="Quotations Cart" title="View Quote Items">
                            <ShoppingBag size={21} />
                            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                        </Link>

                        {/* Account Menu Popover */}
                        <div className="account-pop" ref={popRef}>
                            <button
                                className={`nav-icon ${user ? 'has-user' : ''}`}
                                onClick={() => user ? setAccount(!account) : navigate('/login')}
                                aria-label="Account menu"
                                title={user ? user.name : 'Sign In'}
                                style={{ border: 'none', background: 'none', padding: user ? '2px' : '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                {user ? (
                                    <span style={{
                                        width: '30px',
                                        height: '30px',
                                        borderRadius: '50%',
                                        background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                                        color: '#ffffff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        boxShadow: '0 2px 6px rgba(30,58,138,0.25)',
                                        border: '1.5px solid #ffffff'
                                    }}>
                                        {user.name ? user.name.trim().charAt(0).toUpperCase() : 'U'}
                                    </span>
                                ) : (
                                    <UserRound size={21} />
                                )}
                            </button>

                            {user && account && (
                                <div className="account-dropdown">
                                    <div className="dropdown-head" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{
                                            width: '38px',
                                            height: '38px',
                                            borderRadius: '50%',
                                            background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                                            color: '#ffffff',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '16px',
                                            fontWeight: '800',
                                            flexShrink: 0
                                        }}>
                                            {user.name ? user.name.trim().charAt(0).toUpperCase() : 'U'}
                                        </div>
                                        <div style={{ minWidth: 0, overflow: 'hidden' }}>
                                            <strong style={{ display: 'block', fontSize: '13px', color: '#0f172a', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.name}</strong>
                                            <small style={{ color: '#64748b', fontSize: '11px', display: 'block', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.email}</small>
                                            <span className={`badge-role badge-${user.role}`}>{user.role}</span>
                                        </div>
                                    </div>
                                    <hr />
                                    {user.role === 'customer' && (
                                        <>
                                            <Link to="/account" onClick={() => setAccount(false)}>
                                                <UserRound size={15} /> My Profile & Institution
                                            </Link>
                                            <Link to="/account/orders" onClick={() => setAccount(false)}>
                                                <ShoppingBag size={15} /> Wholesale Orders
                                            </Link>
                                            <Link to="/account/sample-requests" onClick={() => setAccount(false)}>
                                                <CalendarDays size={15} /> Sample Requests
                                            </Link>
                                        </>
                                    )}
                                    {user.role === 'admin' && (
                                        <Link to="/admin" onClick={() => setAccount(false)}>
                                            <ShieldCheck size={15} /> Admin Portal
                                        </Link>
                                    )}
                                    <hr />
                                    <button
                                        className="dropdown-logout"
                                        onClick={async () => {
                                            await logout();
                                            setAccount(false);
                                            navigate('/');
                                        }}
                                    >
                                        <LogOut size={14} /> Sign out
                                    </button>
                                </div>
                            )}
                        </div>

                        <Link to="/wholesale-quote" className="btn btn-nav desktop-quote-btn" style={{ background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', color: '#ffffff', minHeight: '40px', padding: '0 18px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', gap: '7px', boxShadow: '0 4px 12px rgba(30, 58, 138, 0.22)' }}>
                            Bulk Quote <ArrowRight size={14} />
                        </Link>

                        {/* Mobile Hamburger Button */}
                        <button
                            className="mobile-toggle"
                            onClick={() => setMobile(!mobile)}
                            aria-label="Toggle menu"
                        >
                            {mobile ? <X size={26} /> : <MenuIcon size={26} />}
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile Drawer Backdrop & Slide-out Menu (Rendered at top-level for clean z-index) */}
            <div 
                className={`drawer-overlay ${mobile ? 'is-open' : ''}`} 
                onClick={() => setMobile(false)} 
                aria-hidden={!mobile}
            />
            <aside className={`mobile-drawer ${mobile ? 'is-open' : ''}`} aria-hidden={!mobile}>
                <div className="drawer-head">
                    <Link to="/" className="brand" onClick={() => setMobile(false)} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <img src="/vww/branding/Vijay Woollen Works Logo.png" alt="Vijay Woollen Work" style={{ height: '36px', width: 'auto' }} />
                        <span style={{ fontSize: '15px', fontWeight: '800', color: '#0f172a' }}>VIJAY WOOLLEN WORK</span>
                    </Link>
                    <button className="drawer-close" onClick={() => setMobile(false)} aria-label="Close menu">
                        <X size={22} />
                    </button>
                </div>

                {/* User quick profile header inside drawer */}
                <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    {user ? (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                <div style={{
                                    width: '38px',
                                    height: '38px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '16px',
                                    fontWeight: '800',
                                    flexShrink: 0
                                }}>
                                    {user.name ? user.name.trim().charAt(0).toUpperCase() : 'U'}
                                </div>
                                <div style={{ minWidth: 0, overflow: 'hidden' }}>
                                    <strong style={{ display: 'block', fontSize: '14px', color: '#0f172a', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.name}</strong>
                                    <small style={{ color: '#64748b', fontSize: '11px', display: 'block', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.orgName || user.email}</small>
                                </div>
                            </div>
                            <Link 
                                to="/account" 
                                onClick={() => setMobile(false)} 
                                style={{ fontSize: '11px', background: '#e0e7ff', color: '#1e3a8a', padding: '5px 12px', borderRadius: '20px', fontWeight: '700', flexShrink: 0 }}
                            >
                                Portal →
                            </Link>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <Link 
                                to="/login" 
                                onClick={() => setMobile(false)} 
                                style={{ flex: 1, textAlign: 'center', padding: '8px 12px', background: '#1e3a8a', color: '#ffffff', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}
                            >
                                Client Sign In
                            </Link>
                            <Link 
                                to="/register" 
                                onClick={() => setMobile(false)} 
                                style={{ flex: 1, textAlign: 'center', padding: '8px 12px', background: '#ffffff', border: '1px solid #cbd5e1', color: '#1e3a8a', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}
                            >
                                Register
                            </Link>
                        </div>
                    )}
                </div>

                <nav className="drawer-nav">
                    {links.map(({ to, label }) => (
                        <NavLink to={to} key={to} end={to === '/'} onClick={() => setMobile(false)}>
                            <span>{label}</span>
                            <ChevronRight size={16} style={{ color: '#94a3b8' }} />
                        </NavLink>
                    ))}
                    {user && (
                        <>
                            <div style={{ height: '1px', background: '#e2e8f0', margin: '8px 0' }} />
                            <NavLink to="/account" onClick={() => setMobile(false)}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                    <Building2 size={16} color="#1e3a8a" /> Institution Profile
                                </span>
                                <ChevronRight size={16} style={{ color: '#94a3b8' }} />
                            </NavLink>
                            <NavLink to="/account/orders" onClick={() => setMobile(false)}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                    <Package size={16} color="#1e3a8a" /> Wholesale Orders
                                </span>
                                <ChevronRight size={16} style={{ color: '#94a3b8' }} />
                            </NavLink>
                            <NavLink to="/account/sample-requests" onClick={() => setMobile(false)}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                    <FileText size={16} color="#1e3a8a" /> Sample Requests
                                </span>
                                <ChevronRight size={16} style={{ color: '#94a3b8' }} />
                            </NavLink>
                        </>
                    )}
                </nav>

                <div className="drawer-foot">
                    <Link to="/wholesale-quote" className="btn" style={{ width: '100%', background: '#1e3a8a', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', borderRadius: '8px', fontWeight: '700', fontSize: '14px', textDecoration: 'none' }} onClick={() => setMobile(false)}>
                        Request Bulk Quote <ArrowRight size={16} />
                    </Link>
                    <a href={`tel:${cleanPhone}`} className="drawer-phone" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#1e3a8a', fontWeight: '700', fontSize: '13px', padding: '6px 0' }}>
                        <Phone size={15} /> Call: {phoneNumber}
                    </a>
                </div>
            </aside>
        </>
    );
}

export function Footer() {
    const { settings } = useApp();
    const phoneNumber = settings.phone || '+91 84272 57106';
    const altPhone = '+91 98729 89024';

    return (
        <footer className="footer">
            <div className="container">
                <div className="footer-grid">
                    <div>
                        <Link to="/" className="footer-logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                            <img src="/vww/branding/Vijay Woollen Works Logo.png" alt="VWW" style={{ height: '38px', width: 'auto', background: '#ffffff', padding: '3px', borderRadius: '8px' }} />
                            <span>VIJAY WOOLLEN WORK</span>
                        </Link>
                        <p>
                            India's trusted manufacturer and wholesaler of School Uniforms, Winter Sweaters, College Hoodies, Corporate Uniforms, and Industrial Workwear. Direct factory dispatch from Ludhiana, Punjab.
                        </p>
                        <div style={{ marginTop: '12px', fontSize: '12px', color: '#fbbf24', fontWeight: '600' }}>
                            <strong>GSTIN:</strong> 03AWNPV3468J1ZX · <strong>MSME Udyam:</strong> Certified
                        </div>
                        <div className="footer-social" style={{ marginTop: '18px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            <a href={settings.youtube || 'https://www.youtube.com/@vijaywoollenwork'} target="_blank" rel="noreferrer" title="YouTube Channel" style={{ color: '#fca5a5', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Youtube size={16} /> YouTube
                            </a>
                            <a href={settings.instagram || 'https://www.instagram.com/vijaywoolenwork'} target="_blank" rel="noreferrer" title="Instagram" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Instagram size={16} /> Instagram
                            </a>
                            <a href={settings.facebook || 'https://www.facebook.com/vijaywoollenwork'} target="_blank" rel="noreferrer" title="Facebook" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Facebook size={16} /> Facebook
                            </a>
                            <a href="https://x.com/vijaywoollen" target="_blank" rel="noreferrer" title="X (Twitter)" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Twitter size={16} /> X
                            </a>
                            <a href="https://www.linkedin.com/company/vijay-woollen-work" target="_blank" rel="noreferrer" title="LinkedIn" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Linkedin size={16} /> LinkedIn
                            </a>
                            <a href="https://www.indiamart.com/vijay-woolen-work-ludhiana/" target="_blank" rel="noreferrer" title="IndiaMART Profile" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <Award size={16} /> IndiaMART
                            </a>
                        </div>
                    </div>

                    <div>
                        <h3>Product Catalog</h3>
                        <Link to="/category/school-uniforms">School Uniforms &amp; Sweaters</Link>
                        <Link to="/category/college-uniforms">College &amp; Varsity Hoodies</Link>
                        <Link to="/category/corporate-uniforms">Corporate Blazers &amp; Polos</Link>
                        <Link to="/category/industrial-uniforms">Industrial Workwear Jackets</Link>
                        <Link to="/category/hoodies-tracksuits">Athletic Tracksuits</Link>
                        <Link to="/category/uniform-accessories">Uniform Ties &amp; Caps</Link>
                    </div>

                    <div>
                        <h3>Wholesale &amp; Client</h3>
                        <Link to="/wholesale-quote">Request Bulk Quotation</Link>
                        <Link to="/vww/documents/vww_product list.pdf" target="_blank">Download Product List (PDF)</Link>
                        <Link to="/vww/documents/Udyam_Certificate_One_Page_Portrait_Final.pdf" target="_blank">Udyam MSME Certificate</Link>
                        <Link to="/showcase">Factory &amp; Manufacturing</Link>
                        <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
                    </div>

                    <div>
                        <h3>Factory &amp; Head Office</h3>
                        <p className="footer-contact">
                            <MapPin size={16} />
                            <span>B-V-1209, Purana Bazaar (Near Dal Bazar), Buhrampuri, Ludhiana - 141008, Punjab, India</span>
                        </p>
                        <p className="footer-contact">
                            <Phone size={16} />
                            <span>{phoneNumber} / {altPhone}</span>
                        </p>
                        <p className="footer-contact">
                            <Mail size={16} />
                            <span>vijaywoolenwork@gmail.com</span>
                        </p>
                        <div className="footer-hours">
                            <Clock size={14} /> Factory Hours: Mon - Sat: 9:00 AM – 8:00 PM
                        </div>
                    </div>
                </div>

                <div className="footer-bottom" style={{ borderTop: '1px solid #1e293b', paddingTop: '20px', marginTop: '30px', display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span>© {new Date().getFullYear()} Vijay Woollen Work (VWW). All rights reserved. GST: 03AWNPV3468J1ZX.</span>
                    <span>
                        Ludhiana, Punjab · Textile & Knitwear Manufacturing Capital
                    </span>
                </div>
            </div>
        </footer>
    );
}

export function PublicLayout() {
    return (
        <div className="site-wrapper">
            <a href="#main-content" className="skip-link">Skip to main content</a>
            <Header />
            <main id="main-content" tabIndex={-1} className="main-content">
                <Outlet />
            </main>
            <Footer />
            <SyncStatusPill />
        </div>
    );
}
