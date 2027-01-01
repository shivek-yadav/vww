/** Site visitor, cart, and user-action analytics controller. */
import { z } from 'zod';
import { AnalyticsEvent, Order, Booking, Inquiry } from '../models/index.js';
import { ANALYTICS_EVENTS } from '../models/AnalyticsEvent.model.js';
import { wrap, parse } from '../lib/utils.js';

const trackSchema = z.object({
    visitorId: z.string().trim().min(4).max(80),
    sessionId: z.string().trim().min(4).max(80),
    event: z.enum(ANALYTICS_EVENTS),
    path: z.string().trim().max(180).optional().default('/'),
    label: z.string().trim().max(200).optional().default(''),
    value: z.coerce.number().min(0).max(100000000).optional().default(0),
    device: z.enum(['mobile', 'tablet', 'desktop']).optional(),
    referrer: z.string().trim().max(250).optional().default('')
});

function detectDevice(req, explicitDevice) {
    if (explicitDevice) return explicitDevice;
    const ua = String(req.headers['user-agent'] || '').toLowerCase();
    if (/ipad|tablet|playbook|silk/.test(ua)) return 'tablet';
    if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(ua)) return 'mobile';
    return 'desktop';
}

function normalizeReferrer(raw) {
    const str = String(raw || '').trim();
    if (!str || str === 'direct') return 'direct';
    try {
        const u = new URL(str.startsWith('http') ? str : `https://${str}`);
        const host = u.hostname.replace(/^www\./, '').toLowerCase();
        if (!host || host.includes('vijaywoollenwork.com') || host.includes('vijaywoollenwork.in') || host.includes('localhost')) return 'direct';
        return host.slice(0, 120);
    } catch {
        return str.slice(0, 120);
    }
}

const EVENT_DISPLAY_LABELS = {
    page_view: 'Page Views',
    view_category: 'Category Viewed',
    view_product: 'Product Details Viewed',
    add_to_cart: 'Added to Quote Cart',
    remove_from_cart: 'Removed from Cart',
    view_cart: 'Visited Cart Page',
    begin_checkout: 'Visited Checkout Page',
    place_order: 'Wholesale Order Submitted',
    submit_inquiry: 'Bulk Quote / Inquiry Sent',
    request_sample: 'Sample Swatch Requested',
    whatsapp_click: 'WhatsApp Button Clicked',
    call_click: 'Phone Call Clicked',
    download_catalog: 'PDF Catalog Downloaded',
    search_catalog: 'Catalog Searched'
};

export const track_event = wrap(async (req, res) => {
    const data = parse(trackSchema, req.body);

    // Ignore admin panel hits so owner/staff traffic doesn't skew storefront metrics
    if (data.path.startsWith('/admin')) {
        return res.status(202).json({ ok: true, skipped: true });
    }

    await AnalyticsEvent.create({
        visitorId: data.visitorId,
        sessionId: data.sessionId,
        event: data.event,
        path: data.path.split('?')[0] || '/',
        label: data.label,
        value: Number(data.value) || 0,
        device: detectDevice(req, data.device),
        referrer: normalizeReferrer(data.referrer),
        ...(req.user?._id ? { user: req.user._id } : {})
    });

    res.status(202).json({ ok: true });
});

export const get_admin_analytics = wrap(async (req, res) => {
    const rawDays = String(req.query.days || '7').toLowerCase();
    const days = rawDays === 'all' ? 365 : Math.min(90, Math.max(1, parseInt(rawDays, 10) || 7));

    const nowMs = Date.now();
    const nowIST = new Date(nowMs + 330 * 60000);
    const todayStartIST = new Date(Date.UTC(nowIST.getUTCFullYear(), nowIST.getUTCMonth(), nowIST.getUTCDate()) - 330 * 60000);
    const todayKeyIST = nowIST.toISOString().slice(0, 10);
    const windowStart = rawDays === 'all'
        ? new Date(0)
        : new Date(todayStartIST.getTime() - (days - 1) * 86400000);

    const trendDays = Math.min(days, 30);
    const dayMap = {};
    for (let i = trendDays - 1; i >= 0; i--) {
        const d = new Date(nowMs - i * 86400000 + 330 * 60000);
        const key = d.toISOString().slice(0, 10);
        dayMap[key] = {
            date: key,
            visitorsSet: new Set(),
            pageViews: 0,
            addToCart: 0,
            checkout: 0,
            leads: 0
        };
    }

    const queryFilter = rawDays === 'all' ? {} : { createdAt: { $gte: windowStart } };
    const events = (await AnalyticsEvent.find(queryFilter).sort({ createdAt: -1 }).limit(25000).lean()) || [];

    const allVisitors = new Set();
    const todayVisitors = new Set();
    const allSessions = new Set();
    const categoryVisitors = new Set();
    const productVisitors = new Set();
    const addToCartVisitors = new Set();
    const cartVisitors = new Set();
    const checkoutVisitors = new Set();
    const converterVisitors = new Set();

    const actionStats = {};
    const pageMap = {};
    const cartProductMap = {};
    const viewedProductMap = {};
    const deviceCount = { mobile: 0, desktop: 0, tablet: 0 };
    const sourceVisitors = {};

    let pageViews = 0;
    let pageViewsToday = 0;
    let addToCartEvents = 0;
    let cartPageVisits = 0;
    let checkoutVisits = 0;
    let whatsappClicks = 0;
    let callClicks = 0;
    let catalogDownloads = 0;
    let searchesCount = 0;
    let trackedOrders = 0;
    let trackedInquiries = 0;
    let trackedSamples = 0;

    for (const ev of events) {
        const created = new Date(ev.createdAt || Date.now());
        const istDateKey = new Date(created.getTime() + 330 * 60000).toISOString().slice(0, 10);
        const vid = String(ev.visitorId || ev.sessionId || '');
        const sid = String(ev.sessionId || vid);
        const path = String(ev.path || '/');
        const label = String(ev.label || '').trim();
        const type = String(ev.event || 'page_view');

        if (vid) {
            allVisitors.add(vid);
            if (istDateKey === todayKeyIST) todayVisitors.add(vid);
        }
        if (sid) allSessions.add(sid);

        // Action tally
        if (!actionStats[type]) {
            actionStats[type] = {
                event: type,
                label: EVENT_DISPLAY_LABELS[type] || type,
                count: 0,
                visitorsSet: new Set()
            };
        }
        actionStats[type].count += 1;
        if (vid) actionStats[type].visitorsSet.add(vid);

        // Device & Source (count once per page_view/event)
        const dev = deviceCount[ev.device] !== undefined ? ev.device : 'desktop';
        if (type === 'page_view') {
            deviceCount[dev] += 1;
            const src = ev.referrer || 'direct';
            if (!sourceVisitors[src]) sourceVisitors[src] = { source: src, visits: 0, visitorsSet: new Set() };
            sourceVisitors[src].visits += 1;
            if (vid) sourceVisitors[src].visitorsSet.add(vid);
        }

        const dayBucket = dayMap[istDateKey];
        if (dayBucket && vid) dayBucket.visitorsSet.add(vid);

        switch (type) {
            case 'page_view':
                pageViews += 1;
                if (istDateKey === todayKeyIST) pageViewsToday += 1;
                if (!pageMap[path]) pageMap[path] = { path, views: 0, visitorsSet: new Set() };
                pageMap[path].views += 1;
                if (vid) pageMap[path].visitorsSet.add(vid);
                if (path === '/cart') {
                    cartPageVisits += 1;
                    if (vid) cartVisitors.add(vid);
                }
                if (path === '/checkout') {
                    checkoutVisits += 1;
                    if (vid) checkoutVisitors.add(vid);
                    if (dayBucket) dayBucket.checkout += 1;
                }
                if (dayBucket) dayBucket.pageViews += 1;
                break;
            case 'view_category':
                if (vid) categoryVisitors.add(vid);
                break;
            case 'view_product':
                if (vid) productVisitors.add(vid);
                if (label) {
                    if (!viewedProductMap[label]) viewedProductMap[label] = { name: label, views: 0, visitorsSet: new Set() };
                    viewedProductMap[label].views += 1;
                    if (vid) viewedProductMap[label].visitorsSet.add(vid);
                }
                break;
            case 'add_to_cart':
                addToCartEvents += 1;
                if (vid) addToCartVisitors.add(vid);
                if (dayBucket) dayBucket.addToCart += 1;
                if (label) {
                    if (!cartProductMap[label]) cartProductMap[label] = { name: label, addCount: 0, pieces: 0 };
                    cartProductMap[label].addCount += 1;
                    cartProductMap[label].pieces += Number(ev.value) || 1;
                }
                break;
            case 'view_cart':
                cartPageVisits += 1;
                if (vid) cartVisitors.add(vid);
                break;
            case 'begin_checkout':
                checkoutVisits += 1;
                if (vid) checkoutVisitors.add(vid);
                if (dayBucket) dayBucket.checkout += 1;
                break;
            case 'place_order':
                trackedOrders += 1;
                if (vid) converterVisitors.add(vid);
                if (dayBucket) dayBucket.leads += 1;
                break;
            case 'submit_inquiry':
                trackedInquiries += 1;
                if (vid) converterVisitors.add(vid);
                if (dayBucket) dayBucket.leads += 1;
                break;
            case 'request_sample':
                trackedSamples += 1;
                if (vid) converterVisitors.add(vid);
                if (dayBucket) dayBucket.leads += 1;
                break;
            case 'whatsapp_click':
                whatsappClicks += 1;
                if (vid) converterVisitors.add(vid);
                if (dayBucket) dayBucket.leads += 1;
                break;
            case 'call_click':
                callClicks += 1;
                if (vid) converterVisitors.add(vid);
                break;
            case 'download_catalog':
                catalogDownloads += 1;
                break;
            case 'search_catalog':
                searchesCount += 1;
                break;
            default:
                break;
        }
    }

    // Also inspect real persisted DB orders, inquiries, and sample requests in the window
    const [dbOrdersCount, dbInquiriesCount, dbSamplesCount] = await Promise.all([
        Order.countDocuments(rawDays === 'all' ? {} : { createdAt: { $gte: windowStart } }),
        Inquiry.countDocuments(rawDays === 'all' ? {} : { createdAt: { $gte: windowStart } }),
        Booking.countDocuments(rawDays === 'all' ? {} : { createdAt: { $gte: windowStart } })
    ]);

    const ordersCompleted = Math.max(trackedOrders, dbOrdersCount || 0);
    const inquiriesSubmitted = Math.max(trackedInquiries, dbInquiriesCount || 0);
    const samplesRequested = Math.max(trackedSamples, dbSamplesCount || 0);

    const uniqueVisitors = allVisitors.size;
    const browsingProductVisitors = new Set([...categoryVisitors, ...productVisitors, ...addToCartVisitors]).size;
    const cartOrCheckoutVisitors = new Set([...cartVisitors, ...checkoutVisitors]).size;

    const funnel = [
        {
            step: 'Visited Website',
            visitors: uniqueVisitors,
            actions: pageViews
        },
        {
            step: 'Browsed Category / Product',
            visitors: browsingProductVisitors,
            actions: (actionStats.view_category?.count || 0) + (actionStats.view_product?.count || 0)
        },
        {
            step: 'Added Item to Cart',
            visitors: addToCartVisitors.size,
            actions: addToCartEvents
        },
        {
            step: 'Went to Cart / Checkout',
            visitors: cartOrCheckoutVisitors,
            actions: cartPageVisits + checkoutVisits
        },
        {
            step: 'Submitted Order / Quote / WhatsApp',
            visitors: converterVisitors.size,
            actions: ordersCompleted + inquiriesSubmitted + samplesRequested + whatsappClicks
        }
    ];

    res.json({
        data: {
            days: rawDays === 'all' ? 'all' : days,
            summary: {
                uniqueVisitors,
                uniqueVisitorsToday: todayVisitors.size,
                totalSessions: allSessions.size,
                totalEvents: events.length,
                pageViews,
                pageViewsToday,
                addToCartEvents,
                addToCartVisitors: addToCartVisitors.size,
                cartPageVisits,
                cartVisitors: cartVisitors.size,
                checkoutVisits,
                checkoutVisitors: checkoutVisitors.size,
                ordersCompleted,
                inquiriesSubmitted,
                samplesRequested,
                whatsappClicks,
                callClicks,
                catalogDownloads,
                searchesCount,
                cartRate: uniqueVisitors > 0 ? Number(((addToCartVisitors.size / uniqueVisitors) * 100).toFixed(1)) : 0,
                checkoutRate: uniqueVisitors > 0 ? Number(((cartOrCheckoutVisitors / uniqueVisitors) * 100).toFixed(1)) : 0
            },
            funnel,
            actionBreakdown: Object.values(actionStats)
                .map(a => ({ event: a.event, label: a.label, count: a.count, uniqueVisitors: a.visitorsSet.size }))
                .sort((a, b) => b.count - a.count),
            topPages: Object.values(pageMap)
                .map(p => ({ path: p.path, views: p.views, uniqueVisitors: p.visitorsSet.size }))
                .sort((a, b) => b.views - a.views)
                .slice(0, 12),
            topCartProducts: Object.values(cartProductMap)
                .sort((a, b) => b.addCount - a.addCount || b.pieces - a.pieces)
                .slice(0, 10),
            topViewedProducts: Object.values(viewedProductMap)
                .map(v => ({ name: v.name, views: v.views, uniqueVisitors: v.visitorsSet.size }))
                .sort((a, b) => b.views - a.views)
                .slice(0, 10),
            deviceBreakdown: deviceCount,
            trafficSources: Object.values(sourceVisitors)
                .map(s => ({ source: s.source, visits: s.visits, uniqueVisitors: s.visitorsSet.size }))
                .sort((a, b) => b.visits - a.visits)
                .slice(0, 8),
            dailyTrend: Object.values(dayMap).map(d => ({
                date: d.date,
                visitors: d.visitorsSet.size,
                pageViews: d.pageViews,
                addToCart: d.addToCart,
                checkout: d.checkout,
                leads: d.leads
            })),
            recentActions: events.slice(0, 20).map(e => ({
                _id: e._id,
                event: e.event,
                eventLabel: EVENT_DISPLAY_LABELS[e.event] || e.event,
                path: e.path,
                label: e.label,
                value: e.value,
                device: e.device,
                referrer: e.referrer,
                createdAt: e.createdAt
            }))
        }
    });
});
