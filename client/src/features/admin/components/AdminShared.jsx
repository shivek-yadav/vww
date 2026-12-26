import { useState, useEffect } from 'react';
import { LayoutDashboard, Package, Tags, ClipboardCheck, ShoppingBag, Users, Images, FileText, MessageSquare, BarChart3, Settings, X, Plus, Pencil, Trash2, Save, Upload, Search, HelpCircle, Star, Activity, Tag as TagIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { Loading, Empty, ErrorState, useFetch } from '../../../components/UI';
import { queueBufferedWrite } from '../../../utils/syncQueue';
import { clearFetchCache, setCachedFetch } from '../../../utils/fetchCache';
export const text = (key, label, required = false, other = {}) => ({ key, label, type: 'text', required, ...other });
export const boolean = (key, label) => ({ key, label, type: 'boolean' });
export const navGroups = [
    { heading: 'OVERVIEW', items: [['', 'Dashboard', LayoutDashboard]] },
    { heading: 'CLIENTS & CRM', items: [['inquiries', 'Client Inquiries & CRM', MessageSquare], ['orders', 'Wholesale Orders', ShoppingBag], ['bookings', 'Sample Requests & Quotes', ClipboardCheck], ['customers', 'Client Directory', Users], ['coupons', 'Coupons & Promo Codes', TagIcon]] },
    { heading: 'PRODUCTS & CATALOG', items: [['menu', 'Product Catalog', Package], ['categories', 'Uniform Categories', Tags]] },
    { heading: 'SHOWCASE & CMS', items: [['gallery', 'Showcase Gallery', Images], ['content', 'Page Content', FileText], ['faqs', 'Wholesale FAQs', HelpCircle], ['testimonials', 'Client Testimonials', Star]] },
    { heading: 'FACTORY OPERATIONS', items: [['reports', 'Reports & Analytics', BarChart3], ['activity', 'Activity Log', Activity], ['settings', 'Factory Settings', Settings]] }
];
export const safeDate = (x) => x ? new Date(x).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
export function AdminHeading({ title, subtitle, action }) { return <div className="admin-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>; }
export function Card({ children, title, action }) { return <section className="admin-card"><div className="admin-card-head"><h3>{title}</h3>{action}</div>{children}</section>; }
export function IconButton({ icon: Icon, label, onClick, danger = false }) { return <button className={`table-action ${danger ? 'danger' : ''}`} onClick={onClick} title={label} type="button"><Icon size={17}/></button>; }
export function AdminTable({
    columns,
    rows,
    empty = 'No records available',
    selectable = false,
    selectedIds = [],
    onToggleRow,
    onToggleAll
}) {
    const selectedSet = new Set((selectedIds || []).map(String));
    const visibleIds = rows.map(r => String(r._id || r.id || '')).filter(Boolean);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedSet.has(id));
    const someVisibleSelected = visibleIds.some(id => selectedSet.has(id)) && !allVisibleSelected;

    return (
        <div className="table-scroll">
            <table className="admin-table">
                <thead>
                    <tr>
                        {selectable && (
                            <th style={{ width: '42px', textAlign: 'center' }}>
                                <input
                                    type="checkbox"
                                    aria-label="Select all visible items"
                                    checked={allVisibleSelected}
                                    ref={(el) => { if (el) el.indeterminate = someVisibleSelected; }}
                                    onChange={() => onToggleAll?.(visibleIds, allVisibleSelected)}
                                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#1e3a8a' }}
                                />
                            </th>
                        )}
                        {columns.map(c => <th key={c.key || c.label}>{c.label}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.length ? rows.map((row, index) => {
                        const rowId = String(row._id || row.id || '');
                        const isSelected = selectable && rowId && selectedSet.has(rowId);
                        return (
                            <tr
                                key={rowId || index}
                                style={isSelected ? { background: '#eff6ff' } : undefined}
                            >
                                {selectable && (
                                    <td style={{ textAlign: 'center' }}>
                                        <input
                                            type="checkbox"
                                            aria-label={`Select ${row.name || row.title || 'item'}`}
                                            checked={isSelected}
                                            onChange={() => rowId && onToggleRow?.(rowId)}
                                            style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#1e3a8a' }}
                                        />
                                    </td>
                                )}
                                {columns.map(c => <td key={c.key || c.label}>{c.render ? c.render(row) : String(row[c.key] ?? '—')}</td>)}
                            </tr>
                        );
                    }) : (
                        <tr>
                            <td colSpan={columns.length + (selectable ? 1 : 0)} className="no-results">{empty}</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export function AdminCrud({
    title,
    subtitle,
    endpoint,
    fields,
    columns,
    defaults = {},
    prepare = (v) => v,
    headingLabel,
    extraActions,
    selectable = false,
    customFilter = null,
    renderFilterControls = null,
    renderBulkBar = null
}) {
    const { data, loading, error, reload, setData } = useFetch(`/admin/${endpoint}`), [editing, setEditing] = useState(null), [form, setForm] = useState(null), [busy, setBusy] = useState(false), [search, setSearch] = useState(''), [selectedIds, setSelectedIds] = useState([]);
    const filtered = data.filter(x => {
        if (typeof customFilter === 'function' && !customFilter(x)) return false;
        return JSON.stringify(x).toLowerCase().includes(search.toLowerCase());
    });
    const toggleRow = (id) => {
        const key = String(id);
        setSelectedIds(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]);
    };
    const toggleAllVisible = (visibleIds, allSelected) => {
        const visSet = new Set(visibleIds.map(String));
        setSelectedIds(prev => {
            if (allSelected) return prev.filter(id => !visSet.has(String(id)));
            const next = new Set(prev.map(String));
            visibleIds.forEach(id => next.add(String(id)));
            return [...next];
        });
    };
    const clearSelection = () => setSelectedIds([]);
    const selectedItems = data.filter(x => selectedIds.includes(String(x._id || x.id)));
    const open = (record) => { setEditing(record || null); setForm(record ? Object.fromEntries(fields.map(f => [f.key, record[f.key] ?? (f.type === 'boolean' ? false : '')])) : { ...Object.fromEntries(fields.map(f => [f.key, f.type === 'boolean' ? false : ''])), ...defaults }); };
    const save = async (e) => {
        e.preventDefault();
        const d = prepare({ ...form });
        if (editing) {
            const targetId = editing._id;
            const prevRows = data;
            setData(rows => {
                const updated = rows.map(row => String(row._id) === String(targetId) ? { ...row, ...d } : row);
                setCachedFetch(`/admin/${endpoint}`, updated);
                return updated;
            });
            setForm(null);
            queueBufferedWrite({
                key: `PATCH:/admin/${endpoint}/${targetId}`,
                method: 'PATCH',
                url: `/admin/${endpoint}/${targetId}`,
                payload: d,
                label: `Edit ${headingLabel || endpoint}`,
                onSynced: (res) => {
                    clearFetchCache('/products');
                    clearFetchCache('/categories');
                    clearFetchCache('/showcase');
                    if (res?.data?._id) {
                        setData(rows => {
                            const next = rows.map(r => String(r._id) === String(res.data._id) ? res.data : r);
                            setCachedFetch(`/admin/${endpoint}`, next);
                            return next;
                        });
                    }
                },
                onError: () => {
                    setData(prevRows);
                    setCachedFetch(`/admin/${endpoint}`, prevRows);
                }
            });
            toast.success('Saved locally — auto-syncing in 20s');
            return;
        }
        setBusy(true);
        try {
            const res = await api.post(`/admin/${endpoint}`, d);
            const created = res.data?.data;
            clearFetchCache('/products');
            clearFetchCache('/categories');
            clearFetchCache('/showcase');
            if (created) {
                setData(rows => {
                    const next = [created, ...rows];
                    setCachedFetch(`/admin/${endpoint}`, next);
                    return next;
                });
            } else {
                reload();
            }
            toast.success('Added successfully');
            setForm(null);
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    };
    const remove = async (x) => {
        if (!window.confirm(`Delete ${x.name || x.title || x.question || 'this record'}?`))
            return;
        const targetId = x._id;
        const prevRows = data;
        // Optimistically remove ONLY this item cleanly without reloading the whole page
        setData(rows => {
            const next = rows.filter(r => String(r._id) !== String(targetId));
            setCachedFetch(`/admin/${endpoint}`, next);
            return next;
        });
        setSelectedIds(prev => prev.filter(id => String(id) !== String(targetId)));
        queueBufferedWrite({
            key: `DELETE:/admin/${endpoint}/${targetId}`,
            method: 'DELETE',
            url: `/admin/${endpoint}/${targetId}`,
            payload: {},
            label: `Delete ${x.name || x.title || headingLabel || 'item'}`,
            onSynced: () => {
                clearFetchCache('/products');
                clearFetchCache('/categories');
                clearFetchCache('/showcase');
            },
            onError: () => {
                // Roll back only this item if server rejects deletion (e.g., item in existing orders)
                setData(prevRows);
                setCachedFetch(`/admin/${endpoint}`, prevRows);
            }
        });
        toast.success('Removed — auto-syncing to server in 20s');
    };
    return (
        <>
            <AdminHeading
                title={title}
                subtitle={subtitle}
                action={
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                        {typeof extraActions === 'function' ? extraActions({ reload, rows: data, filteredRows: filtered, setData, selectedIds, clearSelection }) : extraActions}
                        <button className="admin-primary" onClick={() => open(null)}><Plus size={18}/> Add {headingLabel || 'New'}</button>
                    </div>
                }
            />
            <Card
                title={`${title} (${filtered.length})`}
                action={
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                        {typeof renderFilterControls === 'function' ? renderFilterControls({ rows: data, filtered, toggleAllVisible, clearSelection }) : null}
                        <label className="admin-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records..."/></label>
                    </div>
                }
            >
                {selectable && typeof renderBulkBar === 'function' && selectedItems.length > 0 && (
                    renderBulkBar({
                        selectedIds,
                        selectedItems,
                        filteredItems: filtered,
                        allRows: data,
                        setData,
                        reload,
                        clearSelection,
                        selectFiltered: () => toggleAllVisible(filtered.map(r => String(r._id || r.id)), false)
                    })
                )}
                {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : (
                    <AdminTable
                        rows={filtered}
                        selectable={selectable}
                        selectedIds={selectedIds}
                        onToggleRow={toggleRow}
                        onToggleAll={toggleAllVisible}
                        columns={[...columns, { label: 'Actions', render: x => <div className="table-actions"><IconButton icon={Pencil} label="Edit" onClick={() => open(x)}/><IconButton icon={Trash2} label="Delete" danger onClick={() => remove(x)}/></div> }]}
                        empty="No records yet. Create your first one."
                    />
                )}
            </Card>
            {form && <Modal title={editing ? `Edit ${headingLabel || 'Record'}` : `Add ${headingLabel || 'Record'}`} onClose={() => setForm(null)}><form className="form-stack" onSubmit={save}>{fields.map(f => <Field key={f.key} field={f} value={form[f.key]} onChange={v => setForm(x => ({ ...x, [f.key]: v }))} onUpload={fileId => setForm(x => ({ ...x, imageFileId: fileId }))}/>)}<div className="modal-actions"><button type="button" className="admin-secondary" onClick={() => setForm(null)}>Cancel</button><button disabled={busy} className="admin-primary" type="submit"><Save size={17}/> {busy ? 'Saving...' : 'Save Changes'}</button></div></form></Modal>}
        </>
    );
}
export function Modal({ title, children, onClose, wide = false }) {
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    return <div className="modal-overlay" onMouseDown={e => {
            if (e.target === e.currentTarget)
                onClose();
        }}><div className="admin-modal" style={wide ? { width: 'min(980px, 100%)' } : undefined} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><h2>{title}</h2><button onClick={onClose} aria-label="Close"><X size={21}/></button></div>{children}</div></div>;
}
export function Field({ field: f, value, onChange, onUpload }) {
    if (f.type === 'boolean')
        return <label className="admin-checkbox"><input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)}/>{f.label}</label>;
    if (f.type === 'select')
        return <label>{f.label}{f.required && ' *'}<select required={f.required} value={value || ''} onChange={e => onChange(e.target.value)}><option value="">Choose an option</option>{(f.options || []).map(x => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>;
    if (f.type === 'image')
        return <ImageField label={f.label} value={value} onChange={onChange} onUpload={onUpload}/>;
    if (f.type === 'textarea')
        return <label>{f.label}{f.required && ' *'}<textarea rows={f.rows || 4} value={value || ''} required={f.required} onChange={e => onChange(e.target.value)}/></label>;
    if (f.type === 'sizeRates')
        return <SizeRatesField label={f.label} value={value} onChange={onChange} />;
    return <label>{f.label}{f.required && ' *'}<input required={f.required} type={f.type === 'number' ? 'number' : f.type === 'email' ? 'email' : 'text'} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined} value={value ?? ''} onChange={e => onChange(f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}/></label>;
}

const SCHOOL_SIZE_SCALE = [
    { size: 'Size 20', chest: 'Chest 24"' },
    { size: 'Size 22', chest: 'Chest 26"' },
    { size: 'Size 24', chest: 'Chest 28"' },
    { size: 'Size 26', chest: 'Chest 30"' },
    { size: 'Size 28', chest: 'Chest 32"' },
    { size: 'Size 30', chest: 'Chest 34"' },
    { size: 'Size 32', chest: 'Chest 35"' },
    { size: 'Size 34', chest: 'Chest 36"' },
    { size: 'Size 36', chest: 'Chest 38"' },
    { size: 'Size 38', chest: 'Chest 40"' },
    { size: 'Size 40', chest: 'Chest 42"' },
    { size: 'Size 42', chest: 'Chest 44"' },
    { size: 'Size 44', chest: 'Chest 46"' }
];

const ADULT_SIZE_SCALE = [
    { size: 'S (36)', chest: 'Chest 36"' },
    { size: 'M (38)', chest: 'Chest 38"' },
    { size: 'L (40)', chest: 'Chest 40"' },
    { size: 'XL (42)', chest: 'Chest 42"' },
    { size: 'XXL (44)', chest: 'Chest 44"' },
    { size: '3XL (46)', chest: 'Chest 46"' }
];

export function SizeRatesField({ label, value, onChange }) {
    const rows = Array.isArray(value) ? value : [];
    const [calcMode, setCalcMode] = useState('generate'); // 'generate' | 'adjust'
    const [scale, setScale] = useState('numeric'); // 'numeric' | 'alpha'
    const [fromIdx, setFromIdx] = useState(0);
    const [toIdx, setToIdx] = useState(8); // Size 20 -> Size 36
    const [startRate, setStartRate] = useState(140);
    const [stepAmount, setStepAmount] = useState(20);

    // Adjust existing rows range state
    const [adjFromIdx, setAdjFromIdx] = useState(0);
    const [adjToIdx, setAdjToIdx] = useState(0);
    const [adjAmount, setAdjAmount] = useState(20);
    const [adjType, setAdjType] = useState('progressive'); // 'progressive' | 'flat'

    const activeScale = scale === 'alpha' ? ADULT_SIZE_SCALE : SCHOOL_SIZE_SCALE;
    const safeFrom = Math.min(fromIdx, activeScale.length - 1);
    const safeTo = Math.min(toIdx, activeScale.length - 1);
    const lo = Math.min(safeFrom, safeTo);
    const hi = Math.max(safeFrom, safeTo);

    const safeAdjLo = Math.min(adjFromIdx, adjToIdx, Math.max(0, rows.length - 1));
    const safeAdjHi = Math.min(Math.max(adjFromIdx, adjToIdx), Math.max(0, rows.length - 1));

    const updateRow = (idx, patch) => {
        onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    };
    const addRow = (size = '', rate = '', chest = '') => {
        onChange([...rows, { size, rate, chest }]);
    };
    const removeRow = (idx) => {
        onChange(rows.filter((_, i) => i !== idx));
    };

    const switchScale = (nextScale) => {
        setScale(nextScale);
        setFromIdx(0);
        setToIdx(nextScale === 'alpha' ? 4 : 8);
    };

    const buildRangeRows = () => {
        const base = Number(startRate);
        const step = Number(stepAmount);
        if (!Number.isFinite(base) || base < 0 || !Number.isFinite(step)) {
            toast.error('Enter valid Starting Rate and Step ₹');
            return null;
        }
        const generated = [];
        for (let i = lo; i <= hi; i++) {
            const item = activeScale[i];
            const calcRate = Math.max(0, Math.round((base + (i - lo) * step) * 100) / 100);
            generated.push({ size: item.size, rate: calcRate, chest: item.chest });
        }
        return generated;
    };

    const handleApplyRange = (merge = true) => {
        const generated = buildRangeRows();
        if (!generated) return;
        if (!merge || rows.length === 0) {
            onChange(generated);
            toast.success(`Set ${generated.length} size rates (${generated[0].size} ₹${generated[0].rate} → ${generated[generated.length - 1].size} ₹${generated[generated.length - 1].rate})`);
            return;
        }
        const bySize = new Map(rows.map(r => [String(r.size || '').trim().toLowerCase(), r]));
        const next = [...rows];
        for (const g of generated) {
            const key = g.size.toLowerCase();
            if (bySize.has(key)) {
                const idx = next.findIndex(r => String(r.size || '').trim().toLowerCase() === key);
                if (idx >= 0) next[idx] = g;
            } else {
                next.push(g);
            }
        }
        onChange(next);
        toast.success(`Merged ${generated.length} sizes (${generated[0].size} → ${generated[generated.length - 1].size})`);
    };

    const handleAdjustExistingRange = () => {
        if (rows.length === 0) {
            toast.error('Add sizes first before adjusting existing rows');
            return;
        }
        const amt = Number(adjAmount);
        if (!Number.isFinite(amt)) {
            toast.error('Enter a valid ₹ adjustment amount');
            return;
        }
        const next = rows.map((row, idx) => {
            if (idx < safeAdjLo || idx > safeAdjHi) return row;
            const current = Number(row.rate) || 0;
            const multiplier = adjType === 'progressive' ? (idx - safeAdjLo + 1) : 1;
            const nextRate = Math.max(0, Math.round((current + amt * multiplier) * 100) / 100);
            return { ...row, rate: nextRate };
        });
        onChange(next);
        toast.success(
            adjType === 'progressive'
                ? `Stepped ${amt >= 0 ? `+₹${amt}` : `-₹${Math.abs(amt)}`}/size from ${rows[safeAdjLo].size} to ${rows[safeAdjHi].size}`
                : `Adjusted ${amt >= 0 ? `+₹${amt}` : `-₹${Math.abs(amt)}`} flat on ${rows[safeAdjLo].size}–${rows[safeAdjHi].size}`
        );
    };

    const previewBase = Number(startRate) || 0;
    const previewStep = Number(stepAmount) || 0;
    const previewLastRate = Math.max(0, Math.round((previewBase + (hi - lo) * previewStep) * 100) / 100);

    return (
        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <strong style={{ fontSize: '12.5px', color: '#0f172a' }}>{label}</strong>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button type="button" className="admin-outline-small" onClick={() => addRow('', '', '')}>
                        <Plus size={12} /> Add Single Row
                    </button>
                    {rows.length > 0 && (
                        <button type="button" className="admin-outline-small" onClick={() => onChange([])}>
                            Clear All
                        </button>
                    )}
                </div>
            </div>

            {/* PER-SIZE RATE STEPPER & RANGE CALCULATOR */}
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#1e3a8a' }}>
                        Per-Size Rate Calculator (Auto Step ₹ / Range)
                    </span>
                    <div style={{ display: 'inline-flex', background: '#dbeafe', padding: '2px', borderRadius: '6px' }}>
                        <button
                            type="button"
                            onClick={() => setCalcMode('generate')}
                            style={{ border: 'none', borderRadius: '5px', padding: '4px 9px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', background: calcMode === 'generate' ? '#1e3a8a' : 'transparent', color: calcMode === 'generate' ? '#ffffff' : '#1e3a8a' }}
                        >
                            Generate Range
                        </button>
                        {rows.length > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    setCalcMode('adjust');
                                    setAdjFromIdx(0);
                                    setAdjToIdx(rows.length - 1);
                                }}
                                style={{ border: 'none', borderRadius: '5px', padding: '4px 9px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', background: calcMode === 'adjust' ? '#1e3a8a' : 'transparent', color: calcMode === 'adjust' ? '#ffffff' : '#1e3a8a' }}
                            >
                                + Increase Existing ({rows.length})
                            </button>
                        )}
                    </div>
                </div>

                {calcMode === 'generate' ? (
                    <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 125px), 1fr))', gap: '8px', marginBottom: '8px' }}>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                Size Type
                                <select value={scale} onChange={e => switchScale(e.target.value)} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px' }}>
                                    <option value="numeric">School (20–44)</option>
                                    <option value="alpha">Adult (S–3XL)</option>
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                From Size
                                <select value={safeFrom} onChange={e => setFromIdx(Number(e.target.value))} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px' }}>
                                    {activeScale.map((s, i) => <option key={s.size} value={i}>{s.size}</option>)}
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                To Size
                                <select value={safeTo} onChange={e => setToIdx(Number(e.target.value))} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px' }}>
                                    {activeScale.map((s, i) => <option key={s.size} value={i}>{s.size}</option>)}
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                Starting Rate (₹)
                                <input type="number" min="0" step="any" value={startRate} onChange={e => setStartRate(e.target.value)} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px', fontWeight: '700' }} />
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                + Increase / Size (₹)
                                <input type="number" step="any" value={stepAmount} onChange={e => setStepAmount(e.target.value)} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px', fontWeight: '700' }} />
                            </label>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '11px', color: '#475569', fontWeight: '700' }}>Quick Step:</span>
                                {[10, 15, 20, 25, 30].map(amt => (
                                    <button key={amt} type="button" onClick={() => setStepAmount(amt)} style={{ background: Number(stepAmount) === amt ? '#1e3a8a' : '#ffffff', color: Number(stepAmount) === amt ? '#ffffff' : '#1e3a8a', border: '1px solid #93c5fd', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>
                                        +₹{amt}
                                    </button>
                                ))}
                                <small style={{ color: '#1e3a8a', fontSize: '11px', marginLeft: '4px', fontWeight: '600' }}>
                                    ({activeScale[lo].size} ₹{previewBase} → {activeScale[hi].size} ₹{previewLastRate})
                                </small>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {rows.length > 0 && (
                                    <button type="button" className="admin-outline-small" onClick={() => handleApplyRange(false)}>
                                        Replace All
                                    </button>
                                )}
                                <button type="button" className="admin-primary-small" onClick={() => handleApplyRange(true)}>
                                    {rows.length > 0 ? 'Add / Update Range' : 'Generate Sizes'}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 135px), 1fr))', gap: '8px', marginBottom: '8px' }}>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                From Size
                                <select value={safeAdjLo} onChange={e => setAdjFromIdx(Number(e.target.value))} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px' }}>
                                    {rows.map((r, i) => <option key={`${r.size}-${i}`} value={i}>{r.size || `Row ${i + 1}`} (₹{r.rate || 0})</option>)}
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                To Size
                                <select value={safeAdjHi} onChange={e => setAdjToIdx(Number(e.target.value))} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px' }}>
                                    {rows.map((r, i) => <option key={`${r.size}-${i}`} value={i}>{r.size || `Row ${i + 1}`} (₹{r.rate || 0})</option>)}
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                Increase Mode
                                <select value={adjType} onChange={e => setAdjType(e.target.value)} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px' }}>
                                    <option value="progressive">+₹ Per Size (+1×, +2×, +3×...)</option>
                                    <option value="flat">Flat +₹ Same on Each Size</option>
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', fontWeight: '700', color: '#334155' }}>
                                Amount (₹)
                                <input type="number" step="any" value={adjAmount} onChange={e => setAdjAmount(e.target.value)} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px', fontWeight: '700' }} />
                            </label>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '11px', color: '#475569', fontWeight: '700' }}>Quick:</span>
                                {[10, 20, 30, 50, -10].map(amt => (
                                    <button key={amt} type="button" onClick={() => setAdjAmount(amt)} style={{ background: Number(adjAmount) === amt ? '#1e3a8a' : '#ffffff', color: Number(adjAmount) === amt ? '#ffffff' : '#1e3a8a', border: '1px solid #93c5fd', borderRadius: '4px', padding: '2px 7px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>
                                        {amt >= 0 ? `+₹${amt}` : `-₹${Math.abs(amt)}`}
                                    </button>
                                ))}
                            </div>
                            <button type="button" className="admin-primary-small" onClick={handleAdjustExistingRange}>
                                Apply to Range ({rows[safeAdjLo]?.size || ''} → {rows[safeAdjHi]?.size || ''})
                            </button>
                        </div>
                    </>
                )}
            </div>

            {rows.length === 0 ? (
                <small style={{ color: '#64748b', fontSize: '11.5px', display: 'block' }}>
                    Use the calculator above (e.g., Size 20 → Size 36, Starting ₹140, +₹20 per size) or click "+ Add Single Row".
                </small>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {rows.map((row, idx) => (
                        <div key={idx} style={{ display: 'grid', gridTemplateColumns: 'minmax(90px, 1.1fr) minmax(80px, 0.9fr) minmax(90px, 1fr) auto', gap: '8px', alignItems: 'center' }}>
                            <input
                                type="text"
                                required
                                placeholder="Size (e.g. Size 24)"
                                value={row.size ?? ''}
                                onChange={e => updateRow(idx, { size: e.target.value })}
                                style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#ffffff' }}
                            />
                            <input
                                type="number"
                                required
                                min="0"
                                step="any"
                                placeholder="Rate ₹"
                                value={row.rate ?? ''}
                                onChange={e => updateRow(idx, { rate: e.target.value === '' ? '' : Number(e.target.value) })}
                                style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12.5px', background: '#ffffff', fontWeight: '700' }}
                            />
                            <input
                                type="text"
                                placeholder="Note / Chest (opt)"
                                value={row.chest ?? ''}
                                onChange={e => updateRow(idx, { chest: e.target.value })}
                                style={{ padding: '7px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '12px', background: '#ffffff' }}
                            />
                            <button
                                type="button"
                                onClick={() => removeRow(idx)}
                                aria-label="Remove size row"
                                style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', padding: '7px 9px', cursor: 'pointer' }}
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
export function ImageField({ label, value, onChange, onUpload }) {
    const [busy, setBusy] = useState(false);
    const upload = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        setBusy(true);
        try {
            const body = new FormData();
            body.append('image', file);
            const r = await api.post('/admin/upload', body);
            onChange(r.data.data.url);
            onUpload?.(r.data.data.fileId);
            toast.success('Image uploaded');
        }
        catch (e) {
            toast.error(e.message);
        }
        finally {
            setBusy(false);
        }
    };
    return <div className="image-control"><span>{label}</span><div className="image-field">{value && <img src={value} alt="Current upload"/>}<input type="url" placeholder="ImageKit URL or any https:// image URL" value={value || ''} onChange={e => onChange(e.target.value)}/><label className="upload-trigger"><Upload size={17}/> {busy ? 'Uploading...' : 'Upload to ImageKit'}<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden onChange={upload}/></label></div></div>;
}
