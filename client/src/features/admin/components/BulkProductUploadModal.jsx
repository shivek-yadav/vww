import { useState, useMemo } from 'react';
import {
    Upload, FileSpreadsheet, Download, Plus, Trash2, CheckCircle2,
    AlertCircle, Images, Sparkles, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { Modal } from './AdminShared';

function parseDelimitedRow(line, delimiter) {
    const out = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === delimiter && !inQuotes) {
            out.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    out.push(current.trim());
    return out;
}

function normalizeHeader(h) {
    const key = String(h || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const map = {
        srno: 'srNo',
        sr: 'srNo',
        sno: 'srNo',
        serialno: 'srNo',
        numbering: 'srNo',
        name: 'name',
        productname: 'name',
        title: 'title',
        item: 'name',
        category: 'category',
        categoryname: 'category',
        categoryid: 'category',
        price: 'price',
        rate: 'price',
        wholesalerate: 'price',
        mrp: 'mrp',
        discountpercent: 'discountPercent',
        discount: 'discountPercent',
        sizerates: 'sizeRates',
        sizes: 'sizeRates',
        description: 'description',
        desc: 'description',
        fabric: 'description',
        details: 'description',
        moq: 'prepMinutes',
        minorder: 'prepMinutes',
        minimumorder: 'prepMinutes',
        prepminutes: 'prepMinutes',
        image: 'image',
        imageurl: 'image',
        photo: 'image',
        img: 'image',
        slug: 'slug',
        available: 'available',
        instock: 'available',
        published: 'published',
        visible: 'published',
        featured: 'featured',
        popular: 'popular',
        bestseller: 'popular'
    };
    return map[key] || key;
}

function parseBoolCell(val, fallback) {
    if (typeof val === 'boolean') return val;
    const s = String(val ?? '').trim().toLowerCase();
    if (!s) return fallback;
    if (['true', '1', 'yes', 'y', 'active', 'on'].includes(s)) return true;
    if (['false', '0', 'no', 'n', 'inactive', 'off'].includes(s)) return false;
    return fallback;
}

function parseBulkText(rawText) {
    const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
    if (!text) return [];

    // Try JSON array first if it starts with '['
    if (text.startsWith('[')) {
        const arr = JSON.parse(text);
        if (!Array.isArray(arr)) throw new Error('JSON must be an array of product objects');
        return arr.map(obj => ({
            name: String(obj.name || obj.title || '').trim(),
            title: String(obj.title || obj.name || '').trim(),
            category: String(obj.category || obj.categoryName || obj.categoryId || '').trim(),
            price: obj.price ?? '',
            mrp: obj.mrp ?? 0,
            discountPercent: obj.discountPercent ?? 0,
            sizeRates: obj.sizeRates ?? '',
            prepMinutes: obj.prepMinutes ?? obj.moq ?? 50,
            description: String(obj.description || '').trim(),
            image: String(obj.image || obj.imageUrl || '').trim(),
            slug: String(obj.slug || '').trim(),
            available: parseBoolCell(obj.available, true),
            published: parseBoolCell(obj.published, true),
            featured: parseBoolCell(obj.featured, false),
            popular: parseBoolCell(obj.popular, false)
        }));
    }

    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) {
        throw new Error('Please include a header row and at least one product row.');
    }

    // Detect delimiter: tab (from Excel/Sheets paste) vs comma
    const headerLine = lines[0];
    const tabCount = (headerLine.match(/\t/g) || []).length;
    const commaCount = (headerLine.match(/,/g) || []).length;
    const delimiter = tabCount >= commaCount && tabCount > 0 ? '\t' : ',';

    const headers = parseDelimitedRow(headerLine, delimiter).map(normalizeHeader);
    if (!headers.includes('name') && !headers.includes('title')) {
        throw new Error('Header row must contain a "name" (or "title" / "Product Name") column.');
    }

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const cells = parseDelimitedRow(lines[i], delimiter);
        if (cells.every(c => !c)) continue;

        const row = {
            name: '',
            title: '',
            category: '',
            price: '',
            mrp: 0,
            discountPercent: 0,
            sizeRates: '',
            prepMinutes: 50,
            description: '',
            image: '',
            slug: '',
            available: true,
            published: true,
            featured: false,
            popular: false
        };

        headers.forEach((h, idx) => {
            if (!h || h === 'srNo' || idx >= cells.length) return;
            const val = cells[idx];
            if (['available', 'published', 'featured', 'popular'].includes(h)) {
                row[h] = parseBoolCell(val, row[h]);
            } else if (h === 'prepMinutes') {
                const n = Number(String(val).replace(/[^0-9]/g, ''));
                row.prepMinutes = Number.isFinite(n) && n > 0 ? n : 50;
            } else if (['price', 'mrp', 'discountPercent'].includes(h)) {
                const cleaned = String(val).replace(/[^0-9.]/g, '');
                row[h] = cleaned === '' ? (h === 'price' ? '' : 0) : Number(cleaned);
            } else {
                row[h] = val;
            }
        });

        if (!row.name && row.title) {
            row.name = row.title;
        }
        rows.push(row);
    }

    return rows;
}

export function BulkProductUploadModal({ categories = [], onClose, onSuccess }) {
    const [tab, setTab] = useState('csv'); // 'csv' | 'photos'
    const [rawText, setRawText] = useState('');
    const [rows, setRows] = useState([]);
    const [defaultCategoryId, setDefaultCategoryId] = useState(categories[0]?._id || '');
    const [mode, setMode] = useState('upsert');
    const [busy, setBusy] = useState(false);
    const [uploadingPhotos, setUploadingPhotos] = useState(false);
    const [photoProgress, setPhotoProgress] = useState('');
    const [resultReport, setResultReport] = useState(null);

    const catLookup = useMemo(() => {
        const map = new Map();
        for (const c of categories) {
            map.set(String(c._id), c);
            if (c.slug) map.set(c.slug.toLowerCase(), c);
            if (c.name) map.set(c.name.toLowerCase(), c);
        }
        return map;
    }, [categories]);

    const matchCategoryId = (rawCat) => {
        const key = String(rawCat || '').trim();
        if (key) {
            const direct = catLookup.get(key) || catLookup.get(key.toLowerCase());
            if (direct) return direct._id;
        }
        return defaultCategoryId || '';
    };

    const handleDownloadTemplate = () => {
        const sampleCat1 = categories[0]?.name || 'School Uniforms and Sweaters';
        const sampleCat2 = categories[1]?.name || sampleCat1;
        const csvLines = [
            'name,category,price,moq,description,image,available,published,featured,popular',
            `"Navy Blue School V-Neck Sweater","${sampleCat1}",425,50,"100% pure acrylic anti-pilling school sweater with double rib neck and custom chest monogram support.","/vww/sweaters/Navy Blue School Sweater.png",true,true,true,true`,
            `"Maroon Academy Zip Cardigan","${sampleCat2}",495,50,"Heavyweight winter knitwear cardigan with full YKK zipper and side pockets.","",true,true,false,false`
        ].join('\r\n');

        const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'vww_products_template.csv';
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Sample CSV template downloaded!');
    };

    const loadParsedText = (text) => {
        setRawText(text);
        setResultReport(null);
        if (!text.trim()) {
            setRows([]);
            return;
        }
        try {
            const parsed = parseBulkText(text).map(r => ({
                ...r,
                categoryId: matchCategoryId(r.category)
            }));
            setRows(parsed);
            toast.success(`Loaded ${parsed.length} product rows for preview`);
        } catch (err) {
            toast.error(err.message || 'Could not parse input');
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            loadParsedText(String(ev.target?.result || ''));
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const handleMultiPhotoUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;

        setUploadingPhotos(true);
        setResultReport(null);
        const newRows = [];

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            setPhotoProgress(`Uploading ${i + 1} / ${files.length}: ${file.name}`);
            try {
                const body = new FormData();
                body.append('image', file);
                const r = await api.post('/admin/upload', body);
                const cleanName = file.name
                    .replace(/\.[^/.]+$/, '')
                    .replace(/[_-]+/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();

                newRows.push({
                    name: cleanName || `Product ${rows.length + newRows.length + 1}`,
                    category: '',
                    categoryId: defaultCategoryId || '',
                    price: '',
                    prepMinutes: 50,
                    description: `${cleanName} - Factory direct wholesale supply from Vijay Woollen Work.`,
                    image: r.data?.data?.url || '',
                    slug: '',
                    available: true,
                    published: true,
                    featured: false,
                    popular: false
                });
            } catch (err) {
                toast.error(`Failed to upload ${file.name}: ${err.message}`);
            }
        }

        if (newRows.length) {
            setRows(prev => [...prev, ...newRows]);
            toast.success(`Uploaded ${newRows.length} photo(s). Enter wholesale prices & click Import!`);
        }
        setUploadingPhotos(false);
        setPhotoProgress('');
    };

    const addEmptyRow = () => {
        setResultReport(null);
        setRows(prev => [
            ...prev,
            {
                name: '',
                category: '',
                categoryId: defaultCategoryId || '',
                price: '',
                prepMinutes: 50,
                description: '',
                image: '',
                slug: '',
                available: true,
                published: true,
                featured: false,
                popular: false
            }
        ]);
    };

    const updateRow = (index, field, value) => {
        setRows(prev => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
    };

    const removeRow = (index) => {
        setRows(prev => prev.filter((_, i) => i !== index));
    };

    const validateRow = (r) => {
        if (!String(r.name || '').trim() || String(r.name).trim().length < 2) return 'Name required';
        const priceNum = Number(r.price);
        if (r.price === '' || !Number.isFinite(priceNum) || priceNum < 0) return 'Price required';
        const catId = r.categoryId || defaultCategoryId;
        if (!catId) return 'Category required';
        return null;
    };

    const readyCount = rows.filter(r => !validateRow(r)).length;

    const handleImport = async () => {
        if (!rows.length) {
            toast.error('No product rows to import');
            return;
        }
        if (readyCount === 0) {
            toast.error('Please fix validation errors (Name, Price, Category) before importing.');
            return;
        }

        setBusy(true);
        setResultReport(null);
        try {
            const payloadItems = rows.map(r => ({
                name: String(r.name || r.title || '').trim(),
                title: String(r.title || r.name || '').trim(),
                slug: r.slug ? String(r.slug).trim() : undefined,
                category: r.categoryId || r.category || defaultCategoryId,
                price: Number(r.price),
                mrp: Number(r.mrp || 0),
                discountPercent: Number(r.discountPercent || 0),
                ...(r.sizeRates !== undefined && r.sizeRates !== '' ? { sizeRates: r.sizeRates } : {}),
                prepMinutes: Number(r.prepMinutes) || 50,
                description: String(r.description || '').trim(),
                image: String(r.image || '').trim(),
                available: r.available !== false,
                published: r.published !== false,
                featured: !!r.featured,
                popular: !!r.popular
            }));

            const res = await api.post('/admin/menu/bulk', {
                mode,
                defaultCategoryId,
                items: payloadItems
            });

            setResultReport(res.data);
            toast.success(res.data.message || 'Bulk upload completed!');
            if (onSuccess) onSuccess();
        } catch (err) {
            toast.error(err.message || 'Bulk upload failed');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal title="Bulk Product Upload & Import" onClose={onClose} wide>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Mode Tabs */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            onClick={() => setTab('csv')}
                            className={tab === 'csv' ? 'admin-primary' : 'admin-secondary'}
                            style={{ gap: '6px' }}
                        >
                            <FileSpreadsheet size={16} /> CSV / Excel Paste
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('photos')}
                            className={tab === 'photos' ? 'admin-primary' : 'admin-secondary'}
                            style={{ gap: '6px' }}
                        >
                            <Images size={16} /> Multi-Photo & Quick Grid
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="admin-secondary"
                        style={{ gap: '6px', color: '#1e3a8a', borderColor: '#bfdbfe', background: '#eff6ff' }}
                    >
                        <Download size={15} /> Sample CSV Template
                    </button>
                </div>

                {/* Tab 1: CSV / Excel Import */}
                {tab === 'csv' && (
                    <div style={{ display: 'grid', gap: '12px', background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div>
                                <strong style={{ fontSize: '13px', color: '#0f172a', display: 'block' }}>
                                    Upload CSV / JSON File or Paste from Excel / Google Sheets
                                </strong>
                                <small style={{ fontSize: '11.5px', color: '#64748b' }}>
                                    Columns: <code>sr_no, name, title, category, price, mrp, discountPercent, sizeRates, moq, description, image</code> (exported CSVs re-import directly!)
                                </small>
                            </div>
                            <label className="upload-trigger" style={{ cursor: 'pointer', margin: 0 }}>
                                <Upload size={15} /> Choose .CSV / .JSON File
                                <input
                                    type="file"
                                    accept=".csv,.tsv,.txt,.json,text/csv,application/json"
                                    hidden
                                    onChange={handleFileSelect}
                                />
                            </label>
                        </div>

                        <textarea
                            rows={4}
                            placeholder={'Paste Excel / Google Sheets rows or CSV here...\nExample:\nname,category,price,moq,description\nRoyal Blue V-Neck Sweater,School Uniforms and Sweaters,420,50,Pure acrylic winter sweater'}
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                            style={{
                                width: '100%',
                                fontFamily: 'monospace',
                                fontSize: '12px',
                                padding: '10px',
                                borderRadius: '6px',
                                border: '1px solid #cbd5e1',
                                boxSizing: 'border-box'
                            }}
                        />

                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button
                                type="button"
                                className="admin-secondary"
                                onClick={() => loadParsedText(rawText)}
                                disabled={!rawText.trim()}
                                style={{ gap: '6px' }}
                            >
                                <Sparkles size={14} /> Parse & Preview Rows
                            </button>
                        </div>
                    </div>
                )}

                {/* Tab 2: Multi-Photo Upload & Quick Grid */}
                {tab === 'photos' && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between', background: '#eff6ff', padding: '16px', borderRadius: '8px', border: '1px dashed #93c5fd' }}>
                        <div>
                            <strong style={{ fontSize: '13.5px', color: '#1e3a8a', display: 'block' }}>
                                Upload Multiple Product Photos or Add Rows Manually
                            </strong>
                            <small style={{ fontSize: '12px', color: '#334155' }}>
                                Select multiple JPG/PNG/WEBP images at once—filenames automatically become product names!
                            </small>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <label className="admin-primary" style={{ cursor: uploadingPhotos ? 'wait' : 'pointer', gap: '6px', margin: 0 }}>
                                {uploadingPhotos ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                                {uploadingPhotos ? 'Uploading...' : 'Select Multiple Photos'}
                                <input
                                    type="file"
                                    multiple
                                    accept="image/png,image/jpeg,image/webp,image/avif"
                                    hidden
                                    disabled={uploadingPhotos}
                                    onChange={handleMultiPhotoUpload}
                                />
                            </label>
                            <button type="button" className="admin-secondary" onClick={addEmptyRow} style={{ gap: '5px' }}>
                                <Plus size={15} /> Add Blank Row
                            </button>
                        </div>
                        {photoProgress && (
                            <div style={{ width: '100%', fontSize: '12px', fontWeight: '600', color: '#1d4ed8' }}>
                                {photoProgress}
                            </div>
                        )}
                    </div>
                )}

                {/* Global Import Controls */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', padding: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '600', color: '#334155' }}>
                        Default Category (for rows without category)
                        <select
                            value={defaultCategoryId}
                            onChange={(e) => setDefaultCategoryId(e.target.value)}
                            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        >
                            <option value="">-- Select Default Category --</option>
                            {categories.map(c => (
                                <option key={c._id} value={c._id}>{c.name}</option>
                            ))}
                        </select>
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '600', color: '#334155' }}>
                        Duplicate Name / Slug Handling
                        <select
                            value={mode}
                            onChange={(e) => setMode(e.target.value)}
                            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        >
                            <option value="upsert">Update existing product if slug matches (Recommended)</option>
                            <option value="skip_existing">Skip duplicate products</option>
                            <option value="create_unique">Always create new product (auto-suffix slug)</option>
                        </select>
                    </label>
                </div>

                {/* Live Editable Preview Table */}
                {rows.length > 0 && (
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                        <div style={{ background: '#f8fafc', padding: '10px 14px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                            <strong style={{ fontSize: '13px', color: '#0f172a' }}>
                                Preview Queue ({rows.length} rows · <span style={{ color: '#16a34a' }}>{readyCount} ready</span>)
                            </strong>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button type="button" className="admin-outline-small" onClick={addEmptyRow}>
                                    + Add Row
                                </button>
                                <button type="button" className="admin-outline-small" onClick={() => setRows([])} style={{ color: '#dc2626' }}>
                                    Clear All
                                </button>
                            </div>
                        </div>

                        <div className="table-scroll" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                            <table className="admin-table" style={{ fontSize: '12px' }}>
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Image</th>
                                        <th>Product Name *</th>
                                        <th>Category *</th>
                                        <th>Price (₹) *</th>
                                        <th>MOQ</th>
                                        <th>Status</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r, idx) => {
                                        const err = validateRow(r);
                                        return (
                                            <tr key={idx}>
                                                <td>{idx + 1}</td>
                                                <td>
                                                    {r.image ? (
                                                        <img src={r.image} alt="" style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #e2e8f0' }} />
                                                    ) : (
                                                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>None</span>
                                                    )}
                                                </td>
                                                <td>
                                                    <input
                                                        type="text"
                                                        value={r.name}
                                                        placeholder="Product name"
                                                        onChange={(e) => updateRow(idx, 'name', e.target.value)}
                                                        style={{ width: '170px', padding: '5px 8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                                                    />
                                                </td>
                                                <td>
                                                    <select
                                                        value={r.categoryId || defaultCategoryId}
                                                        onChange={(e) => updateRow(idx, 'categoryId', e.target.value)}
                                                        style={{ width: '170px', padding: '5px 8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                                                    >
                                                        <option value="">Choose category</option>
                                                        {categories.map(c => (
                                                            <option key={c._id} value={c._id}>{c.name}</option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="any"
                                                        value={r.price}
                                                        placeholder="₹"
                                                        onChange={(e) => updateRow(idx, 'price', e.target.value)}
                                                        style={{ width: '85px', padding: '5px 8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        value={r.prepMinutes}
                                                        onChange={(e) => updateRow(idx, 'prepMinutes', e.target.value)}
                                                        style={{ width: '65px', padding: '5px 8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                                                    />
                                                </td>
                                                <td>
                                                    {err ? (
                                                        <span style={{ color: '#dc2626', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                            <AlertCircle size={13} /> {err}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: '#16a34a', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                            <CheckCircle2 size={13} /> Ready
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeRow(idx)}
                                                        className="table-action danger"
                                                        title="Remove row"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Result Summary */}
                {resultReport && (
                    <div style={{ padding: '12px 14px', borderRadius: '8px', background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '13px', color: '#166534' }}>
                        <strong>{resultReport.message}</strong>
                        {resultReport.errors?.length > 0 && (
                            <ul style={{ margin: '8px 0 0 18px', color: '#b91c1c', fontSize: '12px' }}>
                                {resultReport.errors.slice(0, 8).map((e, i) => (
                                    <li key={i}>Row {e.row} ({e.name}): {e.error}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                {/* Footer Actions */}
                <div className="modal-actions" style={{ marginTop: '4px' }}>
                    <button type="button" className="admin-secondary" onClick={onClose}>
                        Close
                    </button>
                    <button
                        type="button"
                        className="admin-primary"
                        disabled={busy || uploadingPhotos || readyCount === 0}
                        onClick={handleImport}
                        style={{ gap: '6px' }}
                    >
                        <Upload size={16} />
                        {busy ? 'Importing Products...' : `Import ${readyCount} Product${readyCount === 1 ? '' : 's'}`}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
