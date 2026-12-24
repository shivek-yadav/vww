import { useState, useEffect, useMemo } from 'react';
import { Upload, Download, Tag, Sparkles, SlidersHorizontal, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money, photoFallback } from '../../../api';
import { useApp } from '../../../context/AppContext';
import { Status, useFetch } from '../../../components/UI';
import { text, boolean, AdminCrud } from '../components/AdminShared';
import { BulkProductUploadModal } from '../components/BulkProductUploadModal';
import { BulkEditProductsModal } from '../components/BulkEditProductsModal';
import { SettingsOtpModal } from '../components/SettingsOtpModal';
import { computeProductPricing } from '../../../utils/pricing';
import { queueBufferedWrite } from '../../../utils/syncQueue';
import { clearFetchCache, setCachedFetch } from '../../../utils/fetchCache';

export function AdminMenu() {
    const { data: categories } = useFetch('/admin/categories');
    const { settings, setSettings } = useApp();
    const [bulkOpen, setBulkOpen] = useState(false);
    const [reloadFn, setReloadFn] = useState(null);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [bulkEditState, setBulkEditState] = useState(null);
    const [pendingGlobalPricing, setPendingGlobalPricing] = useState(null);

    const categoryNameMap = useMemo(
        () => new Map((categories || []).map(c => [String(c._id), c.name])),
        [categories]
    );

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
        setPendingGlobalPricing({
            markup: cleanMarkup,
            discount: cleanDiscount,
            summary: `Storewide Pricing (+${cleanMarkup}% MRP, ${cleanDiscount}% OFF)`
        });
    };

    const handleGlobalPricingOtpVerified = async (otp) => {
        if (!pendingGlobalPricing) return;
        setSavingGlobal(true);
        try {
            const res = await api.patch('/admin/settings', {
                globalMarkupPercent: pendingGlobalPricing.markup,
                globalDiscountPercent: pendingGlobalPricing.discount,
                settingsOtp: otp
            });
            setMarkupPct(pendingGlobalPricing.markup);
            setDiscountPct(pendingGlobalPricing.discount);
            if (res.data?.data) {
                setSettings(s => ({ ...s, ...res.data.data }));
            } else {
                setSettings(s => ({
                    ...s,
                    globalMarkupPercent: pendingGlobalPricing.markup,
                    globalDiscountPercent: pendingGlobalPricing.discount
                }));
            }
            toast.success('Storewide pricing verified & updated!');
            setPendingGlobalPricing(null);
        } catch (err) {
            toast.error(err.message || 'Failed to update storewide pricing');
        } finally {
            setSavingGlobal(false);
        }
    };

    const handleBulkDelete = ({ selectedItems, allRows, setData, clearSelection }) => {
        if (!selectedItems.length) return;
        if (!window.confirm(`Delete ${selectedItems.length} selected product(s)? Items with existing order history will be skipped automatically.`)) {
            return;
        }
        const targetIds = selectedItems.map(x => String(x._id));
        const targetSet = new Set(targetIds);
        const previousSnapshot = allRows;

        setData(prevRows => {
            const nextRows = prevRows.filter(r => !targetSet.has(String(r._id)));
            setCachedFetch('/admin/menu', nextRows);
            return nextRows;
        });
        clearSelection();

        queueBufferedWrite({
            key: `POST:/admin/menu/bulk-delete:${Date.now()}`,
            method: 'POST',
            url: '/admin/menu/bulk-delete',
            payload: { ids: targetIds },
            label: `Delete ${targetIds.length} product(s)`,
            onSynced: (res) => {
                clearFetchCache('/products');
                clearFetchCache('/categories');
                clearFetchCache('/showcase');
                const blocked = Array.isArray(res?.blocked) ? res.blocked : [];
                if (blocked.length > 0 && Array.isArray(previousSnapshot)) {
                    const blockedIds = new Set(blocked.map(b => String(b.id)));
                    const restoreDocs = previousSnapshot.filter(r => blockedIds.has(String(r._id)));
                    if (restoreDocs.length > 0) {
                        setData(prevRows => {
                            const nextRows = [...restoreDocs, ...prevRows];
                            setCachedFetch('/admin/menu', nextRows);
                            return nextRows;
                        });
                    }
                    toast.error(`${blocked.length} product(s) kept because they exist in past orders (unpublish instead).`);
                }
            },
            onError: () => {
                if (Array.isArray(previousSnapshot) && previousSnapshot.length > 0) {
                    setData(previousSnapshot);
                    setCachedFetch('/admin/menu', previousSnapshot);
                }
            }
        });

        toast.success(`Removed ${targetIds.length} product(s) — auto-syncing to server in 20s`);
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

    const exportCatalogCsv = (rows = [], fileTag = '') => {
        if (!rows.length) {
            toast.error('No products to export for the selected category/filter');
            return;
        }
        const catMap = new Map((categories || []).map(c => [String(c._id), c.name]));
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const formatSizeRates = (rates) => {
            if (!Array.isArray(rates) || rates.length === 0) return '';
            return rates
                .map(sr => `${sr.size}:${sr.rate}${sr.chest ? ` (${sr.chest})` : ''}`)
                .join(' | ');
        };
        const header = 'sr_no,name,title,category,price,mrp,discountPercent,sizeRates,moq,description,image,available,published,featured,popular,slug';
        const lines = rows.map((r, idx) => [
            idx + 1,
            esc(r.name),
            esc(r.title || r.name),
            esc(r.category?.name || catMap.get(String(r.category?._id || r.category)) || ''),
            Number(r.price || 0),
            Number(r.mrp || 0),
            Number(r.discountPercent || 0),
            esc(formatSizeRates(r.sizeRates)),
            Number(r.prepMinutes || 50),
            esc(r.description),
            esc(r.image),
            r.available !== false,
            r.published !== false,
            !!r.featured,
            !!r.popular,
            esc(r.slug)
        ].join(','));

        const cleanTag = String(fileTag || 'catalog').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'catalog';
        const blob = new Blob(['\uFEFF' + [header, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vww-${cleanTag}-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Exported ${rows.length} product(s) with numbering & full details`);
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
                subtitle="Select multiple products (e.g. color variants of a sweater) to bulk update sizes & rates in one click, or edit individually."
                endpoint="menu"
                headingLabel="Product"
                fields={fields}
                selectable={true}
                customFilter={(x) => !categoryFilter || String(x.category?._id || x.category) === String(categoryFilter)}
                renderFilterControls={() => (
                    <select
                        value={categoryFilter}
                        onChange={e => setCategoryFilter(e.target.value)}
                        aria-label="Filter by category"
                        style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', fontWeight: '600', color: '#334155', maxWidth: '220px' }}
                    >
                        <option value="">All Categories</option>
                        {(categories || []).map(c => (
                            <option key={c._id} value={c._id}>{c.name}</option>
                        ))}
                    </select>
                )}
                renderBulkBar={({ selectedItems, filteredItems, allRows, setData, clearSelection, selectFiltered }) => (
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '10px',
                            background: '#eff6ff',
                            border: '1.5px solid #93c5fd',
                            borderRadius: '10px',
                            padding: '10px 14px',
                            marginBottom: '12px'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <strong style={{ color: '#1e3a8a', fontSize: '13.5px' }}>
                                {selectedItems.length} product(s) selected
                            </strong>
                            {filteredItems.length > 0 && (
                                <button
                                    type="button"
                                    className="admin-outline-small"
                                    onClick={selectFiltered}
                                >
                                    Select all visible ({filteredItems.length})
                                </button>
                            )}
                            <button
                                type="button"
                                className="admin-outline-small"
                                onClick={clearSelection}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                                <X size={13} /> Clear
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                className="admin-secondary"
                                onClick={() => exportCatalogCsv(selectedItems, 'selected-products')}
                                style={{ gap: '6px' }}
                            >
                                <Download size={15} /> Export Selected ({selectedItems.length})
                            </button>
                            <button
                                type="button"
                                className="admin-primary"
                                onClick={() => setBulkEditState({ selectedItems, allRows, setData, clearSelection })}
                                style={{ gap: '7px' }}
                            >
                                <SlidersHorizontal size={16} /> Bulk Update Sizes &amp; Rates ({selectedItems.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBulkDelete({ selectedItems, allRows, setData, clearSelection })}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: '#dc2626',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '9px 14px',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                <Trash2 size={15} /> Delete Selected ({selectedItems.length})
                            </button>
                        </div>
                    </div>
                )}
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
                extraActions={({ reload, rows, filteredRows }) => {
                    const activeCatName = categoryFilter ? categoryNameMap.get(String(categoryFilter)) : '';
                    const exportTargetRows = Array.isArray(filteredRows) ? filteredRows : rows;
                    return (
                        <>
                            <button
                                type="button"
                                className="admin-secondary"
                                onClick={() => exportCatalogCsv(exportTargetRows, activeCatName || 'catalog')}
                                style={{ gap: '6px' }}
                                title={activeCatName ? `Export all products in ${activeCatName} to CSV` : 'Export visible/filtered products to CSV'}
                            >
                                <Download size={16} /> {activeCatName ? `Export ${activeCatName} (${exportTargetRows.length})` : `Export CSV (${exportTargetRows.length})`}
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
                    );
                }}
                columns={[
                    {
                        label: 'Product',
                        render: x => {
                            const catLabel = x.category?.name || categoryNameMap.get(String(x.category?._id || x.category));
                            return (
                                <div className="table-product">
                                    <img src={x.image || photoFallback} alt="" onError={(e) => { e.target.src = '/vww/branding/Vijay Woollen Works Apparel Solutions.png'; }} />
                                    <div>
                                        <strong>{x.name}</strong>
                                        <small>MOQ: {x.prepMinutes || 50} pcs{catLabel ? ` · ${catLabel}` : ''}</small>
                                    </div>
                                </div>
                            );
                        }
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

            {bulkEditState && (
                <BulkEditProductsModal
                    selectedItems={bulkEditState.selectedItems}
                    categories={categories || []}
                    onClose={() => setBulkEditState(null)}
                    onApply={({ updates, rateAdjustment }) => {
                        const { selectedItems, allRows, setData, clearSelection } = bulkEditState;
                        const targetIds = new Set(selectedItems.map(x => String(x._id)));
                        const previousSnapshot = allRows;
                        const adjustVal = (current, mode, amount) => {
                            const base = Number(current) || 0;
                            const next = mode === 'percent' ? base * (1 + amount / 100) : base + amount;
                            return Math.max(0, Math.round(next * 100) / 100);
                        };

                        setData(prevRows => {
                            const nextRows = prevRows.map(row => {
                                if (!targetIds.has(String(row._id))) return row;
                                const next = { ...row, ...updates };
                                if (rateAdjustment && rateAdjustment.amount !== 0) {
                                    const { mode, amount } = rateAdjustment;
                                    if (updates.sizeRates === undefined && Array.isArray(row.sizeRates) && row.sizeRates.length > 0) {
                                        const adjRates = row.sizeRates.map(r => ({ ...r, rate: adjustVal(r.rate, mode, amount) }));
                                        next.sizeRates = adjRates;
                                        if (updates.price === undefined) {
                                            next.price = Math.min(...adjRates.map(r => r.rate));
                                        }
                                    } else if (updates.price === undefined) {
                                        next.price = adjustVal(row.price, mode, amount);
                                    }
                                }
                                return next;
                            });
                            setCachedFetch('/admin/menu', nextRows);
                            return nextRows;
                        });

                        const idsList = [...targetIds];
                        clearSelection();
                        setBulkEditState(null);

                        queueBufferedWrite({
                            key: `PATCH:/admin/menu/bulk:${Date.now()}`,
                            method: 'PATCH',
                            url: '/admin/menu/bulk',
                            payload: {
                                ids: idsList,
                                updates,
                                ...(rateAdjustment ? { rateAdjustment } : {})
                            },
                            label: `Bulk update ${idsList.length} product(s)`,
                            onSynced: (res) => {
                                clearFetchCache('/products');
                                clearFetchCache('/categories');
                                clearFetchCache('/showcase');
                                const serverDocs = Array.isArray(res?.data) ? res.data : [];
                                if (serverDocs.length > 0) {
                                    const byId = new Map(serverDocs.map(d => [String(d._id), d]));
                                    setData(prevRows => {
                                        const nextRows = prevRows.map(r => byId.get(String(r._id)) || r);
                                        setCachedFetch('/admin/menu', nextRows);
                                        return nextRows;
                                    });
                                }
                            },
                            onError: () => {
                                if (Array.isArray(previousSnapshot) && previousSnapshot.length > 0) {
                                    setData(previousSnapshot);
                                    setCachedFetch('/admin/menu', previousSnapshot);
                                }
                            }
                        });

                        toast.success(`Updated ${idsList.length} product(s) locally — auto-syncing to server in 20s`);
                    }}
                />
            )}

            <SettingsOtpModal
                isOpen={Boolean(pendingGlobalPricing)}
                actionSummary={pendingGlobalPricing?.summary}
                onClose={() => setPendingGlobalPricing(null)}
                onVerified={handleGlobalPricingOtpVerified}
            />
        </>
    );
}
