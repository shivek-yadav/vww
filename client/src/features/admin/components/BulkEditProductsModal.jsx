import { useState, useMemo } from 'react';
import { Save, Layers, SlidersHorizontal, Copy, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal, SizeRatesField } from './AdminShared';
import { money } from '../../../api';

export function BulkEditProductsModal({ selectedItems = [], categories = [], onClose, onApply }) {
    // Section toggles — Size & Rates enabled by default since color variants share sizes/rates
    const [updateSizesMode, setUpdateSizesMode] = useState('replace'); // 'replace' | 'adjust' | 'none'
    const firstWithSizes = useMemo(
        () => selectedItems.find(item => Array.isArray(item.sizeRates) && item.sizeRates.length > 0),
        [selectedItems]
    );
    const [sizeRates, setSizeRates] = useState(() =>
        firstWithSizes ? firstWithSizes.sizeRates.map(r => ({ ...r })) : []
    );

    // Relative rate adjustment state (when mode === 'adjust')
    const [adjMode, setAdjMode] = useState('flat'); // 'flat' | 'percent'
    const [adjAmount, setAdjAmount] = useState(10);

    // Optional base pricing & manufacturing fields
    const [applyBasePrice, setApplyBasePrice] = useState(false);
    const [basePrice, setBasePrice] = useState(() => Number(selectedItems[0]?.price || 0));

    const [applyMrp, setApplyMrp] = useState(false);
    const [mrp, setMrp] = useState(0);

    const [applyDiscount, setApplyDiscount] = useState(false);
    const [discountPercent, setDiscountPercent] = useState(0);

    const [applyMoq, setApplyMoq] = useState(false);
    const [moq, setMoq] = useState(() => Number(selectedItems[0]?.prepMinutes || 50));

    const [applyCategory, setApplyCategory] = useState(false);
    const [categoryId, setCategoryId] = useState(() =>
        String(selectedItems[0]?.category?._id || selectedItems[0]?.category || categories[0]?._id || '')
    );

    const [applyAvailable, setApplyAvailable] = useState(false);
    const [available, setAvailable] = useState(true);

    const [applyPublished, setApplyPublished] = useState(false);
    const [published, setPublished] = useState(true);

    const [applyDescription, setApplyDescription] = useState(false);
    const [description, setDescription] = useState(() => String(selectedItems[0]?.description || ''));

    const itemsWithSizes = useMemo(
        () => selectedItems.filter(item => Array.isArray(item.sizeRates) && item.sizeRates.length > 0),
        [selectedItems]
    );

    const handleCopyFromItem = (itemId) => {
        const found = selectedItems.find(x => String(x._id) === String(itemId));
        if (!found) return;
        const copied = Array.isArray(found.sizeRates) ? found.sizeRates.map(r => ({ ...r })) : [];
        setSizeRates(copied);
        setUpdateSizesMode('replace');
        toast.success(`Loaded ${copied.length} size rate(s) from "${found.name}"`);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const updates = {};
        let rateAdjustment = null;

        if (updateSizesMode === 'replace') {
            const cleanRates = (Array.isArray(sizeRates) ? sizeRates : [])
                .filter(r => r && String(r.size || '').trim() && Number.isFinite(Number(r.rate)) && Number(r.rate) >= 0)
                .map(r => ({
                    size: String(r.size).trim(),
                    rate: Math.round(Number(r.rate) * 100) / 100,
                    chest: String(r.chest || '').trim()
                }));
            if (cleanRates.length === 0) {
                toast.error('Add at least 1 size & rate row, or switch Size & Rate update to "Keep Existing"');
                return;
            }
            updates.sizeRates = cleanRates;
            if (!applyBasePrice) {
                updates.price = Math.min(...cleanRates.map(r => r.rate));
            }
        } else if (updateSizesMode === 'adjust') {
            const amt = Number(adjAmount);
            if (!Number.isFinite(amt) || amt === 0) {
                toast.error('Enter a non-zero ₹ or % rate adjustment');
                return;
            }
            rateAdjustment = { mode: adjMode, amount: amt };
        }

        if (applyBasePrice) {
            const val = Number(basePrice);
            if (!Number.isFinite(val) || val < 0) {
                toast.error('Enter a valid non-negative Base Rate');
                return;
            }
            updates.price = Math.round(val * 100) / 100;
        }
        if (applyMrp) {
            const val = Number(mrp);
            if (!Number.isFinite(val) || val < 0) {
                toast.error('Enter a valid MRP');
                return;
            }
            updates.mrp = Math.round(val * 100) / 100;
        }
        if (applyDiscount) {
            const val = Number(discountPercent);
            if (!Number.isFinite(val) || val < 0 || val > 90) {
                toast.error('Discount % must be between 0 and 90');
                return;
            }
            updates.discountPercent = Math.round(val * 100) / 100;
        }
        if (applyMoq) {
            const val = Math.round(Number(moq));
            if (!Number.isFinite(val) || val < 1) {
                toast.error('MOQ must be at least 1 piece');
                return;
            }
            updates.prepMinutes = val;
        }
        if (applyCategory) {
            if (!categoryId) {
                toast.error('Choose a category');
                return;
            }
            updates.category = categoryId;
        }
        if (applyAvailable) updates.available = Boolean(available);
        if (applyPublished) updates.published = Boolean(published);
        if (applyDescription) {
            const trimmed = String(description || '').trim();
            if (trimmed.length < 2) {
                toast.error('Description must be at least 2 characters');
                return;
            }
            updates.description = trimmed;
        }

        if (Object.keys(updates).length === 0 && !rateAdjustment) {
            toast.error('Enable at least one section (Sizes, Rates, MOQ, Category, or Status) to update');
            return;
        }

        onApply({ updates, rateAdjustment });
    };

    const sectionCardStyle = (active) => ({
        background: active ? '#ffffff' : '#f8fafc',
        border: active ? '1.5px solid #93c5fd' : '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '12px 14px'
    });

    return (
        <Modal
            title={`Bulk Update ${selectedItems.length} Selected Product(s)`}
            onClose={onClose}
            wide
        >
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Selected Products Summary */}
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                        <strong style={{ fontSize: '13px', color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Layers size={15} /> {selectedItems.length} Selected Variant(s)
                        </strong>
                        <small style={{ color: '#475569', fontSize: '11.5px' }}>
                            Item names, images & URL slugs remain untouched
                        </small>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '84px', overflowY: 'auto' }}>
                        {selectedItems.map(item => (
                            <span
                                key={item._id}
                                style={{
                                    background: '#ffffff',
                                    border: '1px solid #bfdbfe',
                                    borderRadius: '999px',
                                    padding: '3px 10px',
                                    fontSize: '11.5px',
                                    color: '#0f172a',
                                    fontWeight: '600'
                                }}
                            >
                                {item.name} ({money(item.price)})
                            </span>
                        ))}
                    </div>
                </div>

                {/* SECTION 1: SIZE-WISE RATES & SIZES */}
                <div style={sectionCardStyle(updateSizesMode !== 'none')}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                        <strong style={{ fontSize: '13.5px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <SlidersHorizontal size={15} color="#1e3a8a" /> Sizes &amp; Size-Wise Rates
                        </strong>
                        <div style={{ display: 'inline-flex', background: '#e2e8f0', padding: '3px', borderRadius: '7px', flexWrap: 'wrap', gap: '2px' }}>
                            {[
                                { id: 'replace', label: 'Set Common Size Chart' },
                                { id: 'adjust', label: 'Adjust Existing Rates (±₹ / %)' },
                                { id: 'none', label: 'Keep Existing' }
                            ].map(tab => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setUpdateSizesMode(tab.id)}
                                    style={{
                                        border: 'none',
                                        borderRadius: '5px',
                                        padding: '5px 10px',
                                        fontSize: '11.5px',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        background: updateSizesMode === tab.id ? '#1e3a8a' : 'transparent',
                                        color: updateSizesMode === tab.id ? '#ffffff' : '#334155'
                                    }}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {updateSizesMode === 'replace' && (
                        <>
                            {itemsWithSizes.length > 0 && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                    <Copy size={14} color="#1e3a8a" />
                                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#334155' }}>Copy chart from a selected product:</span>
                                    <select
                                        defaultValue=""
                                        onChange={(e) => {
                                            if (e.target.value) handleCopyFromItem(e.target.value);
                                        }}
                                        style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', background: '#ffffff', maxWidth: '300px' }}
                                    >
                                        <option value="">Select product to load sizes...</option>
                                        {itemsWithSizes.map(it => (
                                            <option key={it._id} value={it._id}>
                                                {it.name} ({it.sizeRates.length} sizes)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <SizeRatesField
                                label="Common Size Chart & Rates (Applies to all selected products)"
                                value={sizeRates}
                                onChange={setSizeRates}
                            />
                            <small style={{ color: '#475569', fontSize: '11.5px', display: 'block', marginTop: '6px' }}>
                                Base wholesale price on each selected item will automatically update to the lowest rate in this size chart (unless Base Rate override below is checked).
                            </small>
                        </>
                    )}

                    {updateSizesMode === 'adjust' && (
                        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '12px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '10px', alignItems: 'end' }}>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                                    Adjustment Type
                                    <select
                                        value={adjMode}
                                        onChange={e => setAdjMode(e.target.value)}
                                        style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12.5px' }}
                                    >
                                        <option value="flat">Flat Amount (+₹ / -₹ on every size &amp; price)</option>
                                        <option value="percent">Percentage (+% / -% on every size &amp; price)</option>
                                    </select>
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '700', color: '#334155' }}>
                                    {adjMode === 'percent' ? 'Change (%)' : 'Change (₹)'}
                                    <input
                                        type="number"
                                        step="any"
                                        value={adjAmount}
                                        onChange={e => setAdjAmount(e.target.value)}
                                        style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '13px', fontWeight: '700' }}
                                    />
                                </label>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '10px' }}>
                                <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#475569' }}>Quick:</span>
                                {(adjMode === 'percent' ? [-10, -5, 5, 10, 15] : [-20, -10, 10, 20, 30, 50]).map(v => (
                                    <button
                                        key={v}
                                        type="button"
                                        className="admin-outline-small"
                                        onClick={() => setAdjAmount(v)}
                                    >
                                        {v >= 0 ? `+${adjMode === 'percent' ? `${v}%` : `₹${v}`}` : `${adjMode === 'percent' ? `${v}%` : `-₹${Math.abs(v)}`}`}
                                    </button>
                                ))}
                            </div>
                            <small style={{ color: '#1e3a8a', fontSize: '11.5px', display: 'block', marginTop: '8px' }}>
                                Keeps each selected item&apos;s own size list intact and adjusts every size rate (and base price) by {Number(adjAmount) >= 0 ? '+' : ''}{adjAmount || 0}{adjMode === 'percent' ? '%' : '₹'}.
                            </small>
                        </div>
                    )}

                    {updateSizesMode === 'none' && (
                        <small style={{ color: '#64748b', fontSize: '12px' }}>
                            Each selected product will keep its current sizes and size-wise rates.
                        </small>
                    )}
                </div>

                {/* SECTION 2: OPTIONAL COMMON SPECS & PRICING */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '10px' }}>
                    <div style={sectionCardStyle(applyBasePrice)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyBasePrice ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyBasePrice} onChange={e => setApplyBasePrice(e.target.checked)} />
                            <span>Override Base Rate (₹ / pc)</span>
                        </label>
                        {applyBasePrice && (
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={basePrice}
                                onChange={e => setBasePrice(e.target.value)}
                                placeholder="Starting wholesale rate ₹"
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                            />
                        )}
                    </div>

                    <div style={sectionCardStyle(applyMoq)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyMoq ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyMoq} onChange={e => setApplyMoq(e.target.checked)} />
                            <span>Update MOQ (Min Order Pcs)</span>
                        </label>
                        {applyMoq && (
                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={moq}
                                onChange={e => setMoq(e.target.value)}
                                placeholder="e.g. 50"
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                            />
                        )}
                    </div>

                    <div style={sectionCardStyle(applyMrp)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyMrp ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyMrp} onChange={e => setApplyMrp(e.target.checked)} />
                            <span>Update Crossed-Out MRP (₹)</span>
                        </label>
                        {applyMrp && (
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={mrp}
                                onChange={e => setMrp(e.target.value)}
                                placeholder="0 = use global MRP %"
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                            />
                        )}
                    </div>

                    <div style={sectionCardStyle(applyDiscount)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyDiscount ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyDiscount} onChange={e => setApplyDiscount(e.target.checked)} />
                            <span>Update Item Discount (%)</span>
                        </label>
                        {applyDiscount && (
                            <input
                                type="number"
                                min="0"
                                max="90"
                                step="0.5"
                                value={discountPercent}
                                onChange={e => setDiscountPercent(e.target.value)}
                                placeholder="0 = use global discount %"
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                            />
                        )}
                    </div>

                    <div style={sectionCardStyle(applyCategory)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyCategory ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyCategory} onChange={e => setApplyCategory(e.target.checked)} />
                            <span>Move to Category</span>
                        </label>
                        {applyCategory && (
                            <select
                                value={categoryId}
                                onChange={e => setCategoryId(e.target.value)}
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#ffffff' }}
                            >
                                {categories.map(c => (
                                    <option key={c._id} value={c._id}>{c.name}</option>
                                ))}
                            </select>
                        )}
                    </div>

                    <div style={sectionCardStyle(applyAvailable)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyAvailable ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyAvailable} onChange={e => setApplyAvailable(e.target.checked)} />
                            <span>Update Production Availability</span>
                        </label>
                        {applyAvailable && (
                            <select
                                value={available ? 'true' : 'false'}
                                onChange={e => setAvailable(e.target.value === 'true')}
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#ffffff' }}
                            >
                                <option value="true">Available / In Production</option>
                                <option value="false">Out of Stock / Paused</option>
                            </select>
                        )}
                    </div>

                    <div style={sectionCardStyle(applyPublished)}>
                        <label className="admin-checkbox" style={{ marginBottom: applyPublished ? '8px' : 0 }}>
                            <input type="checkbox" checked={applyPublished} onChange={e => setApplyPublished(e.target.checked)} />
                            <span>Update Storefront Visibility</span>
                        </label>
                        {applyPublished && (
                            <select
                                value={published ? 'true' : 'false'}
                                onChange={e => setPublished(e.target.value === 'true')}
                                style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#ffffff' }}
                            >
                                <option value="true">Published on Website</option>
                                <option value="false">Hidden from Catalog</option>
                            </select>
                        )}
                    </div>
                </div>

                {/* SECTION 3: OPTIONAL COMMON FABRIC / DESCRIPTION */}
                <div style={sectionCardStyle(applyDescription)}>
                    <label className="admin-checkbox" style={{ marginBottom: applyDescription ? '8px' : 0 }}>
                        <input type="checkbox" checked={applyDescription} onChange={e => setApplyDescription(e.target.checked)} />
                        <span>Update Common Fabric &amp; Product Description</span>
                    </label>
                    {applyDescription && (
                        <textarea
                            rows={3}
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="Common fabric quality, yarn count, stitching details for all selected variants..."
                            style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#ffffff' }}
                        />
                    )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fefce8', border: '1px solid #fde047', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#854d0e' }}>
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>Changes apply instantly on screen without reloading the page and auto-sync to the server within 20s.</span>
                </div>

                <div className="modal-actions">
                    <button type="button" className="admin-secondary" onClick={onClose}>Cancel</button>
                    <button type="submit" className="admin-primary">
                        <Save size={16} /> Apply to {selectedItems.length} Product(s)
                    </button>
                </div>
            </form>
        </Modal>
    );
}
