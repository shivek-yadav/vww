import { useState } from 'react';
import {
    CheckCircle2, Clock, Factory, Truck, PackageCheck, AlertOctagon,
    Receipt, X, Printer, ArrowRight, RotateCcw, MapPin, Phone, FileText, ExternalLink
} from 'lucide-react';
import { money, prettyDate } from '../../../api';
import { Loading, Empty, Status, useFetch } from '../../../components/UI';
import { useApp } from '../../../context/AppContext';
import toast from 'react-hot-toast';

const STATUS_STEPS = [
    { key: 'placed', label: 'Order Request Placed', icon: Clock },
    { key: 'accepted', label: 'Confirmed by Factory', icon: CheckCircle2 },
    { key: 'preparing', label: 'In Loom / Production', icon: Factory },
    { key: 'ready', label: 'Ready for Dispatch / Bilty', icon: Truck },
    { key: 'completed', label: 'Dispatched / Delivered', icon: PackageCheck }
];

function getStepIndex(status) {
    if (status === 'placed') return 0;
    if (status === 'accepted') return 1;
    if (status === 'preparing') return 2;
    if (status === 'ready') return 3;
    if (status === 'completed') return 4;
    return -1;
}

export function MyOrders() {
    const { data, loading, error, reload } = useFetch('/orders/my');
    const { settings, addCart } = useApp();
    const [selectedOrder, setSelectedOrder] = useState(null);
    const symbol = settings?.currencySymbol || '₹';

    const handleReorder = (order) => {
        if (!order.items || order.items.length === 0) return;
        order.items.forEach(item => {
            addCart({
                _id: item.menuItem || item.product || item.id,
                name: item.name,
                price: item.price,
                image: item.image,
                available: true
            });
        });
        toast.success(`Items from ${order.orderNumber} added to cart!`);
    };

    return (
        <div className="account-panel">
            <div className="panel-header-row">
                <div>
                    <h2>My Wholesale Orders & Tracking</h2>
                    <p>Track your apparel manufacturing orders live from our Ludhiana factory to your transport destination.</p>
                </div>
                <button type="button" className="refresh-btn" onClick={reload}>
                    Refresh Status
                </button>
            </div>

            {loading ? (
                <Loading label="Fetching your order history..." />
            ) : error ? (
                <Empty text={error} />
            ) : data.length === 0 ? (
                <Empty
                    title="No wholesale orders yet"
                    text="Browse our uniform & winter knitwear catalog to configure sizes and submit your first factory order request."
                />
            ) : (
                <div className="order-list">
                    {data.map(o => {
                        const isCancelled = ['rejected', 'cancelled'].includes(o.status);
                        const currentStep = getStepIndex(o.status);

                        return (
                            <article className="history-card" key={o._id}>
                                <div className="history-header">
                                    <div className="history-meta">
                                        <strong>{o.orderNumber}</strong>
                                        <small>{prettyDate(o.createdAt)}</small>
                                    </div>
                                    <div className="history-status-wrap">
                                        <Status value={o.status} />
                                    </div>
                                </div>

                                {/* Visual Order Tracking Stepper */}
                                {isCancelled ? (
                                    <div className="order-cancelled-banner">
                                        <AlertOctagon size={18} />
                                        <span>This order was {o.status}.</span>
                                    </div>
                                ) : (
                                    <div className="order-tracker-timeline">
                                        <div className="timeline-steps">
                                            {STATUS_STEPS.map((step, idx) => {
                                                const Icon = step.icon;
                                                const isDone = currentStep >= idx;
                                                const isCurrent = currentStep === idx;

                                                return (
                                                    <div
                                                        key={step.key}
                                                        className={`timeline-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                                                    >
                                                        <div className="timeline-node">
                                                            <Icon size={16} />
                                                        </div>
                                                        <span className="timeline-label">{step.label}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <div className="history-body">
                                    <div className="history-items-summary">
                                        {o.items.map((x, i) => (
                                            <span key={i} className="history-item-pill">
                                                {x.quantity} × {x.name}
                                            </span>
                                        ))}
                                    </div>
                                    <div className="history-fulfillment-info">
                                        <span>
                                            {o.fulfillment === 'pickup' || o.fulfillment === 'factory_pickup' ? '🏭 Factory Pickup (Ludhiana)' : '🚛 Transport Freight Dispatch'} ·
                                            Payment: <strong>{o.paymentStatus === 'paid' ? 'Paid' : 'Payment on Invoice / Bilty'}</strong>
                                        </span>
                                        {(o.transportAgency || o.trackingNumber) && (
                                            <div style={{ marginTop: '6px', display: 'inline-flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }}>
                                                <Truck size={13} />
                                                <span>{o.transportAgency || 'Transport Dispatch'}</span>
                                                {o.trackingNumber && <span>· Bilty/LR: {o.trackingNumber}</span>}
                                            </div>
                                        )}
                                    </div>

                                    {Array.isArray(o.documents) && o.documents.length > 0 && (
                                        <div style={{ marginTop: '12px', padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                            <div style={{ fontSize: '11.5px', fontWeight: '800', color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <FileText size={14} color="#1e3a8a" /> Available Order Documents ({o.documents.length})
                                            </div>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                {o.documents.map((doc, idx) => (
                                                    <a
                                                        key={doc._id || idx}
                                                        href={doc.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '6px',
                                                            background: '#ffffff',
                                                            border: '1px solid #cbd5e1',
                                                            color: '#1e3a8a',
                                                            padding: '6px 10px',
                                                            borderRadius: '6px',
                                                            fontSize: '12px',
                                                            fontWeight: '700',
                                                            textDecoration: 'none'
                                                        }}
                                                    >
                                                        <FileText size={13} /> {doc.title} <ExternalLink size={11} />
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="history-footer">
                                    <div className="history-total">
                                        <span>Total Amount:</span>
                                        <strong>{money(o.total, symbol)}</strong>
                                    </div>
                                    <div className="history-actions">
                                        <button
                                            type="button"
                                            className="btn-order-view"
                                            onClick={() => setSelectedOrder(o)}
                                        >
                                            <Receipt size={14} /> View Receipt
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-order-reorder"
                                            onClick={() => handleReorder(o)}
                                        >
                                            <RotateCcw size={14} /> Re-Order
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Detailed Order Receipt Modal */}
            {selectedOrder && (
                <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedOrder(null); }}>
                    <div className="admin-modal receipt-modal" role="dialog" aria-modal="true">
                        <div className="modal-heading">
                            <div>
                                <h2>Receipt · {selectedOrder.orderNumber}</h2>
                                <small>{prettyDate(selectedOrder.createdAt)}</small>
                            </div>
                            <button onClick={() => setSelectedOrder(null)} aria-label="Close modal">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="receipt-content">
                            <div className="receipt-section">
                                <h4>Fulfillment & Contact</h4>
                                <p><strong>Dispatch Method:</strong> {selectedOrder.fulfillment === 'factory_pickup' || selectedOrder.fulfillment === 'pickup' ? 'Ludhiana Factory Pickup' : 'Transport Freight Dispatch'}</p>
                                {selectedOrder.address?.line1 && (
                                    <p>
                                        <MapPin size={15} /> <strong>Deliver to:</strong> {selectedOrder.address.name}, {selectedOrder.address.line1}, {selectedOrder.address.city} {selectedOrder.address.pincode}
                                    </p>
                                )}
                                {selectedOrder.address?.phone && (
                                    <p><Phone size={15} /> <strong>Phone:</strong> {selectedOrder.address.phone}</p>
                                )}
                                {selectedOrder.notes && (
                                    <p><strong>Instructions:</strong> {selectedOrder.notes}</p>
                                )}
                                {(selectedOrder.transportAgency || selectedOrder.trackingNumber) && (
                                    <p>
                                        <Truck size={15} /> <strong>Transport Tracking:</strong> {selectedOrder.transportAgency || 'Road Freight'} {selectedOrder.trackingNumber ? `· Bilty / LR #${selectedOrder.trackingNumber}` : ''}
                                    </p>
                                )}
                            </div>

                            {Array.isArray(selectedOrder.documents) && selectedOrder.documents.length > 0 && (
                                <div className="receipt-section">
                                    <h4>Order Documents & Invoices</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {selectedOrder.documents.map((doc, idx) => (
                                            <a
                                                key={doc._id || idx}
                                                href={doc.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    padding: '8px 12px',
                                                    background: '#eff6ff',
                                                    border: '1px solid #bfdbfe',
                                                    borderRadius: '8px',
                                                    color: '#1e3a8a',
                                                    fontSize: '12.5px',
                                                    fontWeight: '700',
                                                    textDecoration: 'none'
                                                }}
                                            >
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <FileText size={14} /> {doc.title}
                                                </span>
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
                                                    Open <ExternalLink size={12} />
                                                </span>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="receipt-section">
                                <h4>Ordered Items</h4>
                                <div className="receipt-items-table">
                                    {selectedOrder.items?.map((it, idx) => (
                                        <div key={idx} className="receipt-line">
                                            <span>{it.quantity} × {it.name}</span>
                                            <strong>{money(it.lineTotal || (it.price * it.quantity), symbol)}</strong>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="receipt-breakdown">
                                <div className="receipt-line">
                                    <span>Subtotal</span>
                                    <span>{money(selectedOrder.subtotal, symbol)}</span>
                                </div>
                                {selectedOrder.discount > 0 && (
                                    <div className="receipt-line discount-text">
                                        <span>Coupon Discount ({selectedOrder.promoCode})</span>
                                        <span>-{money(selectedOrder.discount, symbol)}</span>
                                    </div>
                                )}
                                <div className="receipt-line">
                                    <span>Delivery Fee</span>
                                    <span>{selectedOrder.deliveryFee > 0 ? money(selectedOrder.deliveryFee, symbol) : 'Free'}</span>
                                </div>
                                <hr />
                                <div className="receipt-line total-line">
                                    <span>Grand Total</span>
                                    <strong>{money(selectedOrder.total, symbol)}</strong>
                                </div>
                                <div className="receipt-line">
                                    <span>Payment Method</span>
                                    <span>{selectedOrder.paymentMethod?.replaceAll('_', ' ')} ({selectedOrder.paymentStatus})</span>
                                </div>
                            </div>

                            <div className="receipt-footer-actions">
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={() => window.print()}
                                >
                                    <Printer size={15} /> Print Receipt
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-gold"
                                    onClick={() => {
                                        handleReorder(selectedOrder);
                                        setSelectedOrder(null);
                                    }}
                                >
                                    Re-Order Bulk Lot
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
