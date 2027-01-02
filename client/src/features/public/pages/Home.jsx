import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    ArrowRight, ArrowUpRight, Phone, MessageCircle, ShieldCheck, 
    Truck, Award, Sparkles, ChevronLeft, ChevronRight, CheckCircle2, 
    Download, Factory, Tag, Layers, Star, Maximize2, X, Search
} from 'lucide-react';
import { useFetch, Loading, ErrorState } from '../../../components/UI';
import { YouTubeSection } from '../../../components/YouTubeSection';
import { ProductCard } from '../../../components/ProductCard';
import { FloatingQuoteBar } from '../../../components/FloatingQuoteBar';
import { CategorySeoGuide } from '../../../components/CategorySeoGuide';
import { useApp } from '../../../context/AppContext';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { applyPageSeo } from '../../../utils/seo';
import { resolveCategoryImage } from '../../../utils/categoryImage';
import { trackEvent } from '../../../utils/tracker';

const DEFAULT_HOME_FAQS = [
    {
        _id: 'default-faq-1',
        question: 'What is the Minimum Order Quantity (MOQ) for school uniforms & sweaters?',
        answer: 'Our Ludhiana factory supports flexible wholesale MOQs of 30 to 50 assorted pieces per sweater, blazer, shirt, or tracksuit design across mixed sizes.'
    },
    {
        _id: 'default-faq-2',
        question: 'Which fabrics & yarns do you use in sweaters, hoodies, and tracksuits?',
        answer: 'We knit with 100% pure anti-pilling Cashmilon acrylic yarn, blended pure wool (7GG–12GG), cotton-rich 3-thread fleece (280–340 GSM), and breathable Superpoly fabric.'
    },
    {
        _id: 'default-faq-3',
        question: 'Do you provide custom school logo embroidery and GST billing?',
        answer: 'Yes. We offer computerized multi-head school crest embroidery, jacquard neck tipping, custom woven labels, and formal 5% GST HSN invoicing (GSTIN: 03AWNPV3468J1ZX).'
    }
];

const FAST_MEDIA_MAP = {
    '/vww/branding/Vijay Woollen Works Apparel Solutions.png': '/vww/branding/Vijay Woollen Works Apparel Solutions.jpg',
    '/vww/offers/Vijay Woollen Works Annual Bumper Offer (1).png': '/vww/offers/Vijay Woollen Works Annual Bumper Offer (1).jpg',
    '/vww/offers/Vijay Woollen Works Wholesale Offer.png': '/vww/offers/Vijay Woollen Works Wholesale Offer.jpg',
    '/vww/categories/Vijay Woollen Works Uniform Solutions.png': '/vww/branding/Vijay Woollen Works Uniform Solutions.jpg'
};
const fastMedia = (url) => FAST_MEDIA_MAP[url] || url;

// Default Hero Slider Data
const defaultHeroSlides = [
    {
        badge: 'GST: 03AWNPV3468J1ZX · MSME UDYAM CERTIFIED',
        title: 'School Uniforms & Sweaters in Ludhiana',
        subtitle: 'Vijay Woollen Work manufactures direct wholesale school uniforms, Cashmilon sweaters, blazers, and tracksuits in Ludhiana. Fast cargo dispatch across India.',
        ctaPrimary: { text: 'Explore Product Catalog', to: '/products' },
        ctaSecondary: { text: 'Request Bulk Quote', to: '/wholesale-quote' },
        image: '/vww/branding/Vijay Woollen Works Apparel Solutions.jpg',
        tagline: 'LUDHIANA KNITWEAR HUB · 100+ CLIENTS ACROSS INDIA'
    },
    {
        badge: 'SPECIAL SEASONAL DISCOUNTS AVAILABLE NOW',
        title: 'Annual Bumper Wholesale Offer on Winter Sweaters',
        subtitle: 'Special wholesale bulk pricing for school dealers, distributors, and academies. Sizes 20 to 36 ready for immediate production and dispatched securely by railway/road cargo.',
        ctaPrimary: { text: 'View Wholesale Offers', to: '#offers' },
        ctaSecondary: { text: 'WhatsApp Inquiry', href: 'https://wa.me/918427257106?text=Hi%20Vijay%20Woollen%20Work,%20I%20want%20to%20know%20about%20the%20Annual%20Bumper%20Wholesale%20Offer.' },
        image: '/vww/offers/Vijay Woollen Works Annual Bumper Offer (1).jpg',
        tagline: 'FACTORY DIRECT WHOLESALE · TRANSPARENT DISPATCH'
    },
    {
        badge: 'CORPORATE · INDUSTRIAL · SPORTSWEAR SOLUTIONS',
        title: 'Custom Uniforms, Computerized Embroidery & Private Label',
        subtitle: 'Tailored executive blazers, thermal industrial winter jackets, active sports tracksuits, and complete private label packaging with your brand woven neck labels.',
        ctaPrimary: { text: 'Custom Manufacturing', to: '/about' },
        ctaSecondary: { text: 'Call: +91 84272 57106', href: 'tel:+918427257106' },
        image: '/vww/branding/Vijay Woollen Works Uniform Solutions.jpg',
        tagline: 'PREMIUM QUALITY YARN · TESTED DURABILITY'
    }
];

const defaultOffersData = {
    enabled: true,
    tagline: 'Seasonal Wholesale Promotions',
    title: 'Daily Offers & Annual Bumper Deals',
    subtitle: 'Factory-direct discounts on bulk bookings for schools, institutions, and dealers across India.',
    card1: {
        badge: 'LIMITED TIME DEAL',
        title: 'Annual Bumper Wholesale Offer',
        subtitle: 'Special reduced rate contracts for complete school sets (Sweaters, Blazers, Ties, and Belts). Pre-book your season demand with 50% advance and guaranteed dispatch schedule.',
        moq: 'MOQ: 50+',
        image: '/vww/offers/Vijay Woollen Works Annual Bumper Offer (1).jpg',
        whatsappMsg: 'Hi Vijay Woollen Work, please share details for the Annual Bumper Offer.'
    },
    card2: {
        badge: 'PRE-WINTER DISCOUNT',
        title: 'Pre-Winter Bulk Booking Rate',
        subtitle: 'Lock in factory rates on V-neck school uniform pullovers and athletic tracksuits before peak season yarn price spikes. Free sample swatch dispatch for institutional committees.',
        moq: 'MOQ: 100+',
        image: '/vww/offers/Vijay Woollen Works Wholesale Offer.jpg',
        whatsappMsg: 'Hi Vijay Woollen Work, please share details for Pre-Winter Bulk Booking.'
    }
};

// Factory Highlights
const factoryHighlights = [
    {
        icon: Factory,
        title: 'Ludhiana Manufacturing Base',
        description: 'Direct factory dispatch from India’s knitwear capital, eliminating middlemen.'
    },
    {
        icon: ShieldCheck,
        title: 'GST & MSME Registered',
        description: 'GSTIN: 03AWNPV3468J1ZX with 100% compliant business and invoicing.'
    },
    {
        icon: Layers,
        title: 'Computerized Embroidery',
        description: 'High-precision school crest and company logo multi-head embroidery.'
    },
    {
        icon: Truck,
        title: 'Pan-India Cargo Dispatch',
        description: 'Fast, moisture-proof packed shipments via railway and express transport.'
    }
];

export function Home() {
    const navigate = useNavigate();
    const { settings } = useApp();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [catalogSearch, setCatalogSearch] = useState('');
    const [activeModalImage, setActiveModalImage] = useState(null);

    // Fetch products, categories, and custom page content
    const { data: pageData } = useFetch('/pages/home');
    const { data: products, loading: prodLoading, error: prodError, reload: reloadProducts } = useFetch('/products');
    const { data: categories } = useFetch('/categories');
    const { data: reviews } = useFetch('/testimonials');
    const { data: faqs } = useFetch('/faqs');
    const displayFaqs = Array.isArray(faqs) && faqs.length > 0 ? faqs : DEFAULT_HOME_FAQS;

    // Rank categories with recently added/updated items right at the top for SEO & visibility
    const rankedCategories = useMemo(() => {
        return (categories || [])
            .map(cat => {
                const catItems = (products || []).filter(p => String(p.category?._id || p.category) === String(cat._id));
                const latestTs = catItems.length > 0
                    ? Math.max(...catItems.map(p => new Date(p.updatedAt || p.createdAt || 0).getTime()))
                    : 0;
                const minPrice = catItems.length > 0
                    ? Math.min(...catItems.map(p => Number(p.price) || 0))
                    : 0;
                return {
                    ...cat,
                    count: catItems.length,
                    latestTs,
                    minPrice,
                    previewImage: resolveCategoryImage(cat, catItems[0]?.image)
                };
            })
            .sort((a, b) => b.latestTs - a.latestTs || (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    }, [categories, products]);

    useEffect(() => {
        applyPageSeo({
            title: 'School Uniforms & Sweaters Ludhiana | Vijay Woollen Work',
            description: 'Wholesale school uniform, cashmilon sweater & blazer manufacturer in Dal Bazar, Ludhiana. Bulk logo embroidery across India.',
            keywords: 'school uniform manufacturers in Ludhiana, cashmilon sweater manufacturer Dal Bazar Ludhiana, wholesale school blazers tracksuits hoodies India, Vijay Woollen Work',
            canonicalUrl: 'https://vijaywoollenwork.com/',
            jsonLd: {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@type': 'WebSite',
                        name: 'Vijay Woollen Work',
                        url: 'https://vijaywoollenwork.com/',
                        potentialAction: {
                            '@type': 'SearchAction',
                            target: 'https://vijaywoollenwork.com/category/{search_term_string}',
                            'query-input': 'required name=search_term_string'
                        }
                    },
                    ...(rankedCategories.length > 0 ? [{
                        '@type': 'ItemList',
                        name: 'Wholesale Uniform & Knitwear Categories in Ludhiana',
                        itemListElement: rankedCategories.filter(c => c.count > 0).map((cat, idx) => ({
                            '@type': 'ListItem',
                            position: idx + 1,
                            name: cat.name,
                            url: `https://vijaywoollenwork.com/category/${cat.slug || cat._id}`
                        }))
                    }] : [])
                ]
            }
        });
    }, [products.length, rankedCategories]);

    // Merge custom admin slides and offers if available
    let heroSlides = defaultHeroSlides;
    let offersData = defaultOffersData;
    if (pageData?.body) {
        try {
            const parsed = typeof pageData.body === 'string' ? JSON.parse(pageData.body) : pageData.body;
            if (parsed.slides && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
                heroSlides = parsed.slides.map((s, idx) => ({
                    badge: s.badge || defaultHeroSlides[idx]?.badge || '',
                    title: s.title || defaultHeroSlides[idx]?.title || '',
                    subtitle: s.subtitle || defaultHeroSlides[idx]?.subtitle || '',
                    tagline: s.tagline || defaultHeroSlides[idx]?.tagline || '',
                    image: fastMedia(s.image || defaultHeroSlides[idx]?.image || ''),
                    ctaPrimary: {
                        text: s.ctaPrimaryText || defaultHeroSlides[idx]?.ctaPrimary?.text || 'Explore Product Catalog',
                        to: s.ctaPrimaryLink || defaultHeroSlides[idx]?.ctaPrimary?.to || '/products'
                    },
                    ctaSecondary: {
                        text: s.ctaSecondaryText || defaultHeroSlides[idx]?.ctaSecondary?.text || 'Request Bulk Quote',
                        ...(s.ctaSecondaryLink?.startsWith('http') || s.ctaSecondaryLink?.startsWith('tel:')
                            ? { href: s.ctaSecondaryLink }
                            : { to: s.ctaSecondaryLink || '/wholesale-quote' })
                    }
                }));
            }
            if (parsed.offers) {
                offersData = {
                    enabled: parsed.offers.enabled !== false,
                    tagline: parsed.offers.tagline || defaultOffersData.tagline,
                    title: parsed.offers.title || defaultOffersData.title,
                    subtitle: parsed.offers.subtitle || defaultOffersData.subtitle,
                    card1: {
                        ...defaultOffersData.card1,
                        ...(parsed.offers.card1 || {})
                    },
                    card2: {
                        ...defaultOffersData.card2,
                        ...(parsed.offers.card2 || {})
                    }
                };
            }
        } catch {
            // keep defaults
        }
    }

    // Quick Quote Form State
    const [quoteForm, setQuoteForm] = useState({
        name: '',
        orgName: '',
        phone: '',
        category: 'School Uniforms & Sweaters',
        quantity: '100 - 250 pcs',
        message: ''
    });
    const [submittingQuote, setSubmittingQuote] = useState(false);

    // Auto-advance slider every 6 seconds
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide(prev => (prev + 1) % heroSlides.length);
        }, 6000);
        return () => clearInterval(timer);
    }, [heroSlides.length]);

    const nextSlide = () => setCurrentSlide(prev => (prev + 1) % heroSlides.length);
    const prevSlide = () => setCurrentSlide(prev => (prev - 1 + heroSlides.length) % heroSlides.length);

    // Curated cross-category front-facing bestsellers for homepage e-commerce showcase
    const featuredProducts = useMemo(() => {
        const list = Array.isArray(products) ? [...products] : [];
        const score = (p) => {
            const name = String(p.name || '');
            let s = p.featured ? 100 : 0;
            if (/back view/i.test(name)) s -= 150;
            if (/style #01/i.test(name)) s += 20;
            if (p.image && !/rate|infographic/i.test(p.image)) s += 10;
            return s;
        };
        const sorted = list.sort((a, b) => score(b) - score(a));
        const picked = [];
        const seenCats = new Set();
        for (const item of sorted) {
            const catId = String(item.category?._id || item.category || '');
            if (!seenCats.has(catId)) {
                picked.push(item);
                seenCats.add(catId);
            }
            if (picked.length >= 8) break;
        }
        if (picked.length < 8) {
            for (const item of sorted) {
                if (!picked.some(x => x._id === item._id)) {
                    picked.push(item);
                }
                if (picked.length >= 8) break;
            }
        }
        return picked;
    }, [products]);

    const handleCatalogSearch = (e) => {
        e.preventDefault();
        const q = catalogSearch.trim();
        trackEvent('search_catalog', { label: q || 'all' });
        navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
    };

    const handleQuoteSubmit = async (e) => {
        e.preventDefault();
        setSubmittingQuote(true);
        try {
            await api.post('/inquiries', {
                name: quoteForm.name,
                email: 'inquiry@vwwclient.com',
                phone: quoteForm.phone,
                subject: `Bulk Quote: ${quoteForm.category} (${quoteForm.quantity}) for ${quoteForm.orgName}`,
                message: `Organization: ${quoteForm.orgName}\nCategory: ${quoteForm.category}\nEstimated Quantity: ${quoteForm.quantity}\nRequirements: ${quoteForm.message}`
            });
            trackEvent('submit_inquiry', { label: `Home Quote: ${quoteForm.category}` });
            toast.success('Your quotation request has been sent! Our team will contact you shortly.');
            setQuoteForm({
                name: '',
                orgName: '',
                phone: '',
                category: 'School Uniforms & Sweaters',
                quantity: '100 - 250 pcs',
                message: ''
            });
        } catch (err) {
            toast.error(err.message || 'Failed to submit inquiry. Please call us directly.');
        } finally {
            setSubmittingQuote(false);
        }
    };

    const activeSlide = heroSlides[currentSlide];

    return (
        <div className="vww-home-container">
            {/* EXECUTIVE CORPORATE HERO SLIDER */}
            <section className="vww-hero-section">
                <div className="vww-hero-grid-pattern" />
                <div
                    className="vww-slide-backdrop"
                    style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundImage: `radial-gradient(circle at 78% 45%, rgba(37,99,235,0.28) 0%, rgba(7,16,36,0.96) 68%), url('${activeSlide.image}')`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        filter: 'blur(34px) opacity(0.28)',
                        transform: 'scale(1.08)',
                        transition: 'all 0.7s ease-in-out'
                    }}
                />

                <div className="container vww-hero-inner">
                    {/* Left Column */}
                    <div>
                        <div className="vww-hero-badge">
                            <Sparkles size={13} />
                            {activeSlide.badge}
                        </div>

                        <h1 className="vww-hero-title">
                            {activeSlide.title}
                        </h1>

                        <p className="vww-hero-subtitle">
                            {activeSlide.subtitle}
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
                            {activeSlide.ctaPrimary.to ? (
                                activeSlide.ctaPrimary.to.startsWith('#') ? (
                                    <a href={activeSlide.ctaPrimary.to} className="vww-btn-primary">
                                        {activeSlide.ctaPrimary.text} <ArrowRight size={17} />
                                    </a>
                                ) : (
                                    <Link to={activeSlide.ctaPrimary.to} className="vww-btn-primary">
                                        {activeSlide.ctaPrimary.text} <ArrowRight size={17} />
                                    </Link>
                                )
                            ) : null}

                            {activeSlide.ctaSecondary.href ? (
                                <a href={activeSlide.ctaSecondary.href} target="_blank" rel="noreferrer" className="vww-btn-glass">
                                    {activeSlide.ctaSecondary.text}
                                </a>
                            ) : activeSlide.ctaSecondary.to ? (
                                <Link to={activeSlide.ctaSecondary.to} className="vww-btn-glass">
                                    {activeSlide.ctaSecondary.text}
                                </Link>
                            ) : null}
                        </div>

                        {/* Enterprise Scale Metrics Bar */}
                        <div className="vww-hero-metrics">
                            <div className="vww-metric-item">
                                <strong>{products.length || 324}+</strong>
                                <span>Uniform & Knitwear SKUs</span>
                            </div>
                            <div className="vww-metric-item">
                                <strong>{categories.length || 11}</strong>
                                <span>Product Lines</span>
                            </div>
                            <div className="vww-metric-item">
                                <strong>30–50 pcs</strong>
                                <span>Direct Mill MOQ</span>
                            </div>
                            <div className="vww-metric-item">
                                <strong>Pan-India</strong>
                                <span>Railway & Road Cargo</span>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Showcase Card */}
                    <div className="vww-hero-media-col">
                        <div
                            className="vww-hero-frame"
                            onClick={() => setActiveModalImage({ url: activeSlide.image, title: activeSlide.title })}
                            title="Click to view full screen"
                        >
                            <img
                                src={activeSlide.image}
                                alt={`${activeSlide.title} - Vijay Woollen Work Ludhiana`}
                                width="1100"
                                height="480"
                                fetchPriority="high"
                                decoding="async"
                            />
                            <div style={{ position: 'absolute', bottom: '12px', right: '12px', background: 'rgba(15,23,42,0.85)', color: '#ffffff', padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px', backdropFilter: 'blur(4px)' }}>
                                <Maximize2 size={12} /> Full View
                            </div>
                        </div>

                        {/* Clean Bottom Controls for Slider */}
                        <div className="vww-hero-slider-controls">
                            <span style={{ fontSize: '11.5px', color: '#94a3b8', fontWeight: '600', letterSpacing: '0.04em' }}>
                                {activeSlide.tagline}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                    onClick={prevSlide}
                                    aria-label="Previous Slide"
                                    style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                    {heroSlides.map((_, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setCurrentSlide(idx)}
                                            aria-label={`Go to slide ${idx + 1}`}
                                            style={{
                                                width: idx === currentSlide ? '24px' : '8px',
                                                height: '8px',
                                                borderRadius: '4px',
                                                background: idx === currentSlide ? '#fbbf24' : 'rgba(255,255,255,0.3)',
                                                border: 'none',
                                                transition: 'all 0.3s ease'
                                            }}
                                        />
                                    ))}
                                </div>
                                <button
                                    onClick={nextSlide}
                                    aria-label="Next Slide"
                                    style={{ width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* FACTORY TRUST HIGHLIGHTS */}
            <div className="vww-trust-strip">
                <div className="container vww-trust-grid">
                    {factoryHighlights.map((feat, i) => (
                        <div key={i} className="vww-trust-card">
                            <div className="vww-trust-icon">
                                <feat.icon size={21} />
                            </div>
                            <div>
                                <strong style={{ display: 'block', fontSize: '15px', color: '#0f172a', fontWeight: '700' }}>
                                    {feat.title}
                                </strong>
                                <small style={{ color: '#64748b', fontSize: '12.5px', lineHeight: '1.5', display: 'block', marginTop: '3px' }}>
                                    {feat.description}
                                </small>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* INSTITUTIONAL CONTRACTS & SEASONAL OFFERS */}
            {offersData.enabled !== false && (
            <section id="offers" className="vww-offers-section">
                <div className="container">
                    <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 42px' }}>
                        <span className="vww-section-kicker">
                            <Tag size={14} /> {offersData.tagline || 'Seasonal Wholesale Promotions'}
                        </span>
                        <h2 className="vww-section-title">
                            {offersData.title || 'Daily Offers & Annual Bumper Deals'}
                        </h2>
                        <p style={{ color: '#475569', fontSize: '15px', margin: 0 }}>
                            {offersData.subtitle || 'Factory-direct discounts on bulk bookings for schools, institutions, and dealers across India.'}
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(clamp(290px, 42vw, 540px), 1fr))', gap: '28px' }}>
                        {/* Offer Card 1 */}
                        <div className="vww-offer-card">
                            <div
                                onClick={() => setActiveModalImage({ url: offersData.card1?.image || '/vww/offers/Vijay Woollen Works Annual Bumper Offer (1).png', title: offersData.card1?.title || 'Annual Bumper Wholesale Offer' })}
                                title="Click to view full screen"
                                style={{ position: 'relative', width: '100%', height: 'clamp(260px, 28vw, 390px)', background: '#0b1630', cursor: 'pointer', overflow: 'hidden' }}
                            >
                                <img
                                    src={fastMedia(offersData.card1?.image || '/vww/offers/Vijay Woollen Works Annual Bumper Offer (1).jpg')}
                                    alt={offersData.card1?.title || 'Annual Bumper Offer'}
                                    width="600"
                                    height="390"
                                    loading="lazy"
                                    decoding="async"
                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                />
                                <span style={{ position: 'absolute', top: '14px', right: '14px', background: '#dc2626', color: '#ffffff', padding: '5px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '800', letterSpacing: '0.04em' }}>
                                    {offersData.card1?.badge || 'LIMITED TIME DEAL'}
                                </span>
                                <div style={{ position: 'absolute', bottom: '12px', right: '12px', background: 'rgba(15,23,42,0.85)', color: '#ffffff', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Maximize2 size={12} /> Enlarge Poster
                                </div>
                            </div>
                            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                                    <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                                        {offersData.card1?.title || 'Annual Bumper Wholesale Offer'}
                                    </h3>
                                    <span style={{ fontSize: '11px', background: '#fef3c7', color: '#92400e', fontWeight: '700', padding: '4px 10px', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                                        {offersData.card1?.moq || 'MOQ: 50+'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '14px', color: '#475569', lineHeight: '1.65', marginBottom: '18px', flex: 1 }}>
                                    {offersData.card1?.subtitle || 'Special reduced rate contracts for complete school sets (Sweaters, Blazers, Ties, and Belts). Pre-book your season demand with 50% advance and guaranteed dispatch schedule.'}
                                </p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <a
                                            href={`https://wa.me/918427257106?text=${encodeURIComponent(offersData.card1?.whatsappMsg || 'Hi Vijay Woollen Work, please share details for the Annual Bumper Offer.')}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{ flex: 1, textAlign: 'center', background: '#16a34a', color: '#ffffff', padding: '11px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '13.5px', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                        >
                                            <MessageCircle size={15} /> Claim on WhatsApp
                                        </a>
                                        <Link
                                            to="/wholesale-quote"
                                            style={{ textAlign: 'center', background: '#0f172a', color: '#ffffff', padding: '11px 18px', borderRadius: '8px', fontWeight: '700', fontSize: '13.5px', textDecoration: 'none' }}
                                        >
                                            Get Quote
                                        </Link>
                                    </div>
                                    <Link
                                        to="/products?category=school-uniforms"
                                        style={{ textAlign: 'center', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '10px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                    >
                                        Explore School Uniform Sweaters Range <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Offer Card 2 */}
                        <div className="vww-offer-card">
                            <div
                                onClick={() => setActiveModalImage({ url: offersData.card2?.image || '/vww/offers/Vijay Woollen Works Wholesale Offer.png', title: offersData.card2?.title || 'Pre-Winter Bulk Booking Rate' })}
                                title="Click to view full screen"
                                style={{ position: 'relative', width: '100%', height: 'clamp(260px, 28vw, 390px)', background: '#0b1630', cursor: 'pointer', overflow: 'hidden' }}
                            >
                                <img
                                    src={fastMedia(offersData.card2?.image || '/vww/offers/Vijay Woollen Works Wholesale Offer.jpg')}
                                    alt={offersData.card2?.title || 'Wholesale Offer'}
                                    width="600"
                                    height="390"
                                    loading="lazy"
                                    decoding="async"
                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                />
                                <span style={{ position: 'absolute', top: '14px', right: '14px', background: '#1d4ed8', color: '#ffffff', padding: '5px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: '800', letterSpacing: '0.04em' }}>
                                    {offersData.card2?.badge || 'PRE-WINTER DISCOUNT'}
                                </span>
                                <div style={{ position: 'absolute', bottom: '12px', right: '12px', background: 'rgba(15,23,42,0.85)', color: '#ffffff', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <Maximize2 size={12} /> Enlarge Poster
                                </div>
                            </div>
                            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                                    <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                                        {offersData.card2?.title || 'Pre-Winter Bulk Booking Rate'}
                                    </h3>
                                    <span style={{ fontSize: '11px', background: '#dbeafe', color: '#1e40af', fontWeight: '700', padding: '4px 10px', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                                        {offersData.card2?.moq || 'Direct Dispatch'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '14px', color: '#475569', lineHeight: '1.65', marginBottom: '18px', flex: 1 }}>
                                    {offersData.card2?.subtitle || 'Lock in factory rates on V-neck school uniform pullovers and athletic tracksuits before peak season yarn price spikes. Free sample swatch dispatch for institutional committees.'}
                                </p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <a
                                        href={`https://wa.me/918427257106?text=${encodeURIComponent(offersData.card2?.whatsappMsg || 'Hi Vijay Woollen Work, please share details for Pre-Winter Bulk Booking.')}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{ textAlign: 'center', background: '#16a34a', color: '#ffffff', padding: '11px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '13.5px', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                    >
                                        <MessageCircle size={15} /> Claim on WhatsApp
                                    </a>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <a
                                            href="tel:+918427257106"
                                            style={{ flex: 1, textAlign: 'center', background: '#0f172a', color: '#ffffff', padding: '11px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                        >
                                            <Phone size={14} /> Call Factory
                                        </a>
                                        <Link
                                            to="/vww/documents/vww_product list.pdf"
                                            target="_blank"
                                            style={{ textAlign: 'center', background: '#f1f5f9', color: '#1e293b', border: '1px solid #cbd5e1', padding: '11px 16px', borderRadius: '8px', fontWeight: '600', fontSize: '13px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}
                                        >
                                            <Download size={14} /> Catalog PDF
                                        </Link>
                                    </div>
                                    <Link
                                        to="/products?category=college-uniforms"
                                        style={{ textAlign: 'center', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '10px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                    >
                                        Explore Hoodies & Academy Wear Range <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            )}

            {/* CATEGORY-WISE PRODUCT SHOWCASE */}
            <section id="products" className="section" style={{ padding: '70px 0', background: '#ffffff' }}>
                <div className="container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
                        <div>
                            <span className="vww-section-kicker">
                                Complete Product Range
                            </span>
                            <h2 className="vww-section-title">
                                Explore Products by Category
                            </h2>
                            <p style={{ color: '#64748b', fontSize: '15px', margin: 0 }}>
                                High-durability winter wear, school uniforms, and corporate workwear manufactured to exact specifications.
                            </p>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', flex: '1 1 320px', justifyContent: 'flex-end' }}>
                            <form onSubmit={handleCatalogSearch} className="vww-ecom-search" role="search">
                                <Search size={17} color="#64748b" />
                                <input
                                    type="search"
                                    value={catalogSearch}
                                    onChange={(e) => setCatalogSearch(e.target.value)}
                                    placeholder="Search sweaters, blazers, tracksuits, skirts..."
                                    aria-label="Search wholesale catalog"
                                />
                                <button
                                    type="submit"
                                    style={{ background: '#1e3a8a', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap' }}
                                >
                                    Search
                                </button>
                            </form>
                            <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '10px 16px', borderRadius: '10px', fontWeight: '700', fontSize: '13.5px', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                                View Full Catalog {products.length > 0 ? `(${products.length} Products)` : ''} <ArrowUpRight size={16} />
                            </Link>
                        </div>
                    </div>

                    {/* Visual Category Cards Grid */}
                    {(rankedCategories.length > 0 ? rankedCategories : categories).length > 0 && (
                        <div className="vww-home-cat-grid" style={{ marginBottom: '42px' }}>
                            {(rankedCategories.length > 0 ? rankedCategories.filter(c => c.count > 0 || rankedCategories.every(x => x.count === 0)) : categories).map(cat => (
                                <Link
                                    key={cat._id}
                                    to={`/category/${cat.slug || cat._id}`}
                                    className="vww-home-cat-card"
                                >
                                    <div className="vww-home-cat-media">
                                        <img
                                            src={cat.previewImage || resolveCategoryImage(cat)}
                                            alt={`${cat.name} Wholesale Manufacturer in Ludhiana - Vijay Woollen Work`}
                                            width="480"
                                            height="360"
                                            loading="lazy"
                                            decoding="async"
                                            onError={(e) => { e.target.src = '/vww/categories-clean/school-sweaters.jpg'; }}
                                        />
                                        {cat.count > 0 && (
                                            <span className="vww-home-cat-count">
                                                {cat.count} Styles
                                            </span>
                                        )}
                                    </div>
                                    <div className="vww-home-cat-body">
                                        <h3 className="vww-home-cat-title">
                                            {cat.name}
                                        </h3>
                                        <div className="vww-home-cat-meta">
                                            <span>{cat.minPrice > 0 ? `From ₹${cat.minPrice}/pc` : 'Direct Factory Rate'}</span>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                Explore <ArrowRight size={14} />
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                            Featured Wholesale Products
                        </h3>
                        <Link to="/products" style={{ fontSize: '13.5px', fontWeight: '700', color: '#1e3a8a', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            Filter by Category on Catalog <ArrowRight size={14} />
                        </Link>
                    </div>

                    {/* Enterprise Product Grid */}
                    {prodLoading ? (
                        <Loading label="Loading factory catalog..." />
                    ) : prodError ? (
                        <ErrorState message={prodError} onRetry={reloadProducts} />
                    ) : featuredProducts.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                            No items found in catalog.
                        </div>
                    ) : (
                        <div className="vww-product-grid vww-product-grid--compact">
                            {featuredProducts.slice(0, 8).map(item => (
                                <ProductCard key={item._id} item={item} compact />
                            ))}
                        </div>
                    )}

                    <div style={{ textAlign: 'center', marginTop: '40px' }}>
                        <Link
                            to="/products"
                            className="vww-btn-primary"
                            style={{ padding: '13px 28px' }}
                        >
                            Browse All {products.length > 0 ? `${products.length} ` : ''}Products & Size Charts <ArrowRight size={17} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* HOW BULK PROCUREMENT WORKS — 4-STEP ENTERPRISE PROCESS */}
            <section style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', padding: '64px 0' }}>
                <div className="container">
                    <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 38px' }}>
                        <span className="vww-section-kicker">Streamlined Factory Workflow</span>
                        <h2 className="vww-section-title">How Institutional Bulk Ordering Works</h2>
                        <p style={{ color: '#64748b', fontSize: '15px', margin: 0 }}>
                            Simple, transparent direct-from-Ludhiana mill process built for schools, academies, and wholesale distributors.
                        </p>
                    </div>

                    <div className="vww-process-grid">
                        <div className="vww-process-step">
                            <span className="vww-step-num">01</span>
                            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px' }}>Select Products & Sizes</h3>
                            <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0, lineHeight: '1.6' }}>
                                Browse 324+ uniform SKUs and pick size-wise quantities (20 to 44 or S to XXL) directly in the quote builder.
                            </p>
                        </div>
                        <div className="vww-process-step">
                            <span className="vww-step-num">02</span>
                            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px' }}>Custom Crest & Swatches</h3>
                            <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0, lineHeight: '1.6' }}>
                                Request physical fabric swatches, color matching, and computerized school crest embroidery approval.
                            </p>
                        </div>
                        <div className="vww-process-step">
                            <span className="vww-step-num">03</span>
                            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px' }}>Ludhiana Mill Production</h3>
                            <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0, lineHeight: '1.6' }}>
                                Batch knitting, tailoring, and strict quality inspection under GST & Udyam MSME registered standards.
                            </p>
                        </div>
                        <div className="vww-process-step">
                            <span className="vww-step-num">04</span>
                            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a', margin: '0 0 8px' }}>Pan-India Cargo Dispatch</h3>
                            <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0, lineHeight: '1.6' }}>
                                Moisture-proof packed bales dispatched with GST invoice and LR tracking via railway or road transport.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* QUICK BULK QUOTATION & CONTACT SECTION */}
            <section className="section" style={{ background: '#0f172a', color: '#ffffff', padding: 'clamp(40px, 6vw, 60px) 0' }}>
                <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '32px', alignItems: 'center' }}>
                    <div>
                        <div style={{ color: '#fbbf24', fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                            Direct Factory Procurement
                        </div>
                        <h2 style={{ fontSize: 'clamp(24px, 4.5vw, 36px)', fontWeight: '800', lineHeight: '1.2', color: '#ffffff', marginBottom: '18px' }}>
                            Need Custom Uniforms or Bulk Winter Knitwear?
                        </h2>
                        <p style={{ color: '#94a3b8', fontSize: '15px', lineHeight: '1.7', marginBottom: '24px' }}>
                            Whether you need school pullovers with customized crest embroidery, corporate jackets for staff, or sports tracksuits, our Ludhiana manufacturing unit delivers certified quality at direct factory prices.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '30px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#cbd5e1', fontSize: '14px' }}>
                                <CheckCircle2 size={18} style={{ color: '#22c55e', flexShrink: 0 }} />
                                <span>Minimum Order Quantity (MOQ) starting from just 30 - 50 pcs</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#cbd5e1', fontSize: '14px' }}>
                                <CheckCircle2 size={18} style={{ color: '#22c55e', flexShrink: 0 }} />
                                <span>Multi-head computerized embroidery for school crests and corporate logos</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#cbd5e1', fontSize: '14px' }}>
                                <CheckCircle2 size={18} style={{ color: '#22c55e', flexShrink: 0 }} />
                                <span>Moisture-proof parcel packing and transparent railway / road dispatch</span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                            <a 
                                href="tel:+918427257106"
                                style={{ background: '#2563eb', color: '#ffffff', padding: '12px 22px', borderRadius: '6px', fontWeight: '700', fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}
                            >
                                <Phone size={16} /> Call Vijay Pratap: +91 84272 57106
                            </a>
                            <a 
                                href="/vww/documents/vww_product list.pdf" 
                                target="_blank"
                                style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', padding: '12px 20px', borderRadius: '6px', fontWeight: '600', fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}
                            >
                                <Download size={16} /> Download Product List (PDF)
                            </a>
                        </div>
                    </div>

                    {/* Quotation Request Form */}
                    <div style={{ background: '#ffffff', color: '#0f172a', padding: 'clamp(18px, 4vw, 32px)', borderRadius: '12px', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
                        <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '6px', color: '#0f172a' }}>
                            Request Factory Quotation
                        </h3>
                        <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
                            Fill out the details below. Our factory representative will contact you with a customized quotation and dispatch timeline.
                        </p>

                        <form onSubmit={handleQuoteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                                        Contact Person *
                                    </label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={quoteForm.name}
                                        onChange={e => setQuoteForm({ ...quoteForm, name: e.target.value })}
                                        placeholder="Your Name"
                                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                                        School / Org Name *
                                    </label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={quoteForm.orgName}
                                        onChange={e => setQuoteForm({ ...quoteForm, orgName: e.target.value })}
                                        placeholder="e.g. Model Public School"
                                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                                        Phone / WhatsApp *
                                    </label>
                                    <input 
                                        type="tel" 
                                        required 
                                        value={quoteForm.phone}
                                        onChange={e => setQuoteForm({ ...quoteForm, phone: e.target.value })}
                                        placeholder="+91 98765 43210"
                                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                                        Quantity Estimate
                                    </label>
                                    <select 
                                        value={quoteForm.quantity}
                                        onChange={e => setQuoteForm({ ...quoteForm, quantity: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#ffffff' }}
                                    >
                                        <option>30 - 50 pcs (Sample Order)</option>
                                        <option>50 - 150 pcs</option>
                                        <option>150 - 500 pcs</option>
                                        <option>500 - 1000 pcs</option>
                                        <option>1000+ pcs (Wholesale)</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                                    Product Category
                                </label>
                                <select 
                                    value={quoteForm.category}
                                    onChange={e => setQuoteForm({ ...quoteForm, category: e.target.value })}
                                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#ffffff' }}
                                >
                                    <option>School Uniforms & Sweaters</option>
                                    <option>College & Academy Wear (Hoodies / Tracksuits)</option>
                                    <option>Corporate Blazers & Uniforms</option>
                                    <option>Industrial Workwear & Jackets</option>
                                    <option>Uniform Accessories (Ties / Caps / Socks)</option>
                                    <option>Private Label Apparel Manufacturing</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                                    Specific Sizes or Requirements
                                </label>
                                <textarea 
                                    rows={3} 
                                    value={quoteForm.message}
                                    onChange={e => setQuoteForm({ ...quoteForm, message: e.target.value })}
                                    placeholder="Enter sizes (e.g. 24, 26, 28), colors, logo embroidery needs, etc."
                                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', resize: 'vertical' }}
                                />
                            </div>

                            <button 
                                type="submit" 
                                disabled={submittingQuote}
                                style={{ background: '#1e3a8a', color: '#ffffff', padding: '12px', borderRadius: '6px', fontWeight: '700', fontSize: '15px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '6px' }}
                            >
                                {submittingQuote ? 'Submitting...' : 'Submit Quotation Request'} <ArrowRight size={17} />
                            </button>
                        </form>
                    </div>
                </div>
            </section>

            {/* YOUTUBE FACTORY & PRODUCT VIDEO SHOWCASE */}
            <YouTubeSection homePageData={pageData} />

            {/* 350+ WORD LUDHIANA WHOLESALE MANUFACTURING SEO GUIDE */}
            <div className="container" style={{ marginBottom: '48px' }}>
                <CategorySeoGuide itemCount={products.length} />
            </div>

            {/* VERIFIED CLIENT TESTIMONIALS */}
            {reviews.length > 0 && (
                <section className="section" style={{ background: '#f8fafc', padding: '60px 0' }}>
                    <div className="container">
                        <div style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 40px' }}>
                            <span style={{ color: '#1e3a8a', fontWeight: '700', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                Verified Buyer Experiences
                            </span>
                            <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0f172a', marginTop: '4px' }}>
                                Trusted by Institutions Across India
                            </h2>
                            <p style={{ color: '#64748b', fontSize: '15px' }}>
                                Hear from institutional buyers, sports academies, and uniform dealers who procure directly from our Ludhiana manufacturing unit.
                            </p>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '20px' }}>
                            {reviews.map(rev => (
                                <div 
                                    key={rev._id}
                                    style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column' }}
                                >
                                    <div style={{ display: 'flex', gap: '3px', color: '#d97706', marginBottom: '14px' }}>
                                        {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                                            <Star key={i} size={16} fill="currentColor" />
                                        ))}
                                    </div>
                                    <p style={{ fontSize: '14px', lineHeight: '1.65', color: '#334155', fontStyle: 'italic', marginBottom: '20px', flex: 1 }}>
                                        “{rev.comment || rev.quote}”
                                    </p>
                                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#eff6ff', color: '#1e3a8a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '15px' }}>
                                            {rev.name?.charAt(0)}
                                        </div>
                                        <div>
                                            <strong style={{ display: 'block', fontSize: '14px', color: '#0f172a' }}>{rev.name}</strong>
                                            <small style={{ color: '#64748b', fontSize: '12px' }}>{rev.role || 'Verified Wholesale Buyer'}</small>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* FREQUENTLY ASKED QUESTIONS */}
            {displayFaqs.length > 0 && (
                <section className="section" style={{ padding: '60px 0', background: '#ffffff' }}>
                    <div className="container" style={{ maxWidth: '850px' }}>
                        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
                            <span style={{ color: '#1e3a8a', fontWeight: '700', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                Everything You Need to Know
                            </span>
                            <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0f172a', marginTop: '4px' }}>
                                Frequently Asked Questions
                            </h2>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {displayFaqs.map(faq => (
                                <details 
                                    key={faq._id}
                                    style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px 20px', background: '#f8fafc', cursor: 'pointer' }}
                                >
                                    <summary style={{ fontWeight: '700', color: '#0f172a', fontSize: '15px' }}>
                                        {faq.question}
                                    </summary>
                                    <p style={{ marginTop: '12px', fontSize: '14px', color: '#475569', lineHeight: '1.6' }}>
                                        {faq.answer}
                                    </p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* FULL-SCREEN ZOOM LIGHTBOX MODAL (Largest view according to screen size) */}
            {activeModalImage && (
                <div 
                    onClick={() => setActiveModalImage(null)} 
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
                >
                    <button 
                        onClick={() => setActiveModalImage(null)} 
                        aria-label="Close"
                        style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.15)', border: 'none', color: '#ffffff', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    >
                        <X size={26} />
                    </button>
                    <div style={{ maxWidth: '92vw', maxHeight: '86vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <img 
                            src={activeModalImage.url} 
                            alt={activeModalImage.title}
                            style={{ maxWidth: '92vw', maxHeight: '84vh', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 20px 50px rgba(0,0,0,0.8)' }}
                        />
                    </div>
                    {activeModalImage.title && (
                        <p style={{ color: '#ffffff', marginTop: '14px', fontSize: '16px', fontWeight: '700', textAlign: 'center' }}>
                            {activeModalImage.title}
                        </p>
                    )}
                </div>
            )}
            <FloatingQuoteBar />
        </div>
    );
}
