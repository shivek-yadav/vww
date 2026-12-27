import { useState } from 'react';
import {
    ClipboardCheck,
    ShoppingBag,
    IndianRupee,
    Users,
    Eye,
    ShoppingCart,
    MousePointerClick,
    MessageCircle,
    Phone,
    Download,
    TrendingUp,
    RefreshCw,
    Monitor,
    Smartphone
} from 'lucide-react';
import { money } from '../../../api';
import { Loading, Empty, Status, useFetch } from '../../../components/UI';
import { AdminHeading, Card, AdminTable } from '../components/AdminShared';

export function AdminReports() {
    const [days, setDays] = useState('7');
    const { data, loading, error } = useFetch('/admin/reports', {});
    const {
        data: analytics,
        loading: analyticsLoading,
        reload: reloadAnalytics
    } = useFetch(`/admin/analytics?days=${days}`, null);

    const max = Math.max(1, ...(data.topDishes || []).map(x => x.quantity));
    const rev = (data.revenueByDay || []).reduce((a, x) => a + x.revenue, 0);
    const summary = analytics?.summary || {};
    const funnel = analytics?.funnel || [];
    const funnelBase = Math.max(1, funnel[0]?.visitors || 1);
    const deviceBreakdown = analytics?.deviceBreakdown || { mobile: 0, desktop: 0, tablet: 0 };
    const totalDeviceViews = Math.max(1, (deviceBreakdown.mobile || 0) + (deviceBreakdown.desktop || 0) + (deviceBreakdown.tablet || 0));

    return (
        <>
            <AdminHeading
                title="Full Site Analytics & Factory Reports"
                subtitle="Track visitors, cart additions, checkout drop-offs, button actions, WhatsApp clicks, and wholesale order revenue."
                action={
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                        {[
                            { val: '7', label: '7 Days' },
                            { val: '30', label: '30 Days' },
                            { val: 'all', label: 'All Time' }
                        ].map(opt => (
                            <button
                                key={opt.val}
                                type="button"
                                onClick={() => setDays(opt.val)}
                                style={{
                                    padding: '8px 14px',
                                    borderRadius: '8px',
                                    border: '1px solid',
                                    borderColor: days === opt.val ? '#1e3a8a' : '#cbd5e1',
                                    background: days === opt.val ? '#1e3a8a' : '#ffffff',
                                    color: days === opt.val ? '#ffffff' : '#334155',
                                    fontSize: '12.5px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                {opt.label}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={reloadAnalytics}
                            className="admin-secondary"
                            style={{ padding: '8px 12px', gap: '6px' }}
                        >
                            <RefreshCw size={14} /> Refresh
                        </button>
                    </div>
                }
            />

            {/* SITE VISITOR, CART & USER ACTION ANALYTICS */}
            {analyticsLoading && !analytics ? (
                <Loading label="Loading visitor & funnel analytics..." />
            ) : (
                <>
                    <div className="admin-stats" style={{ marginBottom: '20px' }}>
                        <div className="stat-card">
                            <div className="stat-icon"><Users size={22} /></div>
                            <div>
                                <small>Unique Site Visitors</small>
                                <strong>{summary.uniqueVisitors || 0}</strong>
                                <span style={{ display: 'block', fontSize: '11px', color: '#16a34a', fontWeight: '700' }}>
                                    {summary.uniqueVisitorsToday || 0} visited today
                                </span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><Eye size={22} /></div>
                            <div>
                                <small>Total Page Views</small>
                                <strong>{summary.pageViews || 0}</strong>
                                <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                                    {summary.pageViewsToday || 0} views today · {summary.totalSessions || 0} sessions
                                </span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><ShoppingCart size={22} /></div>
                            <div>
                                <small>Added to Quote Cart</small>
                                <strong>{summary.addToCartVisitors || 0} users</strong>
                                <span style={{ display: 'block', fontSize: '11px', color: '#1e3a8a', fontWeight: '700' }}>
                                    {summary.addToCartEvents || 0} cart-add clicks ({summary.cartRate || 0}% rate)
                                </span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><TrendingUp size={22} /></div>
                            <div>
                                <small>Went to Cart / Checkout</small>
                                <strong>{summary.cartVisitors || 0} Cart · {summary.checkoutVisitors || 0} Checkout</strong>
                                <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                                    {summary.cartPageVisits || 0} cart views · {summary.checkoutVisits || 0} checkout visits
                                </span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><ShoppingBag size={22} /></div>
                            <div>
                                <small>Orders &amp; Leads</small>
                                <strong>{summary.ordersCompleted || 0} Orders</strong>
                                <span style={{ display: 'block', fontSize: '11px', color: '#64748b' }}>
                                    {summary.inquiriesSubmitted || 0} inquiries · {summary.samplesRequested || 0} samples
                                </span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><MessageCircle size={22} /></div>
                            <div>
                                <small>WhatsApp, Calls &amp; PDF</small>
                                <strong>{(summary.whatsappClicks || 0) + (summary.callClicks || 0)} clicks</strong>
                                <span style={{ display: 'block', fontSize: '11px', color: '#15803d', fontWeight: '700' }}>
                                    {summary.whatsappClicks || 0} WhatsApp · {summary.callClicks || 0} Calls · {summary.catalogDownloads || 0} PDF
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* CONVERSION FUNNEL & ACTION BREAKDOWN */}
                    <div className="admin-dash-grid" style={{ marginBottom: '22px' }}>
                        <Card title="Buyer Conversion Funnel (Visit → Cart → Order)">
                            {funnel.length ? (
                                <div className="bar-list">
                                    {funnel.map((step, idx) => {
                                        const pct = Math.min(100, Math.round(((step.visitors || 0) / funnelBase) * 100));
                                        return (
                                            <div key={step.step}>
                                                <div className="bar-label">
                                                    <strong>{idx + 1}. {step.step}</strong>
                                                    <span>{step.visitors} visitors · {step.actions} actions ({pct}%)</span>
                                                </div>
                                                <div className="bar-track">
                                                    <span style={{ width: `${Math.max(step.visitors > 0 ? 4 : 0, pct)}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <Empty title="No funnel data yet" text="Buyer journeys will populate automatically as visitors browse and add items." />
                            )}
                        </Card>

                        <Card title="User Actions Performed Across Site">
                            {analytics?.actionBreakdown?.length ? (
                                <AdminTable
                                    rows={analytics.actionBreakdown}
                                    columns={[
                                        { label: 'User Action', render: x => <strong>{x.label}</strong> },
                                        { key: 'count', label: 'Total Times' },
                                        { key: 'uniqueVisitors', label: 'Unique Visitors' }
                                    ]}
                                />
                            ) : (
                                <Empty title="No tracked actions yet" text="Clicks on WhatsApp, Add to Cart, Catalog PDF, Checkout, and Inquiries will appear here." />
                            )}
                        </Card>
                    </div>

                    {/* PAGES, TOP CART PRODUCTS, DEVICES & SOURCES */}
                    <div className="admin-dash-grid" style={{ marginBottom: '22px' }}>
                        <Card title="Most Visited Pages">
                            {analytics?.topPages?.length ? (
                                <AdminTable
                                    rows={analytics.topPages}
                                    columns={[
                                        { label: 'Page URL', render: x => <code>{x.path}</code> },
                                        { key: 'views', label: 'Page Views' },
                                        { key: 'uniqueVisitors', label: 'Visitors' }
                                    ]}
                                />
                            ) : (
                                <Empty title="No page views recorded" text="Storefront page views will appear here in real time." />
                            )}
                        </Card>

                        <Card title="Top Products Added to Cart & Viewed">
                            {analytics?.topCartProducts?.length ? (
                                <AdminTable
                                    rows={analytics.topCartProducts}
                                    columns={[
                                        { label: 'Product Name (Cart Adds)', render: x => <strong>{x.name}</strong> },
                                        { key: 'addCount', label: 'Add Clicks' },
                                        { label: 'Total Pieces', render: x => `${x.pieces} pcs` }
                                    ]}
                                />
                            ) : analytics?.topViewedProducts?.length ? (
                                <AdminTable
                                    rows={analytics.topViewedProducts}
                                    columns={[
                                        { label: 'Most Viewed Product', render: x => <strong>{x.name}</strong> },
                                        { key: 'views', label: 'Views' },
                                        { key: 'uniqueVisitors', label: 'Visitors' }
                                    ]}
                                />
                            ) : (
                                <Empty title="No product interactions yet" text="Products viewed and added to cart will appear here." />
                            )}
                        </Card>
                    </div>

                    <div className="admin-dash-grid" style={{ marginBottom: '28px' }}>
                        <Card title="Daily Visitor & Cart Trend (IST)">
                            {analytics?.dailyTrend?.length ? (
                                <AdminTable
                                    rows={[...analytics.dailyTrend].reverse()}
                                    columns={[
                                        { key: 'date', label: 'Date' },
                                        { key: 'visitors', label: 'Visitors' },
                                        { key: 'pageViews', label: 'Views' },
                                        { key: 'addToCart', label: 'Cart Adds' },
                                        { key: 'checkout', label: 'Checkout' },
                                        { key: 'leads', label: 'Orders/WA' }
                                    ]}
                                />
                            ) : (
                                <Empty title="No daily activity yet" text="Daily visitor statistics will render here." />
                            )}
                        </Card>

                        <Card title="Devices & Traffic Sources">
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px', marginBottom: '16px' }}>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                                    <Smartphone size={18} color="#1e3a8a" style={{ margin: '0 auto 4px' }} />
                                    <small style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>Mobile</small>
                                    <strong style={{ fontSize: '16px', color: '#0f172a' }}>
                                        {Math.round(((deviceBreakdown.mobile || 0) / totalDeviceViews) * 100)}%
                                    </strong>
                                    <small style={{ display: 'block', fontSize: '10.5px', color: '#64748b' }}>({deviceBreakdown.mobile || 0})</small>
                                </div>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                                    <Monitor size={18} color="#1e3a8a" style={{ margin: '0 auto 4px' }} />
                                    <small style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>Desktop</small>
                                    <strong style={{ fontSize: '16px', color: '#0f172a' }}>
                                        {Math.round(((deviceBreakdown.desktop || 0) / totalDeviceViews) * 100)}%
                                    </strong>
                                    <small style={{ display: 'block', fontSize: '10.5px', color: '#64748b' }}>({deviceBreakdown.desktop || 0})</small>
                                </div>
                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                                    <MousePointerClick size={18} color="#1e3a8a" style={{ margin: '0 auto 4px' }} />
                                    <small style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: '700' }}>Tablet</small>
                                    <strong style={{ fontSize: '16px', color: '#0f172a' }}>
                                        {Math.round(((deviceBreakdown.tablet || 0) / totalDeviceViews) * 100)}%
                                    </strong>
                                    <small style={{ display: 'block', fontSize: '10.5px', color: '#64748b' }}>({deviceBreakdown.tablet || 0})</small>
                                </div>
                            </div>

                            {analytics?.trafficSources?.length ? (
                                <AdminTable
                                    rows={analytics.trafficSources}
                                    columns={[
                                        { label: 'Traffic Source / Referrer', render: x => <strong>{x.source === 'direct' ? 'Direct / Bookmark' : x.source}</strong> },
                                        { key: 'visits', label: 'Views' },
                                        { key: 'uniqueVisitors', label: 'Visitors' }
                                    ]}
                                />
                            ) : null}
                        </Card>
                    </div>
                </>
            )}

            {/* EXISTING FACTORY REVENUE & ORDERS ANALYTICS */}
            {loading ? (
                <Loading />
            ) : error ? (
                <Empty text={error} />
            ) : (
                <>
                    <div className="admin-stats">
                        <div className="stat-card">
                            <div className="stat-icon"><IndianRupee size={22} /></div>
                            <div>
                                <small>Paid Revenue (all time)</small>
                                <strong>{money(rev)}</strong>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><ShoppingBag size={22} /></div>
                            <div>
                                <small>Paid Wholesale Orders</small>
                                <strong>{data.revenueByDay?.reduce((a, x) => a + x.orders, 0) || 0}</strong>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon"><ClipboardCheck size={22} /></div>
                            <div>
                                <small>Sample & Quote Requests</small>
                                <strong>{data.bookings?.reduce((a, x) => a + x.count, 0) || 0}</strong>
                            </div>
                        </div>
                    </div>

                    <div className="admin-dash-grid">
                        <Card title="Top Manufacturing Products">
                            {data.topDishes?.length ? (
                                <div className="bar-list">
                                    {data.topDishes.map(x => (
                                        <div key={x._id}>
                                            <div className="bar-label">
                                                <strong>{x._id}</strong>
                                                <span>{x.quantity} orders · {money(x.revenue)}</span>
                                            </div>
                                            <div className="bar-track">
                                                <span style={{ width: `${(x.quantity / max) * 100}%` }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Empty title="No sales yet" text="Your most popular uniform and apparel products will show up here." />
                            )}
                        </Card>

                        <Card title="Wholesale Order Status Breakdown">
                            <div className="report-status-list">
                                {data.statuses?.map(x => (
                                    <div key={x._id}>
                                        <Status value={x._id} />
                                        <strong>{x.count}</strong>
                                    </div>
                                ))}
                            </div>
                            <h3 className="report-mini-title">Sample Request Status Breakdown</h3>
                            <div className="report-status-list">
                                {data.bookings?.map(x => (
                                    <div key={x._id}>
                                        <Status value={x._id} />
                                        <strong>{x.count}</strong>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>

                    <Card title="Revenue by Day (Paid Wholesale Orders)">
                        <AdminTable
                            rows={data.revenueByDay || []}
                            columns={[
                                { key: '_id', label: 'Date' },
                                { key: 'orders', label: 'Paid Orders' },
                                { label: 'Revenue', render: x => money(x.revenue) }
                            ]}
                        />
                    </Card>
                </>
            )}
        </>
    );
}
