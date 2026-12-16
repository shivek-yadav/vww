import { useState } from 'react';
import { Upload, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { money, photoFallback } from '../../../api';
import { Status, useFetch } from '../../../components/UI';
import { text, boolean, AdminCrud } from '../components/AdminShared';
import { BulkProductUploadModal } from '../components/BulkProductUploadModal';

export function AdminMenu() {
    const { data: categories } = useFetch('/admin/categories');
    const [bulkOpen, setBulkOpen] = useState(false);
    const [reloadFn, setReloadFn] = useState(null);

    const fields = [
        text('name', 'Product name', true),
        text('slug', 'URL slug (optional)'),
        { key: 'description', label: 'Fabric & Product Description', type: 'textarea', required: true },
        { key: 'price', label: 'Wholesale Price per Piece (₹)', type: 'number', required: true },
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
        const header = 'name,category,price,moq,description,image,available,published,featured,popular,slug';
        const lines = rows.map(r => [
            esc(r.name),
            esc(catMap.get(String(r.category?._id || r.category)) || ''),
            Number(r.price || 0),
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
            <AdminCrud
                title="Product Catalog & Wholesale Inventory"
                subtitle="Create, edit and manage your school uniform, knitwear, and winter apparel products."
                endpoint="menu"
                headingLabel="Product"
                fields={fields}
                defaults={{ available: true, published: true, featured: false, popular: false, prepMinutes: 50 }}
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
                    { label: 'Wholesale Rate', render: x => `${money(x.price)} / pc` },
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
