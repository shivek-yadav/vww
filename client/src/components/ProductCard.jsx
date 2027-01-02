import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle, Maximize2, ShoppingBag, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../context/AppContext';
import { getProductSizeProfile } from '../utils/productSizing';
import { computeProductPricing } from '../utils/pricing';
import { resolveProductImage } from '../utils/productImage';

export function ProductCard({ item, onZoom, compact = false }) {
    const navigate = useNavigate();
    const { addCart, cart, settings } = useApp();
    const hasCustomSizes = Array.isArray(item.sizeRates) && item.sizeRates.length > 0;
    const profile = getProductSizeProfile(item);
    const moq = profile.moq;
    const sizeRange = hasCustomSizes
        ? (item.sizeRates.length === 1 ? item.sizeRates[0].size : `${item.sizeRates[0].size} – ${item.sizeRates[item.sizeRates.length - 1].size}`)
        : profile.sizeRange;
    const defaultBreakdown = hasCustomSizes
        ? { [item.sizeRates[0].size]: moq }
        : profile.defaultBreakdown;
    const pricing = computeProductPricing(
        hasCustomSizes ? { ...item, price: Math.min(...item.sizeRates.map(r => Number(r.rate) || 0)) } : item,
        settings
    );
    const maxSellingPrice = hasCustomSizes
        ? Math.max(...item.sizeRates.map(r => computeProductPricing({ ...item, price: Number(r.rate) || 0 }, settings).sellingPrice))
        : pricing.sellingPrice;

    const inCartQty = (cart || [])
        .filter(x => x.id === item._id)
        .reduce((sum, x) => sum + (Number(x.quantity) || 0), 0);

    const openDetails = () => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        navigate(`/products/${item.slug || item._id}`);
    };

    const handleQuickAdd = (e) => {
        e.stopPropagation();
        addCart({ ...item, price: pricing.sellingPrice }, defaultBreakdown, moq, {
            withEmbroidery: false,
            notes: 'Quick MOQ Assortment'
        });
        toast.success(`Added ${moq} pcs to Quote Cart`);
    };

    const displayImage = resolveProductImage(item, { thumbnail: true });
    const fullImage = resolveProductImage(item);

    if (compact) {
        return (
            <article
                className="vww-product-card vww-product-card--compact"
                onClick={openDetails}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openDetails();
                    }
                }}
                style={{ cursor: 'pointer' }}
            >
                <div className="vww-product-media" title={`View ${item.name} details`}>
                    <img
                        width="400"
                        height="400"
                        loading="lazy"
                        decoding="async"
                        src={displayImage}
                        alt={`${item.name} - ${item.category?.name || 'School Uniform'} Wholesale Manufacturer Ludhiana`}
                        onError={(e) => { e.target.src = '/vww/categories-clean/school-sweaters.jpg'; }}
                    />
                </div>

                <div className="vww-product-body vww-product-body--compact">
                    <h3 className="vww-compact-title">
                        <Link
                            to={`/products/${item.slug || item._id}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                            }}
                            style={{ color: 'inherit', textDecoration: 'none' }}
                        >
                            {item.name}
                        </Link>
                    </h3>

                    <div className="vww-compact-price-row">
                        <strong className="vww-compact-price">
                            {maxSellingPrice > pricing.sellingPrice ? `₹${pricing.sellingPrice}–₹${maxSellingPrice}` : `₹${pricing.sellingPrice}`}
                        </strong>
                        {pricing.hasDiscount && maxSellingPrice === pricing.sellingPrice && (
                            <s style={{ fontSize: '12.5px', color: '#94a3b8', fontWeight: '600' }}>
                                ₹{pricing.compareAtPrice}
                            </s>
                        )}
                    </div>
                </div>
            </article>
        );
    }

    return (
        <article className="vww-product-card">
            <div
                className="vww-product-media"
                onClick={openDetails}
                title="Click to inspect sizes & wholesale specs"
            >
                <img
                    width="400"
                    height="400"
                    loading="lazy"
                    decoding="async"
                    src={displayImage}
                    alt={`${item.name} - ${item.category?.name || 'School Uniform'} Wholesale Manufacturer Ludhiana`}
                    onError={(e) => { e.target.src = '/vww/categories-clean/school-sweaters.jpg'; }}
                />

                {item.featured && (
                    <span style={{ position: 'absolute', top: '10px', left: '10px', background: '#d97706', color: '#ffffff', fontSize: '10px', fontWeight: '800', padding: '3px 8px', borderRadius: '999px', letterSpacing: '0.03em' }}>
                        BESTSELLER
                    </span>
                )}

                {inCartQty > 0 && (
                    <span style={{ position: 'absolute', top: '10px', right: '10px', background: '#059669', color: '#ffffff', fontSize: '11px', fontWeight: '700', padding: '4px 9px', borderRadius: '999px', boxShadow: '0 2px 8px rgba(5,150,105,0.35)' }}>
                        In Quote: {inCartQty}
                    </span>
                )}

                {onZoom && (
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onZoom({ url: fullImage, title: item.name }); }}
                        title="Zoom product photo"
                        style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(15,23,42,0.78)', color: '#ffffff', border: 'none', padding: '5px 9px', borderRadius: '8px', fontSize: '10.5px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
                    >
                        <Maximize2 size={11} /> Zoom
                    </button>
                )}
            </div>

            <div className="vww-product-body">
                <small style={{ color: '#1e3a8a', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {item.category?.slug || item.category?._id ? (
                        <Link
                            to={`/category/${item.category.slug || item.category._id}`}
                            onClick={(e) => e.stopPropagation()}
                            style={{ color: 'inherit', textDecoration: 'none' }}
                        >
                            {item.category?.name || 'Uniform Wear'}
                        </Link>
                    ) : (
                        item.category?.name || 'Uniform Wear'
                    )}
                </small>

                <h3 style={{ fontSize: '15.5px', fontWeight: '700', color: '#0f172a', margin: '6px 0 6px', lineHeight: '1.35' }}>
                    <Link
                        to={`/products/${item.slug || item._id}`}
                        onClick={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })}
                        style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                        {item.name}
                    </Link>
                </h3>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    <span style={{ background: '#eff6ff', color: '#1e3a8a', border: '1px solid #dbeafe', fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '999px' }}>
                        MOQ: {moq} pcs
                    </span>
                    <span style={{ background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '999px' }}>
                        {sizeRange}
                    </span>
                </div>

                <p style={{ fontSize: '12.5px', color: '#64748b', lineHeight: '1.5', marginBottom: '14px', flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.description}
                </p>

                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '8px' }}>
                    <div>
                        <small style={{ display: 'block', fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '700' }}>Mill Rate</small>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '20px', color: '#0f172a', fontWeight: '800' }}>
                                {maxSellingPrice > pricing.sellingPrice ? `₹${pricing.sellingPrice}–₹${maxSellingPrice}` : `₹${pricing.sellingPrice}`} <span style={{ fontSize: '11px', fontWeight: '600', color: '#64748b' }}>/ pc</span>
                            </strong>
                            {pricing.hasDiscount && maxSellingPrice === pricing.sellingPrice && (
                                <s style={{ fontSize: '13px', color: '#94a3b8', fontWeight: '600' }}>
                                    ₹{pricing.compareAtPrice}
                                </s>
                            )}
                        </div>
                        {pricing.hasDiscount && (
                            <span style={{ display: 'inline-block', marginTop: '3px', background: '#dcfce7', color: '#15803d', fontSize: '10.5px', fontWeight: '800', padding: '2px 7px', borderRadius: '4px' }}>
                                {pricing.discountPercent}% OFF
                            </span>
                        )}
                    </div>

                    <a
                        href={`https://wa.me/918427257106?text=Hi%20Vijay%20Woollen%20Work,%20please%20share%20rate%20card%20for%20${encodeURIComponent(item.name)}.`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="Inquire via WhatsApp"
                        style={{ background: '#ecfdf5', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: '8px', padding: '7px 11px', display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: '700', textDecoration: 'none' }}
                    >
                        <MessageCircle size={14} /> WhatsApp
                    </a>
                </div>

                {/* Dual Action Bar: Quick MOQ Add + Detailed Size Configurator */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                        type="button"
                        onClick={handleQuickAdd}
                        title={`Add ${moq} pcs assortment to quote cart`}
                        style={{
                            background: inCartQty > 0 ? '#ecfdf5' : '#f1f5f9',
                            color: inCartQty > 0 ? '#15803d' : '#0f172a',
                            border: `1px solid ${inCartQty > 0 ? '#86efac' : '#cbd5e1'}`,
                            borderRadius: '8px',
                            padding: '10px 8px',
                            fontSize: '12px',
                            fontWeight: '700',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px'
                        }}
                    >
                        {inCartQty > 0 ? <Check size={14} /> : <ShoppingBag size={14} />}
                        {inCartQty > 0 ? `Add +${moq}` : `Quick +${moq}`}
                    </button>

                    <Link
                        to={`/products/${item.slug || item._id}`}
                        onClick={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })}
                        style={{
                            background: '#1e3a8a',
                            color: '#ffffff',
                            borderRadius: '8px',
                            padding: '10px 8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            fontSize: '12px',
                            fontWeight: '700',
                            textDecoration: 'none'
                        }}
                    >
                        Sizes & Order <ArrowRight size={13} />
                    </Link>
                </div>
            </div>
        </article>
    );
}
