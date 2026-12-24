import { useState } from 'react';
import toast from 'react-hot-toast';
import { api, money } from '../../../api';
import { Loading, Empty, Status, useFetch } from '../../../components/UI';
import { safeDate, AdminHeading, Card, AdminTable, Modal } from '../components/AdminShared';
import { useApp } from '../../../context/AppContext';
import { queueBufferedWrite } from '../../../utils/syncQueue';
import { setCachedFetch } from '../../../utils/fetchCache';
import {
    Printer, Plus, Trash2, Upload, FileText, ExternalLink,
    Truck, UserCheck, Save
} from 'lucide-react';

const DOC_TYPES = [
    { value: 'proforma_invoice', label: 'Proforma Invoice' },
    { value: 'gst_invoice', label: 'GST Tax Invoice' },
    { value: 'bilty_lr', label: 'Transport Bilty / LR Slip' },
    { value: 'packing_slip', label: 'Packing List' },
    { value: 'dispatch_photo', label: 'Dispatch / Parcel Photo' },
    { value: 'other', label: 'Other Document' }
];

const DOC_LABEL_MAP = Object.fromEntries(DOC_TYPES.map(d => [d.value, d.label]));

const emptyNewOrder = {
    customerId: '',
    name: '',
    orgName: '',
    email: '',
    phone: '',
    line1: 'Direct Factory Dispatch',
    city: 'Ludhiana',
    state: 'Punjab',
    pincode: '141008',
    gstin: '',
    fulfillment: 'road_transport',
    paymentMethod: 'bank_transfer',
    paymentStatus: 'unpaid',
    status: 'accepted',
    transportAgency: '',
    trackingNumber: '',
    notes: '',
    discount: 0,
    items: [{ productId: '', name: '', quantity: 50, price: 0 }]
};

export function AdminOrders() {
    const { settings } = useApp();
    const symbol = settings?.currencySymbol || '₹';
    const { data, loading, error, reload, setData } = useFetch('/admin/orders');
    const { data: customers } = useFetch('/admin/customers');
    const { data: catalog } = useFetch('/admin/products');

    const [filter, setFilter] = useState('all');
    const [selected, setSelected] = useState(null);
    const [busy, setBusy] = useState(false);

    // Order assignment & dispatch tracking state inside Manage modal
    const [assignCustomerId, setAssignCustomerId] = useState('');
    const [trackingForm, setTrackingForm] = useState({ transportAgency: '', trackingNumber: '', notes: '' });

    // Order Document attachment state
    const [docForm, setDocForm] = useState({ title: '', type: 'gst_invoice', url: '', note: '' });
    const [docUploading, setDocUploading] = useState(false);

    // Create Order modal state
    const [showCreateOrder, setShowCreateOrder] = useState(false);
    const [newOrder, setNewOrder] = useState(emptyNewOrder);
    const [createBusy, setCreateBusy] = useState(false);

    const shown = data.filter(x => filter === 'all' || x.status === filter);

    const transitions = {
        placed: ['accepted', 'rejected', 'cancelled'],
        accepted: ['preparing', 'cancelled'],
        preparing: ['ready'],
        ready: ['completed'],
        completed: [],
        rejected: [],
        cancelled: []
    };

    const statusLabels = {
        accepted: 'Accept Order Request',
        preparing: 'Start Knitting / Loom Production',
        ready: 'Mark Ready for Dispatch / Bilty Issued',
        completed: 'Dispatched / Delivered',
        rejected: 'Reject Request',
        cancelled: 'Cancel Request'
    };

    const openManage = (order) => {
        setSelected(order);
        setAssignCustomerId(order.customer?._id || order.customer || '');
        setTrackingForm({
            transportAgency: order.transportAgency || order.address?.transportPreference || '',
            trackingNumber: order.trackingNumber || '',
            notes: order.notes || ''
        });
        setDocForm({ title: '', type: 'gst_invoice', url: '', note: '' });
    };

    const patchOrderInList = (updatedOrder) => {
        if (!updatedOrder?._id) return;
        setData(rows => {
            const next = rows.map(r => String(r._id) === String(updatedOrder._id) ? { ...r, ...updatedOrder } : r);
            setCachedFetch('/admin/orders', next);
            return next;
        });
    };

    const changeStatus = async (order, status) => {
        setBusy(true);
        try {
            const res = await api.patch(`/admin/orders/${order._id}/status`, { status });
            toast.success(`Order status changed to ${status}`);
            const updated = { ...(res.data?.data || { ...order, status }), customer: order.customer };
            setSelected(updated);
            patchOrderInList(updated);
        } catch (e) {
            toast.error(e.message || 'Failed to update order');
        } finally {
            setBusy(false);
        }
    };

    const markPaid = async (order, paymentStatus) => {
        setBusy(true);
        try {
            const res = await api.patch(`/admin/orders/${order._id}/payment`, { paymentStatus });
            toast.success(`Payment marked as ${paymentStatus}`);
            const updated = { ...(res.data?.data || { ...order, paymentStatus }), customer: order.customer };
            setSelected(updated);
            patchOrderInList(updated);
        } catch (e) {
            toast.error(e.message || 'Failed to update payment');
        } finally {
            setBusy(false);
        }
    };

    const saveOrderDetails = () => {
        if (!selected) return;
        const targetId = selected._id;
        const payload = {
            customerId: assignCustomerId || null,
            transportAgency: trackingForm.transportAgency,
            trackingNumber: trackingForm.trackingNumber,
            notes: trackingForm.notes
        };
        const matchedCust = customers.find(c => String(c._id) === String(assignCustomerId));
        const optimisticOrder = {
            ...selected,
            customer: matchedCust || (assignCustomerId ? selected.customer : null),
            transportAgency: payload.transportAgency,
            trackingNumber: payload.trackingNumber,
            notes: payload.notes
        };
        setSelected(optimisticOrder);
        patchOrderInList(optimisticOrder);

        queueBufferedWrite({
            key: `PATCH:/admin/orders/${targetId}`,
            method: 'PATCH',
            url: `/admin/orders/${targetId}`,
            payload,
            label: `Order #${selected.orderNumber}`,
            onSynced: (res) => {
                if (res?.data?._id) {
                    patchOrderInList({ ...res.data, customer: matchedCust || res.data.customer });
                }
            }
        });
        toast.success('Tracking & client link saved locally — syncing in 20s');
    };

    const handleDocUploadFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setDocUploading(true);
        try {
            const body = new FormData();
            body.append('image', file);
            const r = await api.post('/admin/upload', body);
            setDocForm(prev => ({
                ...prev,
                url: r.data.data.url,
                title: prev.title || file.name.replace(/\.[^/.]+$/, '')
            }));
            toast.success('File uploaded to CDN — click Attach Document to save');
        } catch (err) {
            toast.error(err.message || 'Upload failed (or paste an external https:// PDF/Drive URL)');
        } finally {
            setDocUploading(false);
            e.target.value = '';
        }
    };

    const handleAttachDoc = async (e) => {
        e.preventDefault();
        if (!selected || !docForm.title.trim() || !docForm.url.trim()) {
            toast.error('Provide both Document Title and URL / uploaded file');
            return;
        }
        setBusy(true);
        try {
            const res = await api.post(`/admin/orders/${selected._id}/documents`, docForm);
            toast.success('Document attached to order');
            const updated = { ...(res.data?.data || selected), customer: selected.customer };
            setSelected(updated);
            patchOrderInList(updated);
            setDocForm({ title: '', type: 'gst_invoice', url: '', note: '' });
        } catch (err) {
            toast.error(err.message || 'Failed to attach document');
        } finally {
            setBusy(false);
        }
    };

    const handleDeleteDoc = async (docId) => {
        if (!selected || !window.confirm('Remove this document from the order?')) return;
        setBusy(true);
        try {
            const res = await api.delete(`/admin/orders/${selected._id}/documents/${docId}`);
            toast.success('Document removed');
            const updated = { ...(res.data?.data || selected), customer: selected.customer };
            setSelected(updated);
            patchOrderInList(updated);
        } catch (err) {
            toast.error(err.message || 'Failed to remove document');
        } finally {
            setBusy(false);
        }
    };

    const handlePickCustomerForNewOrder = (cid) => {
        const cust = customers.find(c => String(c._id) === String(cid));
        if (!cust) {
            setNewOrder(prev => ({ ...prev, customerId: '' }));
            return;
        }
        setNewOrder(prev => ({
            ...prev,
            customerId: cid,
            name: cust.name || prev.name,
            orgName: cust.orgName || prev.orgName,
            email: cust.email || prev.email,
            phone: cust.phone || prev.phone,
            line1: cust.address || prev.line1,
            city: cust.city || prev.city,
            state: cust.state || prev.state,
            pincode: cust.pincode || prev.pincode,
            gstin: cust.gstin || prev.gstin
        }));
    };

    const handleCreateOrderSubmit = async (e) => {
        e.preventDefault();
        const validItems = newOrder.items.filter(it => it.name.trim() && Number(it.quantity) > 0);
        if (validItems.length === 0) {
            toast.error('Add at least one line item with product name and quantity');
            return;
        }
        setCreateBusy(true);
        try {
            const res = await api.post('/admin/orders', {
                ...newOrder,
                items: validItems.map(it => ({
                    productId: it.productId || undefined,
                    name: it.name.trim(),
                    quantity: Number(it.quantity),
                    price: Number(it.price)
                })),
                discount: Number(newOrder.discount) || 0
            });
            toast.success(res.data?.message || 'Wholesale order created');
            setShowCreateOrder(false);
            setNewOrder(emptyNewOrder);
            reload();
        } catch (err) {
            toast.error(err.message || 'Failed to create order');
        } finally {
            setCreateBusy(false);
        }
    };

    return (
        <>
            <AdminHeading
                title="Wholesale Orders & Factory Dispatch"
                subtitle="Log direct/offline orders, link client profiles, update loom status, and attach Invoices & Bilty/LR documents."
                action={
                    <button
                        type="button"
                        className="admin-primary"
                        onClick={() => setShowCreateOrder(true)}
                    >
                        <Plus size={18} /> Create Order for Client
                    </button>
                }
            />

            <Card
                title={`All Customer Orders (${shown.length})`}
                action={
                    <select
                        className="admin-filter"
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                        aria-label="Filter by order status"
                    >
                        {[
                            'all',
                            'placed',
                            'accepted',
                            'preparing',
                            'ready',
                            'completed',
                            'rejected',
                            'cancelled'
                        ].map(x => (
                            <option key={x} value={x}>
                                {x === 'all' ? 'All Statuses' : x.replaceAll('_', ' ').toUpperCase()}
                            </option>
                        ))}
                    </select>
                }
            >
                {loading ? (
                    <Loading label="Loading orders..." />
                ) : error ? (
                    <Empty text={error} />
                ) : (
                    <AdminTable
                        rows={shown}
                        columns={[
                            {
                                label: 'Order',
                                render: x => (
                                    <div>
                                        <strong>{x.orderNumber}</strong>
                                        <small className="table-sub">{safeDate(x.createdAt)}</small>
                                    </div>
                                )
                            },
                            {
                                label: 'Customer',
                                render: x => (
                                    <div>
                                        <strong>{x.customer?.name || x.address?.name || 'Guest'}</strong>
                                        <small className="table-sub">{x.customer?.email || x.address?.email || x.address?.phone || '—'}</small>
                                    </div>
                                )
                            },
                            {
                                label: 'Docs & Bilty',
                                render: x => (
                                    <div>
                                        <span style={{ fontSize: '12px', fontWeight: '700', color: (x.documents || []).length > 0 ? '#15803d' : '#64748b' }}>
                                            {(x.documents || []).length} doc(s)
                                        </span>
                                        {x.trackingNumber && <small className="table-sub">LR: {x.trackingNumber}</small>}
                                    </div>
                                )
                            },
                            {
                                label: 'Amount',
                                render: x => <strong>{money(x.total, symbol)}</strong>
                            },
                            {
                                label: 'Payment',
                                render: x => <Status value={x.paymentStatus} />
                            },
                            {
                                label: 'Production Status',
                                render: x => <Status value={x.status} />
                            },
                            {
                                label: 'Actions',
                                render: x => (
                                    <button
                                        type="button"
                                        className="admin-primary-small"
                                        onClick={() => openManage(x)}
                                    >
                                        Manage
                                    </button>
                                )
                            }
                        ]}
                    />
                )}
            </Card>

            {/* MANAGE ORDER MODAL */}
            {selected && (
                <Modal title={`Manage Order #${selected.orderNumber}`} onClose={() => setSelected(null)} wide>
                    <div className="order-detail" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div className="order-modal-grid">
                            <div className="order-detail-card">
                                <h4>Customer & Destination</h4>
                                <p><strong>Name:</strong> {selected.customer?.name || selected.address?.name || 'Guest'}</p>
                                {selected.address?.orgName && <p><strong>Institution:</strong> {selected.address.orgName}</p>}
                                <p><strong>Email:</strong> {selected.customer?.email || selected.address?.email || '—'}</p>
                                <p><strong>Phone:</strong> {selected.address?.phone || selected.customer?.phone || '—'}</p>
                                <p><strong>Fulfillment:</strong> {selected.fulfillment === 'factory_pickup' || selected.fulfillment === 'pickup' ? 'Ludhiana Factory Pickup' : 'Transport Freight Dispatch'}</p>
                                {selected.address?.line1 && (
                                    <p><strong>Address:</strong> {selected.address.line1}, {selected.address.city} {selected.address.pincode}</p>
                                )}
                                {selected.notes && (
                                    <p className="order-customer-notes">
                                        <strong>Notes:</strong> {selected.notes}
                                    </p>
                                )}
                            </div>

                            <div className="order-detail-card">
                                <h4>Ordered Items & Amounts</h4>
                                {selected.items?.map((item, i) => (
                                    <div key={i} className="detail-line">
                                        <span>{item.quantity} × {item.name}</span>
                                        <strong>{money(item.lineTotal || (item.price * item.quantity), symbol)}</strong>
                                    </div>
                                ))}
                                <hr />
                                <div className="detail-line">
                                    <span>Subtotal</span>
                                    <span>{money(selected.subtotal, symbol)}</span>
                                </div>
                                {selected.discount > 0 && (
                                    <div className="detail-line discount-text">
                                        <span>Coupon Discount ({selected.promoCode})</span>
                                        <span>-{money(selected.discount, symbol)}</span>
                                    </div>
                                )}
                                <div className="detail-line total">
                                    <span>Grand Total</span>
                                    <strong>{money(selected.total, symbol)}</strong>
                                </div>
                                <div className="detail-line">
                                    <span>Payment Status</span>
                                    <Status value={selected.paymentStatus} />
                                </div>
                                <div className="detail-line">
                                    <span>Current Status</span>
                                    <Status value={selected.status} />
                                </div>
                            </div>
                        </div>

                        {/* CLIENT LINKING & TRANSPORT TRACKING */}
                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
                            <h4 style={{ margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: '6px', color: '#0f172a' }}>
                                <Truck size={16} color="#1e3a8a" /> Client Account Link & Transport Bilty Tracking
                            </h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px', marginBottom: '10px' }}>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '700' }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><UserCheck size={13} /> Linked Client Account</span>
                                    <select
                                        value={assignCustomerId}
                                        onChange={e => setAssignCustomerId(e.target.value)}
                                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff' }}
                                    >
                                        <option value="">— Guest / Unlinked —</option>
                                        {customers.map(c => (
                                            <option key={c._id} value={c._id}>
                                                {c.name}{c.orgName ? ` (${c.orgName})` : ''} · {c.email}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '700' }}>
                                    Transport Agency
                                    <input
                                        value={trackingForm.transportAgency}
                                        onChange={e => setTrackingForm({ ...trackingForm, transportAgency: e.target.value })}
                                        placeholder="e.g. BRL Logistic / Xpressbees / VRL"
                                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                    />
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '700' }}>
                                    Bilty / LR / Tracking #
                                    <input
                                        value={trackingForm.trackingNumber}
                                        onChange={e => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })}
                                        placeholder="e.g. LR-884210"
                                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                    />
                                </label>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                                <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b' }}>Quick Carriers:</span>
                                {['BRL Logistic Ltd.', 'Xpressbees B2B Surface', 'Allcargo Logistics Surface', 'Allcargo Logistics Air', 'Delhivery B2B Surface', 'VRL Logistics Ltd.'].map(carrier => (
                                    <button
                                        key={carrier}
                                        type="button"
                                        className="admin-outline-small"
                                        onClick={() => setTrackingForm(f => ({ ...f, transportAgency: carrier }))}
                                    >
                                        {carrier}
                                    </button>
                                ))}
                            </div>
                            <button type="button" disabled={busy} className="admin-primary-small" onClick={saveOrderDetails}>
                                <Save size={14} /> Save Client Link & Tracking
                            </button>
                        </div>

                        {/* ORDER DOCUMENTS MANAGER */}
                        <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '14px' }}>
                            <h4 style={{ margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: '6px', color: '#0f172a' }}>
                                <FileText size={16} color="#1e3a8a" /> Order Documents for Client Portal ({(selected.documents || []).length})
                            </h4>

                            {(selected.documents || []).length > 0 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                                    {selected.documents.map((doc, idx) => {
                                        const docId = String(doc._id || idx);
                                        return (
                                            <div key={docId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', padding: '8px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12.5px' }}>
                                                <div>
                                                    <span style={{ background: '#eff6ff', color: '#1e3a8a', padding: '2px 7px', borderRadius: '4px', fontSize: '10.5px', fontWeight: '800', marginRight: '8px' }}>
                                                        {DOC_LABEL_MAP[doc.type] || 'Document'}
                                                    </span>
                                                    <strong>{doc.title}</strong>
                                                    {doc.note && <small style={{ color: '#64748b', display: 'block', marginTop: '2px' }}>{doc.note}</small>}
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                    <a href={doc.url} target="_blank" rel="noreferrer" className="admin-outline-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                                                        Open <ExternalLink size={12} />
                                                    </a>
                                                    <button type="button" disabled={busy} className="admin-outline-small" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => handleDeleteDoc(docId)}>
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <form onSubmit={handleAttachDoc} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '10px', alignItems: 'end' }}>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11.5px', fontWeight: '700' }}>
                                    Document Type
                                    <select
                                        value={docForm.type}
                                        onChange={e => setDocForm({ ...docForm, type: e.target.value })}
                                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff' }}
                                    >
                                        {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                    </select>
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11.5px', fontWeight: '700' }}>
                                    Document Title *
                                    <input
                                        required
                                        value={docForm.title}
                                        onChange={e => setDocForm({ ...docForm, title: e.target.value })}
                                        placeholder="e.g. GST Invoice #VWW-204"
                                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                    />
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11.5px', fontWeight: '700' }}>
                                    Document URL (PDF / Image) *
                                    <input
                                        required
                                        value={docForm.url}
                                        onChange={e => setDocForm({ ...docForm, url: e.target.value })}
                                        placeholder="Upload file or paste https://..."
                                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                                    />
                                </label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    <label className="upload-trigger" style={{ padding: '8px 12px', fontSize: '12px', cursor: 'pointer' }}>
                                        <Upload size={14} /> {docUploading ? 'Uploading...' : 'Upload PDF/Image'}
                                        <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp,image/avif" hidden onChange={handleDocUploadFile} />
                                    </label>
                                    <button type="submit" disabled={busy || docUploading} className="admin-primary-small">
                                        <Plus size={14} /> Attach Document
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div className="order-actions-section">
                            <h4>Update Loom / Dispatch Status</h4>
                            <div className="modal-actions wrap">
                                {transitions[selected.status]?.map(s => (
                                    <button
                                        disabled={busy}
                                        key={s}
                                        type="button"
                                        className={['rejected', 'cancelled'].includes(s) ? 'admin-secondary' : 'admin-primary'}
                                        onClick={() => changeStatus(selected, s)}
                                    >
                                        {statusLabels[s] || s}
                                    </button>
                                ))}
                                {selected.paymentStatus === 'unpaid' && !['cancelled', 'rejected'].includes(selected.status) && (
                                    <button
                                        disabled={busy}
                                        type="button"
                                        className="admin-secondary"
                                        onClick={() => markPaid(selected, 'paid')}
                                    >
                                        Mark as Paid (Received)
                                    </button>
                                )}
                                {selected.paymentStatus === 'paid' && (
                                    <button
                                        disabled={busy}
                                        type="button"
                                        className="admin-secondary"
                                        onClick={() => markPaid(selected, 'refunded')}
                                    >
                                        Record Refund
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="admin-secondary"
                                    onClick={() => window.print()}
                                >
                                    <Printer size={15} /> Print Production Bilty Ticket
                                </button>
                            </div>
                        </div>
                    </div>
                </Modal>
            )}

            {/* CREATE ORDER FOR CLIENT MODAL */}
            {showCreateOrder && (
                <Modal title="Create Wholesale Order for Client" onClose={() => setShowCreateOrder(false)} wide>
                    <form className="form-stack" onSubmit={handleCreateOrderSubmit}>
                        <label>
                            Select Client Account (Optional — auto-fills details & shows order in their portal)
                            <select
                                value={newOrder.customerId}
                                onChange={e => handlePickCustomerForNewOrder(e.target.value)}
                            >
                                <option value="">— Select existing client or enter details manually —</option>
                                {customers.map(c => (
                                    <option key={c._id} value={c._id}>
                                        {c.name}{c.orgName ? ` (${c.orgName})` : ''} · {c.email}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
                            <label>
                                Contact Name *
                                <input required value={newOrder.name} onChange={e => setNewOrder({ ...newOrder, name: e.target.value })} placeholder="Buyer / Principal Name" />
                            </label>
                            <label>
                                Institution / Business
                                <input value={newOrder.orgName} onChange={e => setNewOrder({ ...newOrder, orgName: e.target.value })} placeholder="School / Shop Name" />
                            </label>
                            <label>
                                Email Address
                                <input type="email" value={newOrder.email} onChange={e => setNewOrder({ ...newOrder, email: e.target.value })} placeholder="buyer@school.edu.in" />
                            </label>
                            <label>
                                Phone / WhatsApp
                                <input value={newOrder.phone} onChange={e => setNewOrder({ ...newOrder, phone: e.target.value })} placeholder="+91 98765 43210" />
                            </label>
                        </div>

                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                <strong style={{ fontSize: '13px', color: '#0f172a' }}>Order Line Items</strong>
                                <button
                                    type="button"
                                    className="admin-outline-small"
                                    onClick={() => setNewOrder(prev => ({
                                        ...prev,
                                        items: [...prev.items, { productId: '', name: '', quantity: 50, price: 0 }]
                                    }))}
                                >
                                    <Plus size={13} /> Add Item
                                </button>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {newOrder.items.map((it, idx) => (
                                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '8px', alignItems: 'end' }}>
                                        <label style={{ fontSize: '11px' }}>
                                            Catalog Quick-Pick
                                            <select
                                                value={it.productId}
                                                onChange={e => {
                                                    const p = catalog.find(x => String(x._id) === e.target.value);
                                                    setNewOrder(prev => ({
                                                        ...prev,
                                                        items: prev.items.map((row, i) => i === idx
                                                            ? { ...row, productId: e.target.value, name: p ? p.name : row.name, price: p ? p.price : row.price }
                                                            : row)
                                                    }));
                                                }}
                                            >
                                                <option value="">Custom Item</option>
                                                {catalog.map(p => <option key={p._id} value={p._id}>{p.name} (₹{p.price})</option>)}
                                            </select>
                                        </label>
                                        <label style={{ fontSize: '11px' }}>
                                            Item Name *
                                            <input
                                                required
                                                value={it.name}
                                                onChange={e => setNewOrder(prev => ({
                                                    ...prev,
                                                    items: prev.items.map((row, i) => i === idx ? { ...row, name: e.target.value } : row)
                                                }))}
                                                placeholder="Product Name"
                                            />
                                        </label>
                                        <label style={{ fontSize: '11px' }}>
                                            Qty *
                                            <input
                                                required
                                                type="number"
                                                min="1"
                                                value={it.quantity}
                                                onChange={e => setNewOrder(prev => ({
                                                    ...prev,
                                                    items: prev.items.map((row, i) => i === idx ? { ...row, quantity: e.target.value } : row)
                                                }))}
                                            />
                                        </label>
                                        <label style={{ fontSize: '11px' }}>
                                            Rate (₹) *
                                            <input
                                                required
                                                type="number"
                                                min="0"
                                                value={it.price}
                                                onChange={e => setNewOrder(prev => ({
                                                    ...prev,
                                                    items: prev.items.map((row, i) => i === idx ? { ...row, price: e.target.value } : row)
                                                }))}
                                            />
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px' }}>
                            <label>
                                Initial Status
                                <select value={newOrder.status} onChange={e => setNewOrder({ ...newOrder, status: e.target.value })}>
                                    <option value="placed">Placed</option>
                                    <option value="accepted">Confirmed by Factory</option>
                                    <option value="preparing">In Loom / Production</option>
                                    <option value="ready">Ready for Dispatch / Bilty</option>
                                    <option value="completed">Dispatched / Delivered</option>
                                </select>
                            </label>
                            <label>
                                Payment Status
                                <select value={newOrder.paymentStatus} onChange={e => setNewOrder({ ...newOrder, paymentStatus: e.target.value })}>
                                    <option value="unpaid">Unpaid / Invoice</option>
                                    <option value="paid">Paid</option>
                                </select>
                            </label>
                            <label>
                                Transport Agency
                                <input value={newOrder.transportAgency} onChange={e => setNewOrder({ ...newOrder, transportAgency: e.target.value })} placeholder="V-Trans / TCI" />
                            </label>
                            <label>
                                Bilty / LR #
                                <input value={newOrder.trackingNumber} onChange={e => setNewOrder({ ...newOrder, trackingNumber: e.target.value })} placeholder="LR Number" />
                            </label>
                        </div>

                        <label>
                            Order / Production Notes
                            <textarea rows={2} value={newOrder.notes} onChange={e => setNewOrder({ ...newOrder, notes: e.target.value })} placeholder="Sizes, embroidery, freight instructions..." />
                        </label>

                        <div className="modal-actions">
                            <button type="button" className="admin-secondary" onClick={() => setShowCreateOrder(false)}>Cancel</button>
                            <button type="submit" disabled={createBusy} className="admin-primary">
                                <Plus size={16} /> {createBusy ? 'Creating Order...' : 'Create Order'}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}
        </>
    );
}
