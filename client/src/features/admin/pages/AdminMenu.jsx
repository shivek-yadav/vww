import { useState, useEffect } from 'react';
import { Upload, Download, Tag, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money, photoFallback } from '../../../api';
import { useApp } from '../../../context/AppContext';
import { Status, useFetch } from '../../../components/UI';
import { text, boolean, AdminCrud } from '../components/AdminShared';
import { BulkProductUploadModal } from '../components/BulkProductUploadModal';
import { computeProductPricing } from '../../../utils/pricing';
import { queueBufferedWrite } from '../../../utils/syncQueue';

export function AdminMenu() {
    const { data: categories } = useFetch('/admin/categories');
    const { settings, setSettings } = useApp();
    const [bulkOpen, setBulkOpen] = useState(false);
    const [reloadFn, setReloadFn] = useState(null);

    // Live Storewide MRP & Discount Control Bar State
    const [markupPct, setMarkupPct] = useState(() => Number(settings?.globalMarkupPercent || 0));
    const [discountPct, setDiscountPct] = useState(() => Number(settings?.globalDiscountPercent || 0));
    const [savingGlobal, setSavingGlobal] = useState(false);

    useEffect(() => {
        setMarkupPct(Number(settings?.globalMarkupPercent || 0));
        setDiscountPct(Number(settings?.globalDiscountPercent || 0));
    }, [settings?.globalMarkupPercent, settings?.globalDiscountPercent]);

    const applyGlobalPricing = (nextMarkup, nextDiscount) => {
        const cleanMarkup = Math.min(300, Math.max(0, Number(nextMarkup) || 0));
        const cleanDiscount = Math.min(90, Math.max(0, Number(nextDiscount) || 0));
        setMarkupPct(cleanMarkup);
        setDiscountPct(cleanDiscount);
        setSettings(s => ({
            ...s,
            globalMarkupPercent: cleanMarkup,
            globalDiscountPercent: cleanDiscount
        }));

        queueBufferedWrite({
            key: 'PATCH:/admin/settings',
            method: 'PATCH',
            url: '/admin/settings',
            payload: {
                globalMarkupPercent: cleanMarkup,
                globalDiscountPercent: cleanDiscount
            },
            label: `Pricing (${cleanDiscount}% OFF)`,
            onSynced: (res) => {
                if (res?.data) {
                    setSettings(s => ({ ...s, ...res.data }));
                }
            }
        });

        toast.success(
            cleanDiscount > 0 || cleanMarkup > 0
                ? `Buffered locally (${cleanMarkup > 0 ? `+${cleanMarkup}% MRP, ` : ''}${cleanDiscount}% OFF) — auto-pushing to server in 20s`
                : 'Reset buffered locally — auto-pushing to server in 20s'
        );
    };

    const previewPricing = computeProductPricing(
        { price: 200 },
        { globalMarkupPercent: markupPct, globalDiscountPercent: discountPct }
    );

    const fields = [
        text('name', 'Product name', true),
        text('slug', 'URL slug (optional)'),
        { key: 'description', label: 'Fabric & Product Description', type: 'textarea', required: true },
        { key: 'price', label: 'Base / Starting Wholesale Rate (₹ / pc)', type: 'number', required: true },
        { key: 'sizeRates', label: 'Size-Wise Rates (Only these sizes & their individual rates will show on product page)', type: 'sizeRates' },
        { key: 'mrp', label: 'Custom Crossed-Out MRP (₹, optional — leave 0 to use global MRP)', type: 'number' },
        { key: 'discountPercent', label: 'Item-Specific Discount % (0 = follow storewide discount %)', type: 'number' },
        { key: 'category', label: 'Category', type: 'select', required: true, options: (categories || []).map(c => ({ value: c._id, label: c.name })) },
        { key: 'image', label: 'Product image (URL or path)', type: 'image' },
        boolean('available', 'Available in stock / Production ready'),
        boolean('published', 'Published on website catalog'),
        boolean('featured', 'Featured on homepage showcase'),
        boolean('popular', 'Bestseller / High demand'),
        { key: 'prepMinutes', label: 'Minimum Order Quantity (MOQ pcs)', type: 'number' }
    ];

    const exportCatalogCsv = (rows = []) => {
        if (!rows.length) {
            toast.error('No products to export');
            return;
        }
        const catMap = new Map((categories || []).map(c => [String(c._id), c.name]));
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const header = 'name,category,price,mrp,discountPercent,moq,description,image,available,published,featured,popular,slug';
        const lines = rows.map(r => [
            esc(r.name),
            esc(catMap.get(String(r.category?._id || r.category)) || ''),
            Number(r.price || 0),
            Number(r.mrp || 0),
            Number(r.discountPercent || 0),
            Number(r.prepMinutes || 50),
            esc(r.description),
            esc(r.image),
            r.available !== false,
            r.published !== false,
            !!r.featured,
            !!r.popular,
            esc(r.slug)
        ].join(','));

        const blob = new Blob(['\uFEFF' + [header, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vww-catalog-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Exported ${rows.length} products to CSV`);
    };

    return (
        <>
            {/* STOREWIDE MRP MARKUP & DISCOUNT CONTROL PANEL */}
            <section style={{ background: '#ffffff', border: '1.5px solid #bfdbfe', borderRadius: '14px', padding: '18px 20px', marginBottom: '22px', boxShadow: '0 4px 16px rgba(30,58,138,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                    <div>
                        <strong style={{ fontSize: '16px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '7px' }}>
                            <Tag size={17} color="#1e3a8a" /> Live Storewide MRP & Discount Control (Applies to All Products)
                        </strong>
                        <small style={{ color: '#64748b', fontSize: '12.5px', display: 'block', marginTop: '3px' }}>
                            Increase crossed-out MRP % or reduce live selling rates across every product (e.g., 1% or 2% off all items instantly).
                        </small>
                    </div>
                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#0f172a' }}>
                        <span style={{ color: '#64748b', marginRight: '6px' }}>Preview on ₹200 base:</span>
                        {previewPricing.hasDiscount ? (
                            <>
                                <s style={{ color: '#94a3b8', marginRight: '6px' }}>₹{previewPricing.compareAtPrice}</s>
                                <strong style={{ color: '#1e3a8a', fontSize: '14px', marginRight: '6px' }}>₹{previewPricing.sellingPrice}</strong>
                                <span style={{ background: '#dcfce7', color: '#15803d', fontWeight: '800', padding: '2px 6px', borderRadius: '4px', fontSize: '11px' }}>
                                    {previewPricing.discountPercent}% OFF
                                </span>
                            </>
                        ) : (
                            <strong style={{ color: '#1e3a8a' }}>₹200 (No Discount Active)</strong>
                        )}
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '12px', alignItems: 'end', marginBottom: '12px' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                        Crossed-Out MRP Increase (%)
                        <input
                            type="number"
                            min="0"
                            max="300"
                            step="1"
                            value={markupPct}
                            onChange={e => setMarkupPct(e.target.value)}
                            placeholder="e.g. 0, 15, 25"
                            style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: '700' }}
                        />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                        Discount Across All Products (%)
                        <input
                            type="number"
                            min="0"
                            max="90"
                            step="0.5"
                            value={discountPct}
                            onChange={e => setDiscountPct(e.target.value)}
                            placeholder="e.g. 1, 2, 5, 10"
                            style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: '700' }}
                        />
                    </label>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            disabled={savingGlobal}
                            className="admin-primary"
                            onClick={() => applyGlobalPricing(markupPct, discountPct)}
                        >
                            <Sparkles size={15} /> {savingGlobal ? 'Applying...' : 'Apply to All Products'}
                        </button>
                        {(Number(markupPct) > 0 || Number(discountPct) > 0 || Number(settings?.globalDiscountPercent) > 0 || Number(settings?.globalMarkupPercent) > 0) && (
                            <button
                                type="button"
                                disabled={savingGlobal}
                                className="admin-secondary"
                                onClick={() => applyGlobalPricing(0, 0)}
                            >
                                Reset to 0%
                            </button>
                        )}
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#64748b' }}>Quick 1-Click Presets:</span>
                    {[
                        { label: '0% (Base Rate)', m: 0, d: 0 },
                        { label: '1% OFF All', m: markupPct, d: 1 },
                        { label: '2% OFF All', m: markupPct, d: 2 },
                        { label: '5% OFF All', m: markupPct, d: 5 },
                        { label: '10% OFF All', m: markupPct, d: 10 },
                        { label: '+20% MRP + 5% OFF', m: 20, d: 5 }
                    ].map(preset => (
                        <button
                            key={preset.label}
                            type="button"
                            disabled={savingGlobal}
                            className="admin-outline-small"
                            onClick={() => applyGlobalPricing(preset.m, preset.d)}
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </section>

            <AdminCrud
                title="Product Catalog & Wholesale Inventory"
                subtitle="Create, edit and manage your school uniform, knitwear, and winter apparel products."
                endpoint="menu"
                headingLabel="Product"
                fields={fields}
                defaults={{ available: true, published: true, featured: false, popular: false, prepMinutes: 50, mrp: 0, discountPercent: 0, sizeRates: [] }}
                prepare={(v) => {
                    const cleanRates = (Array.isArray(v.sizeRates) ? v.sizeRates : [])
                        .filter(r => r && String(r.size || '').trim() && Number.isFinite(Number(r.rate)) && Number(r.rate) >= 0)
                        .map(r => ({ size: String(r.size).trim(), rate: Number(r.rate), chest: String(r.chest || '').trim() }));
                    return {
                        ...v,
                        sizeRates: cleanRates,
                        price: cleanRates.length > 0 ? Math.min(...cleanRates.map(r => r.rate)) : Number(v.price || 0)
                    };
                }}
                extraActions={({ reload, rows }) => (
                    <>
                        <button
                            type="button"
                            className="admin-secondary"
                            onClick={() => exportCatalogCsv(rows)}
                            style={{ gap: '6px' }}
                            title="Export existing products to CSV"
                        >
                            <Download size={16} /> Export CSV
                        </button>
                        <button
                            type="button"
                            className="admin-secondary"
                            onClick={() => {
                                setReloadFn(() => reload);
                                setBulkOpen(true);
                            }}
                            style={{ gap: '6px', background: '#eff6ff', borderColor: '#bfdbfe', color: '#1e3a8a' }}
                        >
                            <Upload size={16} /> Bulk Upload
                        </button>
                    </>
                )}
                columns={[
                    {
                        label: 'Product',
                        render: x => (
                            <div className="table-product">
                                <img src={x.image || photoFallback} alt="" onError={(e) => { e.target.src = '/vww/branding/Vijay Woollen Works Apparel Solutions.png'; }} />
                                <div>
                                    <strong>{x.name}</strong>
                                    <small>MOQ: {x.prepMinutes || 50} pcs</small>
                                </div>
                            </div>
                        )
                    },
                    {
                        label: 'Live Wholesale Rate',
                        render: x => {
                            const hasSizes = Array.isArray(x.sizeRates) && x.sizeRates.length > 0;
                            if (hasSizes) {
                                const prices = x.sizeRates.map(sr => computeProductPricing({ ...x, price: sr.rate }, settings).sellingPrice);
                                const minP = Math.min(...prices);
                                const maxP = Math.max(...prices);
                                return (
                                    <div>
                                        <strong style={{ color: '#1e3a8a' }}>
                                            {minP === maxP ? `${money(minP)} / pc` : `${money(minP)} – ${money(maxP)} / pc`}
                                        </strong>
                                        <small className="table-sub">{x.sizeRates.length} size tier(s) configured</small>
                                    </div>
                                );
                            }
                            const p = computeProductPricing(x, settings);
                            return (
                                <div>
                                    {p.hasDiscount ? (
                                        <>
                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                                <s style={{ color: '#94a3b8', fontSize: '12px' }}>{money(p.compareAtPrice)}</s>
                                                <strong style={{ color: '#1e3a8a' }}>{money(p.sellingPrice)} / pc</strong>
                                            </div>
                                            <small style={{ color: '#15803d', fontWeight: '700' }}>
                                                {p.discountPercent}% OFF {Number(x.discountPercent) > 0 ? '(Item)' : '(Global)'}
                                            </small>
                                        </>
                                    ) : (
                                        <strong>{money(p.sellingPrice)} / pc</strong>
                                    )}
                                </div>
                            );
                        }
                    },
                    { label: 'Production Status', render: x => <Status value={x.available ? 'available' : 'unavailable'} /> },
                    { label: 'Published', render: x => <Status value={x.published ? 'published' : 'hidden'} /> }
                ]}
            />

            {bulkOpen && (
                <BulkProductUploadModal
                    categories={categories || []}
                    onClose={() => setBulkOpen(false)}
                    onSuccess={() => {
                        if (typeof reloadFn === 'function') reloadFn();
                    }}
                />
            )}
        </>
    );
}
