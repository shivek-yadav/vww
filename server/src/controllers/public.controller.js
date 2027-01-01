/** Business controllers for public. Route wiring is kept separately. */
import { z } from 'zod';
import { Category, MenuItem, GalleryImage, FAQ, Testimonial, PageContent, SiteSettings, Inquiry, Order, User, Coupon } from '../models/index.js';
import { wrap, parse, httpError, ensure, validId } from '../lib/utils.js';
import { computeOrderItemPricing } from '../services/pricing.service.js';
const publicSettings = (s) => s ? {
    restaurantName: s.restaurantName,
    tagline: s.tagline,
    phone: s.phone,
    email: s.email,
    address: s.address,
    city: s.city,
    mapUrl: s.mapUrl,
    instagram: s.instagram,
    facebook: s.facebook,
    youtube: s.youtube || 'https://www.youtube.com/@vijaywoollenwork',
    openingHours: s.openingHours,
    bookingEnabled: s.bookingEnabled,
    orderingEnabled: s.orderingEnabled,
    deliveryEnabled: s.deliveryEnabled,
    deliveryFee: s.deliveryFee,
    freeDeliveryThreshold: s.freeDeliveryThreshold,
    taxPercentage: s.taxPercentage,
    currencySymbol: s.currencySymbol || '₹',
    globalMarkupPercent: Number(s.globalMarkupPercent) || 0,
    globalDiscountPercent: Number(s.globalDiscountPercent) || 0,
    announcement: s.announcement,
    announcementEnabled: s.announcementEnabled,
    promoCode: s.promoCode,
    promoDiscount: s.promoDiscount,
    heroTitle: s.heroTitle,
    heroSubtitle: s.heroSubtitle,
    heroBadge: s.heroBadge,
    heroImage: s.heroImage,
    reservationMaxGuests: s.reservationMaxGuests
} : {};
const inquirySchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().max(150), phone: z.string().max(30).optional().default(''), subject: z.string().max(150).optional().default(''), message: z.string().trim().min(10).max(2500) });
export const get_settings_public = wrap(async (req, res) => res.json({ data: publicSettings(await SiteSettings.findOne({ key: 'primary' })) }));
export const get_categories = wrap(async (req, res) => res.json({ data: await Category.find({ published: true }).sort({ sortOrder: 1, name: 1 }).lean() }));
export const get_menu = wrap(async (req, res) => {
    const filter = { published: true };
    if (req.query.featured === 'true')
        filter.featured = true;
    if (req.query.category)
        filter.category = req.query.category;
    if (req.query.search)
        filter.name = { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 60), $options: 'i' };
    const data = await MenuItem.find(filter).populate('category', 'name slug').sort({ featured: -1, updatedAt: -1, name: 1 }).limit(500).lean();
    res.json({ data });
});
export const get_menu_slug = wrap(async (req, res) => {
    const isId = /^[0-9a-fA-F]{24}$/.test(req.params.slug);
    const filter = isId 
        ? { _id: req.params.slug, published: true } 
        : { slug: req.params.slug, published: true };
    const data = await MenuItem.findOne(filter).populate('category', 'name slug');
    if (!data)
        return res.status(404).json({ message: 'Product not found' });
    res.json({ data });
});
export const get_gallery = wrap(async (req, res) => res.json({ data: await GalleryImage.find({ published: true }).sort({ sortOrder: 1, createdAt: -1 }).lean() }));
export const get_faqs = wrap(async (req, res) => res.json({ data: await FAQ.find({ published: true }).sort({ sortOrder: 1 }).lean() }));
export const get_testimonials = wrap(async (req, res) => {
    const rows = await Testimonial.find({ published: true }).sort({ createdAt: -1 }).limit(24).lean();
    const clean = rows.filter(r => {
        const text = String(r.quote || r.comment || '').trim();
        const name = String(r.name || '').trim();
        return text.length >= 6 && !/test\s*mode/i.test(name);
    }).slice(0, 12);
    res.json({ data: clean });
});
export const get_pages_slug = wrap(async (req, res) => {
    const data = await PageContent.findOne({ slug: req.params.slug, published: true }).lean();
    if (!data)
        return res.status(404).json({ message: 'Page not found' });
    res.json({ data });
});
export const post_inquiries = wrap(async (req, res) => {
    const data = parse(inquirySchema, req.body);
    await Inquiry.create(data);
    res.status(201).json({ message: 'Thank you! We will get back to you shortly.' });
});

const orderItemSchema = z.object({
    id: z.string().trim().max(64).optional(),
    _id: z.string().trim().max(64).optional(),
    productId: z.string().trim().max(64).optional(),
    name: z.string().trim().max(200).optional(),
    quantity: z.coerce.number().int().min(1).max(50000),
    sizeBreakdown: z.record(z.string().max(40), z.coerce.number().int().min(0).max(50000)).optional(),
    customization: z.object({
        color: z.string().max(80).optional(),
        withEmbroidery: z.boolean().optional(),
        embroidery: z.boolean().optional(),
        note: z.string().max(500).optional(),
        instructions: z.string().max(500).optional()
    }).passthrough().optional()
});

const orderRequestSchema = z.object({
    items: z.array(orderItemSchema).min(1, 'At least one product item is required').max(100),
    fulfillment: z.enum(['road_transport', 'express_courier', 'factory_pickup', 'pickup', 'delivery']).optional().default('road_transport'),
    address: z.object({
        name: z.string().trim().max(120).optional(),
        orgName: z.string().trim().max(180).optional(),
        phone: z.string().trim().max(30).optional(),
        email: z.string().trim().max(150).optional(),
        line1: z.string().trim().max(300).optional(),
        city: z.string().trim().max(100).optional(),
        state: z.string().trim().max(100).optional(),
        pincode: z.string().trim().max(20).optional(),
        gstin: z.string().trim().max(30).optional(),
        transportPreference: z.string().trim().max(180).optional()
    }).optional(),
    institutionName: z.string().trim().max(180).optional(),
    contactPerson: z.string().trim().max(120).optional(),
    name: z.string().trim().max(120).optional(),
    phone: z.string().trim().max(30).optional(),
    email: z.string().trim().max(150).optional(),
    gstin: z.string().trim().max(30).optional(),
    notes: z.string().trim().max(1500).optional().default(''),
    promoCode: z.string().trim().max(50).optional(),
    paymentMethod: z.enum(['bank_transfer', 'advance_bilty', 'upi', 'pay_on_pickup', 'cash_on_delivery', 'upi_on_delivery', 'card_on_delivery']).optional().default('bank_transfer')
});

export const post_order_request = wrap(async (req, res) => {
    const d = parse(orderRequestSchema, req.body || {});
    const requestedIds = d.items.map(it => it.id || it._id || it.productId || '');
    ensure(requestedIds.every(validId), 400, 'Each order item must reference a valid catalog product');

    const uniqueIds = [...new Set(requestedIds)];
    const [dbProducts, activeSettings] = await Promise.all([
        MenuItem.find({ _id: { $in: uniqueIds }, published: true, available: true }).lean(),
        SiteSettings.findOne({ key: 'primary' }).lean()
    ]);
    const productById = new Map(dbProducts.map(p => [String(p._id), p]));

    const resolvedItems = d.items.map((it, idx) => {
        const prod = productById.get(requestedIds[idx]);
        ensure(prod, 400, 'One or more selected products are unavailable or no longer published');
        const hasEmbroidery = it.customization?.withEmbroidery === true;
        const { unitPrice: authoritativeUnitPrice } = computeOrderItemPricing(
            prod,
            it.sizeBreakdown,
            it.quantity,
            hasEmbroidery,
            activeSettings
        );
        return {
            product: prod._id,
            name: prod.name,
            quantity: it.quantity,
            price: authoritativeUnitPrice,
            sizeBreakdown: it.sizeBreakdown || {},
            customization: it.customization || {}
        };
    });

    const orderNumber = `VWW-${Date.now().toString().slice(-6)}`;
    const totalPieces = resolvedItems.reduce((acc, it) => acc + it.quantity, 0);
    const subtotal = Math.round(resolvedItems.reduce((acc, it) => acc + it.price * it.quantity, 0) * 100) / 100;

    let discount = 0;
    let appliedPromoCode = '';
    const requestedPromo = String(d.promoCode || '').trim().toUpperCase();
    if (requestedPromo) {
        const coupon = await Coupon.findOne({ code: requestedPromo, active: true }).lean();
        if (coupon && (!coupon.expiresAt || new Date(coupon.expiresAt) >= new Date()) && subtotal >= Number(coupon.minOrderValue || 0)) {
            const rawDiscount = (subtotal * Number(coupon.discountPercent || 0)) / 100;
            const cappedDiscount = Number(coupon.maxDiscount || 0) > 0 ? Math.min(rawDiscount, Number(coupon.maxDiscount)) : rawDiscount;
            discount = Math.round(Math.min(subtotal, cappedDiscount) * 100) / 100;
            appliedPromoCode = coupon.code;
        } else {
            const settings = (await SiteSettings.findOne({ key: 'primary' }).lean()) || (await SiteSettings.findOne().lean()) || {};
            if (settings.promoCode && settings.promoCode.trim().toUpperCase() === requestedPromo) {
                const pct = Number(settings.promoDiscount || 10);
                discount = Math.round(Math.min(subtotal, (subtotal * pct) / 100) * 100) / 100;
                appliedPromoCode = settings.promoCode.trim().toUpperCase();
            }
        }
    }
    const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

    const rawOrderEmail = d.address?.email || d.email || '';
    const normalizedOrderEmail = rawOrderEmail.toLowerCase().trim();
    let customerId = req.user?._id || null;
    if (!customerId && normalizedOrderEmail) {
        const existingUser = await User.findOne({ email: normalizedOrderEmail }).select('_id').lean();
        if (existingUser) customerId = existingUser._id;
    }

    const orderAddress = d.address ? {
        ...d.address,
        name: d.address.name || d.contactPerson || d.name || 'Direct Client',
        orgName: d.address.orgName || d.institutionName || '',
        phone: d.address.phone || d.phone || '',
        email: normalizedOrderEmail || d.address.email || '',
        gstin: (d.address.gstin || d.gstin || '').toUpperCase()
    } : {
        name: d.contactPerson || d.name || 'Direct Client',
        orgName: d.institutionName || '',
        phone: d.phone || '',
        email: normalizedOrderEmail,
        gstin: (d.gstin || '').toUpperCase(),
        line1: 'Direct Factory Dispatch',
        city: 'Ludhiana',
        state: 'Punjab',
        pincode: '141008'
    };

    const orderDoc = {
        orderNumber,
        customer: customerId,
        items: resolvedItems,
        fulfillment: d.fulfillment,
        address: orderAddress,
        notes: d.notes,
        subtotal,
        deliveryFee: 0,
        discount,
        promoCode: appliedPromoCode,
        total,
        totalPieces,
        paymentMethod: d.paymentMethod,
        paymentStatus: 'unpaid',
        status: 'placed'
    };

    const savedOrder = await Order.create(orderDoc);

    // Also log into CRM Inquiry leads for factory management
    try {
        const itemSummary = resolvedItems.map(it => `${it.name} (${it.quantity} pcs @ ₹${it.price})`).join(', ');
        await Inquiry.create({
            name: orderAddress.name || orderAddress.orgName || 'Wholesale Client',
            email: orderAddress.email || 'orders@vijaywoollenwork.com',
            phone: orderAddress.phone || '',
            subject: `Wholesale Order Request: ${orderNumber} - ${totalPieces} pcs (${orderAddress.orgName || 'Institutional Order'})`,
            message: `Institution: ${orderAddress.orgName || 'N/A'}\nContact: ${orderAddress.name}\nPhone: ${orderAddress.phone}\nDestination: ${orderAddress.city || ''}, ${orderAddress.state || ''} (PIN: ${orderAddress.pincode || ''})\nLogistics: ${d.fulfillment}\nPayment Preference: ${d.paymentMethod}\nItems:\n${itemSummary}\nSubtotal: ₹${subtotal}${discount ? `\nDiscount (${appliedPromoCode}): -₹${discount}` : ''}\nTotal: ₹${total}\nSpecial Notes: ${d.notes || 'None'}`
        });
    } catch (e) {
        // Non-blocking inquiry creation
    }

    res.status(201).json({
        message: 'Wholesale order request submitted successfully',
        data: savedOrder
    });
});

export const validate_coupon = wrap(async (req, res) => {
    const code = String(req.query.code || req.body?.code || '').trim().toUpperCase().slice(0, 50);
    if (!code) throw httpError(400, 'Please provide a coupon code');

    // Check Coupon model
    const coupon = await Coupon.findOne({ code, active: true }).lean();
    if (coupon && (!coupon.expiresAt || new Date(coupon.expiresAt) >= new Date())) {
        return res.json({
            valid: true,
            code: coupon.code,
            discountPercent: coupon.discountPercent,
            minOrderValue: coupon.minOrderValue || 0,
            description: coupon.description || `${coupon.discountPercent}% off on wholesale order`
        });
    }

    // Check SiteSettings fallback promoCode
    const settings = (await SiteSettings.findOne({ key: 'primary' }).lean()) || (await SiteSettings.findOne().lean()) || {};
    if (settings.promoCode && settings.promoCode.trim().toUpperCase() === code) {
        return res.json({
            valid: true,
            code: settings.promoCode.trim().toUpperCase(),
            discountPercent: Number(settings.promoDiscount || 10),
            minOrderValue: 0,
            description: 'Special Promotional Discount'
        });
    }

    throw httpError(404, 'Invalid or expired coupon code');
});

const xmlEsc = (val) => String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const get_sitemap_xml = wrap(async (req, res) => {
    const baseUrl = String(process.env.SITE_URL || 'https://vijaywoollenwork.com').replace(/\/+$/, '');
    const [categories, products] = await Promise.all([
        Category.find({ published: true }).sort({ sortOrder: 1, updatedAt: -1 }).lean(),
        MenuItem.find({ published: true }).sort({ updatedAt: -1 }).limit(1000).lean()
    ]);

    const today = new Date().toISOString().slice(0, 10);
    const urls = [];

    const staticRoutes = [
        { path: '/', changefreq: 'daily', priority: '1.0' },
        { path: '/products', changefreq: 'daily', priority: '0.95' },
        { path: '/wholesale-quote', changefreq: 'weekly', priority: '0.85' },
        { path: '/about', changefreq: 'weekly', priority: '0.8' },
        { path: '/showcase', changefreq: 'weekly', priority: '0.8' },
        { path: '/contact', changefreq: 'monthly', priority: '0.8' },
        { path: '/terms-and-conditions', changefreq: 'monthly', priority: '0.6' }
    ];

    for (const r of staticRoutes) {
        urls.push(
            `  <url>\n    <loc>${xmlEsc(`${baseUrl}${r.path}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
        );
    }

    // Categories sorted by newest product update so active categories lead sitemap indexing
    const catEntries = categories.map(cat => {
        const catItems = products.filter(p => String(p.category?._id || p.category) === String(cat._id));
        const latestTs = catItems.length > 0
            ? Math.max(...catItems.map(p => new Date(p.updatedAt || p.createdAt || 0).getTime()))
            : new Date(cat.updatedAt || cat.createdAt || Date.now()).getTime();
        return { cat, latestTs, count: catItems.length };
    }).sort((a, b) => b.latestTs - a.latestTs);

    for (const { cat, latestTs, count } of catEntries) {
        const lastmod = new Date(latestTs || Date.now()).toISOString().slice(0, 10);
        const catParam = cat.slug || cat._id;
        urls.push(
            `  <url>\n    <loc>${xmlEsc(`${baseUrl}/category/${catParam}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${count > 0 ? '0.92' : '0.75'}</priority>\n  </url>`
        );
    }

    for (const p of products) {
        const lastmod = new Date(p.updatedAt || p.createdAt || Date.now()).toISOString().slice(0, 10);
        const prodUrl = `${baseUrl}/products/${p.slug || p._id}`;
        const absImg = p.image
            ? (p.image.startsWith('http') ? p.image : `${baseUrl}${p.image.startsWith('/') ? '' : '/'}${encodeURI(p.image)}`)
            : '';
        const imgTag = absImg
            ? `\n    <image:image>\n      <image:loc>${xmlEsc(absImg)}</image:loc>\n      <image:title>${xmlEsc(p.name)}</image:title>\n    </image:image>`
            : '';
        urls.push(
            `  <url>\n    <loc>${xmlEsc(prodUrl)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>${imgTag}\n  </url>`
        );
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`;
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.send(xml);
});
