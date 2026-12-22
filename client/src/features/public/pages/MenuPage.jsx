import { useMemo, useState, useEffect } from 'react';
import { Search, X, Download, MessageCircle, Phone, ArrowRight, ShieldCheck, Tag, Maximize2 } from 'lucide-react';
import { useFetch, PageHero, Loading, ErrorState, Empty } from '../../../components/UI';
import { useApp } from '../../../context/AppContext';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

export function MenuPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { settings, addCart, cart } = useApp();
    const { data: items, loading, error } = useFetch('/products');
    const { data: categories } = useFetch('/categories');
    const [category, setCategory] = useState(() => searchParams.get('category') || 'all');
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('featured');
    const [activeModalImage, setActiveModalImage] = useState(null);

    useEffect(() => {
        const qCat = searchParams.get('category');
        if (qCat) {
            setCategory(qCat);
        }
    }, [searchParams]);

    const categoryCounts = useMemo(() => {
        const map = new Map();
        for (const x of items) {
            const cid = x.category?._id || x.category;
            if (cid) map.set(String(cid), (map.get(String(cid)) || 0) + 1);
        }
        return map;
    }, [items]);

    const filtered = useMemo(() => {
        const list = items.filter(x => {
            const matchesCat = category === 'all' || x.category?._id === category || x.category?.slug === category;
            const q = search.trim().toLowerCase();
            const matchesSearch = !q ||
                x.name.toLowerCase().includes(q) ||
                (x.description && x.description.toLowerCase().includes(q)) ||
                (x.category?.name && x.category.name.toLowerCase().includes(q));
            return matchesCat && matchesSearch;
        });

        if (sortBy === 'price_asc') return [...list].sort((a, b) => Number(a.price) - Number(b.price));
        if (sortBy === 'price_desc') return [...list].sort((a, b) => Number(b.price) - Number(a.price));
        if (sortBy === 'name_asc') return [...list].sort((a, b) => String(a.name).localeCompare(String(b.name)));
        return list;
    }, [items, category, search, sortBy]);

    return (
        <>
            <PageHero
                eyebrow="FACTORY DIRECT WHOLESALE CATALOG"
                title="Uniforms & Winter Knitwear Range"
                description="Specialized School Uniforms, Sweaters, Hoodies, Corporate Blazers, and Industrial Safety Wear manufactured in Ludhiana."
                image="/vww/branding/Vijay Woollen Works Apparel Solutions.png"
            />

            <section className="section" style={{ background: '#f8fafc', padding: '44px 0 80px' }}>
                <div className="container">
                    {/* Header Row */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
                        <div>
                            <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                                Browse Catalog ({filtered.length} {filtered.length === 1 ? 'Item' : 'Items'})
                            </h2>
                            <small style={{ color: '#64748b', fontSize: '13.5px', display: 'block', marginTop: '4px' }}>
                                Direct Ludhiana mill rates · GST: 03AWNPV3468J1ZX · Minimum Order Quantities (MOQ) apply
                            </small>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <a
                                href="/vww/documents/vww_product list.pdf"
                                target="_blank"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#0f172a', color: '#ffffff', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', textDecoration: 'none' }}
                            >
                                <Download size={15} /> Download PDF Rate List
                            </a>
                            <Link
                                to="/wholesale-quote"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '10px 16px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', textDecoration: 'none' }}
                            >
                                Custom Bulk Quote <ArrowRight size={14} />
                            </Link>
                        </div>
                    </div>

                    {/* Unified Enterprise Filter Toolbar */}
                    <div className="vww-catalog-toolbar">
                        <div className="vww-catalog-controls">
                            {/* Search input */}
                            <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '460px' }}>
                                <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
                                <input
                                    placeholder="Search sweaters, blazers, tracksuits, ties, NCC..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    style={{ width: '100%', padding: '11px 38px 11px 42px', border: '1px solid #cbd5e1', borderRadius: '10px', fontSize: '14px', background: '#f8fafc', color: '#0f172a' }}
                                />
                                {search && (
                                    <button
                                        onClick={() => setSearch('')}
                                        type="button"
                                        aria-label="Clear search"
                                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
                                    >
                                        <X size={15} />
                                    </button>
                                )}
                            </div>

                            {/* Sort + Clear */}
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                                    Sort by:
                                    <select
                                        value={sortBy}
                                        onChange={e => setSortBy(e.target.value)}
                                        style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', fontWeight: '600', fontSize: '13px' }}
                                    >
                                        <option value="featured">Featured First</option>
                                        <option value="price_asc">Rate: Low to High</option>
                                        <option value="price_desc">Rate: High to Low</option>
                                        <option value="name_asc">Name: A to Z</option>
                                    </select>
                                </label>
                                {(category !== 'all' || search) && (
                                    <button
                                        type="button"
                                        onClick={() => { setCategory('all'); setSearch(''); setSortBy('featured'); }}
                                        style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#475569', fontSize: '12.5px', fontWeight: '700' }}
                                    >
                                        Reset Filters
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Category pills */}
                        <div className="vww-category-pills">
                            <button
                                className={`vww-cat-pill ${category === 'all' ? 'is-active' : ''}`}
                                onClick={() => setCategory('all')}
                            >
                                All Products ({items.length})
                            </button>
                            {categories.map(c => {
                                const isActive = category === c._id || category === c.slug;
                                const count = categoryCounts.get(String(c._id));
                                return (
                                    <button
                                        key={c._id}
                                        className={`vww-cat-pill ${isActive ? 'is-active' : ''}`}
                                        onClick={() => setCategory(c._id)}
                                    >
                                        {c.name}{count !== undefined ? ` (${count})` : ''}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Products Grid */}
                    {loading ? (
                        <Loading label="Loading product specifications..." />
                    ) : error ? (
                        <ErrorState message={error} />
                    ) : filtered.length === 0 ? (
                        <Empty
                            title="No products matched your search"
                            text="Try another search term or select 'All Products'."
                        />
                    ) : (
                        <div className="vww-product-grid">
                            {filtered.map(item => {
                                const inCartItem = cart?.find(x => x.id === item._id);
                                const inCartQty = inCartItem?.quantity || 0;

                                return (
                                    <div key={item._id} className="vww-product-card">
                                        <div
                                            className="vww-product-media"
                                            onClick={() => {
                                                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                                                navigate(`/products/${item.slug || item._id}`);
                                            }}
                                            title="Click to view product details & select sizes"
                                        >
                                            <img
                                                loading="lazy"
                                                src={item.image}
                                                alt={item.name}
                                                onError={(e) => { e.target.src = '/vww/branding/Vijay Woollen Works Apparel Solutions.png'; }}
                                            />
                                            <div style={{ position: 'absolute', top: '12px', left: '12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                                <span style={{ background: 'rgba(15, 23, 42, 0.88)', color: '#ffffff', fontSize: '11px', fontWeight: '700', padding: '4px 9px', borderRadius: '6px', backdropFilter: 'blur(4px)' }}>
                                                    MOQ: {item.prepMinutes || 50} pcs
                                                </span>
                                                {item.featured && (
                                                    <span style={{ background: '#d97706', color: '#ffffff', fontSize: '10px', fontWeight: '800', padding: '3px 7px', borderRadius: '5px', letterSpacing: '0.03em' }}>
                                                        BESTSELLER
                                                    </span>
                                                )}
                                            </div>
                                            {inCartQty > 0 && (
                                                <span style={{ position: 'absolute', top: '12px', right: '12px', background: '#059669', color: '#ffffff', fontSize: '11px', fontWeight: '700', padding: '4px 9px', borderRadius: '6px' }}>
                                                    In Quote: {inCartQty}
                                                </span>
                                            )}
                                            <div
                                                onClick={(e) => { e.stopPropagation(); setActiveModalImage({ url: item.image, title: item.name }); }}
                                                style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(15,23,42,0.78)', color: '#ffffff', padding: '4px 8px', borderRadius: '6px', fontSize: '10.5px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                                            >
                                                <Maximize2 size={11} /> Zoom
                                            </div>
                                        </div>

                                        <div className="vww-product-body">
                                            <small style={{ color: '#1e3a8a', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                {item.category?.name || 'School Wear'}
                                            </small>
                                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: '6px 0 8px', lineHeight: '1.35' }}>
                                                <Link to={`/products/${item.slug || item._id}`} onClick={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })} style={{ color: 'inherit', textDecoration: 'none' }}>
                                                    {item.name}
                                                </Link>
                                            </h3>
                                            <p style={{ fontSize: '13px', color: '#64748b', lineHeight: '1.55', marginBottom: '16px', flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {item.description}
                                            </p>

                                            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                                                <div>
                                                    <small style={{ display: 'block', fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.04em' }}>Mill Wholesale Rate</small>
                                                    <strong style={{ fontSize: '21px', color: '#0f172a', fontWeight: '800' }}>
                                                        ₹{item.price} <span style={{ fontSize: '11.5px', fontWeight: '600', color: '#64748b' }}>/ pc</span>
                                                    </strong>
                                                </div>
                                                <a
                                                    href={`https://wa.me/918427257106?text=Hi%20Vijay%20Woollen%20Works,%20please%20send%20rate%20card%20and%20sample%20details%20for%20${encodeURIComponent(item.name)}.`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    title="Inquire via WhatsApp"
                                                    style={{ background: '#ecfdf5', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: '8px', padding: '8px 12px', display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', fontWeight: '700', textDecoration: 'none' }}
                                                >
                                                    <MessageCircle size={14} /> WhatsApp
                                                </a>
                                            </div>

                                            <Link
                                                to={`/products/${item.slug || item._id}`}
                                                onClick={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })}
                                                style={{
                                                    width: '100%',
                                                    textAlign: 'center',
                                                    background: '#1e3a8a',
                                                    color: '#ffffff',
                                                    borderRadius: '9px',
                                                    padding: '11px 14px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '7px',
                                                    fontSize: '13.5px',
                                                    fontWeight: '700',
                                                    textDecoration: 'none'
                                                }}
                                            >
                                                Select Sizes & Order <ArrowRight size={15} />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* FULL-SCREEN ZOOM LIGHTBOX MODAL */}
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
        </>
    );
}
