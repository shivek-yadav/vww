/** Admin settings controllers. */
import { z } from 'zod';
import { SiteSettings } from '../../models/index.js';
import { wrap, parse, isSafeUrl } from '../../lib/utils.js';
import { log } from '../../services/audit.service.js';

const safeUrlField = (maxLen) =>
    z.string().trim().max(maxLen).refine(isSafeUrl, { message: 'URL must start with https://, http://, or /' }).optional();

export const get_settings = wrap(async (req, res) => res.json({ data: await SiteSettings.findOne({ key: 'primary' }) }));
export const patch_settings = wrap(async (req, res) => {
    const schema = z.object({
        restaurantName: z.string().max(150).optional(),
        tagline: z.string().max(250).optional(),
        phone: z.string().max(30).optional(),
        email: z.string().email().optional(),
        address: z.string().max(300).optional(),
        city: z.string().max(100).optional(),
        mapUrl: safeUrlField(2000),
        instagram: safeUrlField(500),
        facebook: safeUrlField(500),
        youtube: safeUrlField(500),
        openingHours: z.array(z.object({ day: z.string(), open: z.string(), close: z.string(), closed: z.boolean().optional() })).max(7).optional(),
        bookingEnabled: z.boolean().optional(),
        orderingEnabled: z.boolean().optional(),
        deliveryEnabled: z.boolean().optional(),
        deliveryFee: z.number().min(0).optional(),
        freeDeliveryThreshold: z.number().min(0).optional(),
        taxPercentage: z.number().min(0).max(100).optional(),
        currencySymbol: z.string().max(10).optional(),
        globalMarkupPercent: z.coerce.number().min(0).max(300).optional(),
        globalDiscountPercent: z.coerce.number().min(0).max(90).optional(),
        announcement: z.string().max(500).optional(),
        announcementEnabled: z.boolean().optional(),
        promoCode: z.string().max(50).optional(),
        promoDiscount: z.number().min(0).max(100).optional(),
        heroTitle: z.string().max(200).optional(),
        heroSubtitle: z.string().max(300).optional(),
        heroBadge: z.string().max(100).optional(),
        heroImage: safeUrlField(1000),
        reservationMaxGuests: z.number().int().min(1).max(10000).optional(),
        minReservationLeadHours: z.number().min(0).max(72).optional()
    });
    const d = parse(schema, req.body);
    const record = await SiteSettings.findOneAndUpdate({ key: 'primary' }, { $set: d }, { new: true, upsert: true, runValidators: true });
    await log(req, 'update', 'settings', record._id);
    res.json({ data: record, message: 'Settings saved' });
});
