import { useMemo, useState, useEffect } from 'react';
import { Search, X, Download, ArrowRight, Layers, LayoutGrid, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useFetch, PageHero, Loading, ErrorState, Empty } from '../../../components/UI';
import { ProductCard } from '../../../components/ProductCard';
import { FloatingQuoteBar } from '../../../components/FloatingQuoteBar';
import { CategorySeoGuide } from '../../../components/CategorySeoGuide';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { applyPageSeo } from '../../../utils/seo';
import { resolveCategoryImage } from '../../../utils/categoryImage';

export function MenuPage() {
    const { categorySlug } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { data: items, loading, error, reload } = useFetch('/products');
    const { data: categories } = useFetch('/categories');
    const [category, setCategory] = useState(() => categorySlug || searchParams.get('category') || 'all');
    const [search, setSearch] = useState(() => searchParams.get('search') || '');
    const [sortBy, setSortBy] = useState('featured');
    const [viewMode, setViewMode] = useState('grouped'); // 'grouped' | 'grid'
    const [visibleCount, setVisibleCount] = useState(48);
    const [activeModalImage, setActiveModalImage] = useState(null);

    useEffect(() => {
        setVisibleCount(48);
    }, [category, search, sortBy, viewMode]);

    useEffect(() => {
        const nextCat = categorySlug || searchParams.get('category') || 'all';
        setCategory(nextCat);
        const nextSearch = searchParams.get('search');
        if (nextSearch !== null) {
            setSearch(nextSearch);
        }
    }, [categorySlug, searchParams]);

    const selectCategory = (catOrAll) => {
        if (!catOrAll || catOrAll === 'all') {
            setCategory('all');
            navigate('/products');
            return;
        }
        const paramVal = catOrAll.slug || catOrAll._id || catOrAll;
        setCategory(paramVal);
        navigate(`/category/${paramVal}`);
    };

    const activeCategoryObj = useMemo(() => {
        if (category === 'all') return null;
        return categories.find(c => String(c._id) === String(category) || String(c.slug) === String(category)) || null;
    }, [categories, category]);

    const categoryCounts = useMemo(() => {
        const map = new Map();
        for (const x of items) {
            const cid = x.category?._id || x.category;
            if (cid) map.set(String(cid), (map.get(String(cid)) || 0) + 1);
        }
        return map;
    }, [items]);

    // Put categories with the most recently added/updated items right at the TOP so new products & their categories rank prominently
    const groupedCategories = useMemo(() => {
        return categories
            .map(cat => {
                const catItems = items
                    .filter(x => String(x.category?._id || x.category) === String(cat._id))
                    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
                const latestTs = catItems.length > 0
                    ? Math.max(...catItems.map(x => new Date(x.updatedAt || x.createdAt || 0).getTime()))
                    : 0;
                const minPrice = catItems.length > 0
                    ? Math.min(...catItems.map(x => Number(x.price) || 0))
                    : 0;
                return { ...cat, items: catItems, latestTs, minPrice };
            })
            .filter(cat => cat.items.length > 0)
            .sort((a, b) => b.latestTs - a.latestTs || (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    }, [categories, items]);

    const showGrouped = viewMode === 'grouped' && category === 'all' && !search.trim() && sortBy === 'featured';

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
        return [...list].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
    }, [items, category, search, sortBy]);

    const minFilteredPrice = useMemo(() => {
        if (!filtered.length) return 0;
        return Math.min(...filtered.map(x => Number(x.price) || 0));
    }, [filtered]);

    // Update dynamic meta title, meta description, canonical URL, and JSON-LD for active Category or full Catalog
    useEffect(() => {
        if (loading) return;
        if (activeCategoryObj) {
            const catSlug = activeCategoryObj.slug || activeCategoryObj._id;
            const catUrl = `https://vijaywoollenwork.com/category/${catSlug}`;
            const rawDesc = `Wholesale ${activeCategoryObj.name} manufacturer in Dal Bazar, Ludhiana${minFilteredPrice > 0 ? ` from ₹${minFilteredPrice}/pc` : ''}. Custom logo embroidery & bulk India dispatch.`;
            const shortTitleBase = `${activeCategoryObj.name} Ludhiana | Vijay Woollen Work`;
            const catTitle = shortTitleBase.length <= 62 ? shortTitleBase : `${activeCategoryObj.name.slice(0, 36)} | Vijay Woollen Work`;
            applyPageSeo({
                title: catTitle,
                description: rawDesc.slice(0, 130),
                keywords: `${activeCategoryObj.name} manufacturer in Ludhiana, wholesale ${activeCategoryObj.name} Ludhiana, Dal Bazar ${activeCategoryObj.name}, Vijay Woollen Work`,
                canonicalUrl: catUrl,
                ogImage: activeCategoryObj.image || filtered[0]?.image,
                jsonLd: {
                    '@context': 'https://schema.org',
                    '@graph': [
                        {
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vijaywoollenwork.com/' },
                                { '@type': 'ListItem', position: 2, name: 'Product Catalog', item: 'https://vijaywoollenwork.com/products' },
                                { '@type': 'ListItem', position: 3, name: activeCategoryObj.name, item: catUrl }
                            ]
                        },
                        {
                            '@type': 'CollectionPage',
                            name: `${activeCategoryObj.name} Wholesale Manufacturer in Ludhiana`,
                            description: rawDesc,
                            url: catUrl,
                            mainEntity: {
                                '@type': 'ItemList',
                                numberOfItems: filtered.length,
                                itemListElement: filtered.slice(0, 20).map((item, idx) => ({
                                    '@type': 'ListItem',
                                    position: idx + 1,
                                    name: item.name,
                                    url: `https://vijaywoollenwork.com/products/${item.slug || item._id}`
                                }))
                            }
                        }
                    ]
                }
            });
        } else {
            const catCount = groupedCategories.length || categories.length;
            applyPageSeo({
                title: 'Uniform & Cashmilon Sweater Catalog | Vijay Woollen Work',
                description: `Browse ${items.length || 300}+ cashmilon sweaters, blazers & tracksuits across ${catCount} categories from Dal Bazar, Ludhiana.`,
                keywords: 'school uniform manufacturers in Ludhiana, cashmilon sweater wholesale Dal Bazar, blazer & tracksuit manufacturer Ludhiana',
                canonicalUrl: 'https://vijaywoollenwork.com/products',
                jsonLd: {
                    '@context': 'https://schema.org',
                    '@type': 'CollectionPage',
                    name: 'Vijay Woollen Work Wholesale Uniform Catalog Ludhiana',
                    url: 'https://vijaywoollenwork.com/products',
                    mainEntity: {
                        '@type': 'ItemList',
                        itemListElement: groupedCategories.map((cat, idx) => ({
                            '@type': 'ListItem',
                            position: idx + 1,
                            name: cat.name,
                            url: `https://vijaywoollenwork.com/category/${cat.slug || cat._id}`
                        }))
                    }
                }
            });
        }
    }, [loading, activeCategoryObj, filtered, minFilteredPrice, groupedCategories, categories.length, items.length]);

    return (
        <>
            <PageHero
                eyebrow={activeCategoryObj ? `DAL BAZAR & PURANA BAZAAR, LUDHIANA · ${filtered.length} WHOLESALE STYLES` : 'LUDHIANA FACTORY DIRECT WHOLESALE CATALOG'}
                title={activeCategoryObj ? `${activeCategoryObj.name} — Ludhiana Wholesale` : 'Uniforms, Sweaters & Blazers in Ludhiana'}
                description={
                    activeCategoryObj
                        ? `${activeCategoryObj.description || `Direct factory wholesale ${activeCategoryObj.name} manufactured in Ludhiana.`}${minFilteredPrice > 0 ? ` Starting from ₹${minFilteredPrice}/pc.` : ''}`
                        : 'Direct wholesale manufacturing of Cashmilon Sweaters, School Uniform Blazers, Fleece Tracksuits, Hoodies, and Corporate Wear in Purana Bazaar & Dal Bazar, Ludhiana.'
                }
                image={activeCategoryObj ? resolveCategoryImage(activeCategoryObj, filtered[0]?.image) : (filtered[0]?.image || '/vww/branding/Vijay Woollen Works Apparel Solutions.png')}
            />

            <section className="section" style={{ background: '#f8fafc', padding: '44px 0 80px' }}>
                <div className="container">
                    {activeCategoryObj && (
                        <div style={{ background: '#ffffff', border: '1.5px solid #bfdbfe', borderRadius: '14px', padding: '18px 20px', marginBottom: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', boxShadow: '0 4px 16px rgba(30,58,138,0.06)' }}>
                            <div>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#1e3a8a', padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '800', marginBottom: '6px' }}>
                                    <Sparkles size={12} /> CATEGORY SPOTLIGHT · DIRECT MILL RATE
                                </div>
                                <h2 style={{ margin: '0 0 4px', fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>
                                    {activeCategoryObj.name} ({filtered.length} Wholesale Styles{minFilteredPrice > 0 ? ` · From ₹${minFilteredPrice}/pc` : ''})
                                </h2>
                                <small style={{ color: '#475569', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <ShieldCheck size={14} color="#15803d" /> Custom school crest embroidery · 5% GST invoice · Pan-India dispatch
                                </small>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <a
                                    href={`https://wa.me/918427257106?text=${encodeURIComponent(`Hi Vijay Woollen Work, please share wholesale rates & samples for ${activeCategoryObj.name}.`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#16a34a', color: '#ffffff', padding: '10px 16px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', textDecoration: 'none' }}
                                >
                                    <MessageCircle size={15} /> Get Category Rate Card
                                </a>
                                <button
                                    type="button"
                                    onClick={() => selectCategory('all')}
                                    style={{ background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                                >
                                    All Categories
                                </button>
                            </div>
                        </div>
                    )}
                    {/* Header Row */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
                        <div>
                            <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                                {loading ? 'Browse Catalog' : `Browse Catalog (${filtered.length} ${filtered.length === 1 ? 'Item' : 'Items'})`}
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

                            {/* View Mode, Sort + Clear */}
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setViewMode('grouped');
                                            setCategory('all');
                                            setSearch('');
                                            setSortBy('featured');
                                        }}
                                        style={{
                                            display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '6px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                                            background: showGrouped ? '#ffffff' : 'transparent',
                                            color: showGrouped ? '#1e3a8a' : '#64748b',
                                            boxShadow: showGrouped ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                                        }}
                                    >
                                        <Layers size={13} /> Organized
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('grid')}
                                        style={{
                                            display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '6px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                                            background: !showGrouped ? '#ffffff' : 'transparent',
                                            color: !showGrouped ? '#1e3a8a' : '#64748b',
                                            boxShadow: !showGrouped ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                                        }}
                                    >
                                        <LayoutGrid size={13} /> All Grid
                                    </button>
                                </div>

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

                        {/* Category pills (ordered by newest product updates so newly added item categories appear on top) */}
                        <div className="vww-category-pills">
                            <button
                                className={`vww-cat-pill ${category === 'all' ? 'is-active' : ''}`}
                                onClick={() => selectCategory('all')}
                            >
                                All Products ({loading ? '...' : items.length})
                            </button>
                            {(groupedCategories.length > 0 ? groupedCategories : categories).map(c => {
                                const isActive = category === c._id || category === c.slug;
                                const count = categoryCounts.get(String(c._id));
                                return (
                                    <button
                                        key={c._id}
                                        className={`vww-cat-pill ${isActive ? 'is-active' : ''}`}
                                        onClick={() => selectCategory(c)}
                                    >
                                        {c.name}{count !== undefined ? ` (${count})` : ''}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Products View: Organized Category Sections OR Flat Filtered Grid */}
                    {loading ? (
                        <Loading label="Loading product specifications..." />
                    ) : error ? (
                        <ErrorState message={error} onRetry={reload} />
                    ) : filtered.length === 0 ? (
                        <Empty
                            title="No products matched your search"
                            text="Try another search term or select 'All Products'."
                        />
                    ) : showGrouped ? (
                        <div>
                            {groupedCategories.map((cat, idx) => (
                                <section key={cat._id} className="vww-cat-section" id={`cat-${cat.slug || idx}`}>
                                    <div className="vww-cat-section-head">
                                        <div>
                                            <span className="vww-section-kicker" style={{ marginBottom: '6px' }}>
                                                Category {String(idx + 1).padStart(2, '0')} · {cat.items.length} SKUs
                                            </span>
                                            <h3 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', margin: '4px 0 4px' }}>
                                                {cat.name}
                                            </h3>
                                            {cat.description && (
                                                <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0, maxWidth: '700px' }}>
                                                    {cat.description}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => { selectCategory(cat); window.scrollTo({ top: 320, behavior: 'smooth' }); }}
                                            style={{
                                                background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a',
                                                padding: '9px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700',
                                                display: 'inline-flex', alignItems: 'center', gap: '6px'
                                            }}
                                        >
                                            View All {cat.items.length} Items <ArrowRight size={14} />
                                        </button>
                                    </div>

                                    <div className="vww-product-grid">
                                        {cat.items.slice(0, 4).map(item => (
                                            <ProductCard key={item._id} item={item} onZoom={setActiveModalImage} />
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    ) : (
                        <>
                            <div className="vww-product-grid">
                                {filtered.slice(0, visibleCount).map(item => (
                                    <ProductCard key={item._id} item={item} onZoom={setActiveModalImage} />
                                ))}
                            </div>
                            {filtered.length > visibleCount && (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginTop: '36px' }}>
                                    <small style={{ color: '#64748b', fontSize: '13px', fontWeight: '600' }}>
                                        Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} wholesale styles
                                    </small>
                                    <button
                                        type="button"
                                        onClick={() => setVisibleCount(v => v + 48)}
                                        style={{
                                            background: '#1e3a8a',
                                            color: '#ffffff',
                                            border: 'none',
                                            borderRadius: '10px',
                                            padding: '12px 26px',
                                            fontSize: '14px',
                                            fontWeight: '700',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            boxShadow: '0 4px 12px rgba(30,58,138,0.2)'
                                        }}
                                    >
                                        Load More Styles ({filtered.length - visibleCount} remaining) <ArrowRight size={15} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                    {/* 350–450 word Manufacturer Specifications & Buyer Guide for SEO */}
                    <CategorySeoGuide
                        categoryName={activeCategoryObj?.name}
                        itemCount={filtered.length}
                        minPrice={minFilteredPrice}
                    />
                </div>
            </section>
            <FloatingQuoteBar />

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
