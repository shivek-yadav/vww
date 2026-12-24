import { z } from 'zod';
import { Order, MenuItem, Category } from '../../models/index.js';
import { ensure, validId, pick, slug, parse, isSafeUrl } from '../../lib/utils.js';
import { log } from '../../services/audit.service.js';

const toBool = (val, fallback) => {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val !== 0;
    if (typeof val === 'string') {
        const s = val.trim().toLowerCase();
        if (['true', '1', 'yes', 'y', 'active', 'on'].includes(s)) return true;
        if (['false', '0', 'no', 'n', 'inactive', 'off'].includes(s)) return false;
    }
    return fallback;
};

const isSafeImageRef = isSafeUrl;

const parseBulkSizeRates = (raw) => {
    if (Array.isArray(raw)) return normalizeSizeRates(raw);
    const text = String(raw || '').trim();
    if (!text) return null;
    if (text === '[]') return [];
    if (text.startsWith('[')) {
        try {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed)) return normalizeSizeRates(parsed);
        } catch {
            // fall through to delimited string parser
        }
    }
    const parts = text.split(/[|\n;]+/).map(s => s.trim()).filter(Boolean);
    const rows = [];
    for (const part of parts) {
        const m = part.match(/^(.*?)\s*[:=]\s*₹?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:\(([^)]*)\))?$/);
        if (m) {
            rows.push({
                size: m[1].trim(),
                rate: Number(m[2]),
                chest: String(m[3] || '').trim()
            });
        }
    }
    return rows.length > 0 ? normalizeSizeRates(rows) : null;
};

/** Bulk create/upsert products for Admin Product Catalog (max 500 per batch). */
export const post_menu_bulk = async (req, res) => {
    const body = parse(z.object({
        mode: z.enum(['upsert', 'skip_existing', 'create_unique']).optional().default('upsert'),
        defaultCategoryId: z.string().optional().default(''),
        items: z.array(z.record(z.any())).min(1, 'Provide at least 1 product').max(500, 'Maximum 500 products per upload')
    }), req.body || {});

    const categories = await Category.find().lean();
    const catById = new Map();
    const catBySlug = new Map();
    const catByName = new Map();

    for (const c of categories) {
        catById.set(String(c._id), c);
        if (c.slug) catBySlug.set(String(c.slug).trim().toLowerCase(), c);
        if (c.name) catByName.set(String(c.name).trim().toLowerCase(), c);
    }

    const resolveCategory = (rawCat) => {
        const key = String(rawCat || '').trim();
        if (key) {
            if (catById.has(key)) return catById.get(key);
            const lower = key.toLowerCase();
            if (catBySlug.has(lower)) return catBySlug.get(lower);
            if (catByName.has(lower)) return catByName.get(lower);
            const slugified = slug(key);
            if (catBySlug.has(slugified)) return catBySlug.get(slugified);
        }
        if (body.defaultCategoryId && catById.has(String(body.defaultCategoryId).trim())) {
            return catById.get(String(body.defaultCategoryId).trim());
        }
        return null;
    };

    const existingItems = await MenuItem.find().lean();
    const existingBySlug = new Map();
    for (const item of existingItems) {
        if (item.slug) existingBySlug.set(String(item.slug).toLowerCase(), item);
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors = [];

    for (let i = 0; i < body.items.length; i++) {
        const row = body.items[i] || {};
        const rowNum = i + 1;
        const name = String(row.name || row.title || '').trim();

        if (!name || name.length < 2) {
            errors.push({ row: rowNum, name: name || '(empty)', error: 'Product name must be at least 2 characters' });
            continue;
        }

        const parsedSizeRates = parseBulkSizeRates(row.sizeRates);
        let rawPrice = row.price !== undefined && row.price !== '' ? Number(String(row.price).replace(/[^0-9.-]/g, '')) : NaN;
        if ((!Number.isFinite(rawPrice) || rawPrice < 0) && Array.isArray(parsedSizeRates) && parsedSizeRates.length > 0) {
            rawPrice = Math.min(...parsedSizeRates.map(r => r.rate));
        }
        if (!Number.isFinite(rawPrice) || rawPrice < 0) {
            errors.push({ row: rowNum, name, error: 'Valid non-negative wholesale price is required' });
            continue;
        }

        const matchedCat = resolveCategory(row.category || row.categoryId || row.categoryName);
        if (!matchedCat) {
            errors.push({ row: rowNum, name, error: `Unknown category "${row.category || ''}". Choose a valid category or set a default category.` });
            continue;
        }

        const image = String(row.image || '').trim();
        if (!isSafeImageRef(image)) {
            errors.push({ row: rowNum, name, error: 'Image URL must start with https://, http://, or /' });
            continue;
        }

        const baseSlug = slug(row.slug || name);
        if (!baseSlug) {
            errors.push({ row: rowNum, name, error: 'Could not derive valid product slug from name' });
            continue;
        }

        const moqRaw = row.prepMinutes ?? row.moq ?? row.MOQ;
        const prepMinutes = moqRaw !== undefined && moqRaw !== '' && Number.isFinite(Number(moqRaw)) && Number(moqRaw) >= 1
            ? Math.round(Number(moqRaw))
            : 50;

        const description = String(row.description || '').trim() || `${name} - Direct factory wholesale supply from Vijay Woollen Work, Ludhiana.`;

        const mrpRaw = row.mrp !== undefined && row.mrp !== '' ? Number(String(row.mrp).replace(/[^0-9.-]/g, '')) : 0;
        const discRaw = row.discountPercent !== undefined && row.discountPercent !== '' ? Number(String(row.discountPercent).replace(/[^0-9.-]/g, '')) : 0;

        const payload = {
            name: name.slice(0, 160),
            slug: baseSlug,
            description: description.slice(0, 2000),
            price: Array.isArray(parsedSizeRates) && parsedSizeRates.length > 0
                ? Math.min(...parsedSizeRates.map(r => r.rate))
                : Math.round(rawPrice * 100) / 100,
            mrp: Number.isFinite(mrpRaw) && mrpRaw > 0 ? Math.round(mrpRaw * 100) / 100 : 0,
            discountPercent: Number.isFinite(discRaw) ? Math.min(90, Math.max(0, discRaw)) : 0,
            ...(parsedSizeRates !== null ? { sizeRates: parsedSizeRates } : {}),
            category: matchedCat._id,
            image,
            available: toBool(row.available, true),
            published: toBool(row.published, true),
            featured: toBool(row.featured, false),
            popular: toBool(row.popular, false),
            prepMinutes
        };

        try {
            const existing = existingBySlug.get(baseSlug);

            if (existing) {
                if (body.mode === 'skip_existing') {
                    skipped++;
                    continue;
                }
                if (body.mode === 'upsert') {
                    const updatedDoc = await MenuItem.findByIdAndUpdate(
                        existing._id,
                        { $set: payload },
                        { new: true, runValidators: true }
                    );
                    if (updatedDoc) {
                        existingBySlug.set(baseSlug, updatedDoc);
                        updated++;
                    }
                    continue;
                }
                // create_unique: find unused slug suffix
                let suffix = 2;
                let uniqueSlug = `${baseSlug}-${suffix}`;
                while (existingBySlug.has(uniqueSlug)) {
                    suffix++;
                    uniqueSlug = `${baseSlug}-${suffix}`;
                }
                payload.slug = uniqueSlug;
            }

            const createdDoc = await MenuItem.create(payload);
            existingBySlug.set(payload.slug, createdDoc);
            created++;
        } catch (err) {
            errors.push({ row: rowNum, name, error: err.message || 'Database save failed' });
        }
    }

    const total = body.items.length;
    if (created === 0 && updated === 0 && skipped === 0 && errors.length > 0) {
        return res.status(400).json({
            message: `Bulk upload failed: ${errors[0].error}`,
            summary: { total, created, updated, skipped, failed: errors.length },
            errors
        });
    }

    await log(req, 'bulk_upload', 'menu', `${created} created, ${updated} updated, ${skipped} skipped, ${errors.length} failed`);

    res.status(200).json({
        message: `Bulk import complete: ${created} added, ${updated} updated${skipped ? `, ${skipped} skipped` : ''}${errors.length ? `, ${errors.length} failed` : ''}.`,
        summary: { total, created, updated, skipped, failed: errors.length },
        errors
    });
};

/** Bulk update selected products' sizeRates, pricing, MOQ, category, or visibility without touching item names/images. */
export const patch_menu_bulk = async (req, res) => {
    const body = parse(z.object({
        ids: z.array(z.string().trim()).min(1, 'Select at least 1 product').max(200, 'Maximum 200 products per batch'),
        updates: z.object({
            sizeRates: z.array(z.object({
                size: z.string().trim().min(1).max(60),
                rate: z.coerce.number().min(0),
                chest: z.string().trim().max(60).optional().default('')
            })).max(40).optional(),
            price: z.coerce.number().min(0).optional(),
            mrp: z.coerce.number().min(0).optional(),
            discountPercent: z.coerce.number().min(0).max(90).optional(),
            prepMinutes: z.coerce.number().int().min(1).max(100000).optional(),
            category: z.string().trim().optional(),
            available: z.boolean().optional(),
            published: z.boolean().optional(),
            featured: z.boolean().optional(),
            popular: z.boolean().optional(),
            description: z.string().trim().min(2).max(2000).optional()
        }).optional().default({}),
        rateAdjustment: z.object({
            mode: z.enum(['flat', 'percent']).default('flat'),
            amount: z.coerce.number().min(-100000).max(100000)
        }).optional()
    }), req.body || {});

    const uniqueIds = [...new Set(body.ids)].filter(validId);
    ensure(uniqueIds.length > 0, 400, 'No valid product IDs provided');

    const updateDoc = {};
    const u = body.updates || {};

    if (u.sizeRates !== undefined) {
        const cleanRates = normalizeSizeRates(u.sizeRates);
        updateDoc.sizeRates = cleanRates;
        if (u.price === undefined && cleanRates.length > 0) {
            updateDoc.price = Math.min(...cleanRates.map(r => r.rate));
        }
    }
    if (u.price !== undefined) {
        updateDoc.price = Math.round(Number(u.price) * 100) / 100;
    }
    if (u.mrp !== undefined) {
        updateDoc.mrp = Math.round(Number(u.mrp) * 100) / 100;
    }
    if (u.discountPercent !== undefined) {
        updateDoc.discountPercent = Math.round(Number(u.discountPercent) * 100) / 100;
    }
    if (u.prepMinutes !== undefined) {
        updateDoc.prepMinutes = Math.round(Number(u.prepMinutes));
    }
    if (u.category !== undefined) {
        ensure(validId(u.category), 400, 'Invalid category ID');
        const cat = await Category.findById(u.category).lean();
        ensure(cat, 404, 'Selected category not found');
        updateDoc.category = cat._id;
    }
    for (const flag of ['available', 'published', 'featured', 'popular']) {
        if (u[flag] !== undefined) updateDoc[flag] = Boolean(u[flag]);
    }
    if (u.description !== undefined) {
        updateDoc.description = u.description;
    }

    ensure(Object.keys(updateDoc).length > 0 || body.rateAdjustment, 400, 'Select at least one field to update');

    if (Object.keys(updateDoc).length > 0) {
        await MenuItem.updateMany({ _id: { $in: uniqueIds } }, { $set: updateDoc });
    }

    // Apply relative rate adjustment across existing price and sizeRates when requested (and sizeRates wasn't replaced)
    if (body.rateAdjustment && Number.isFinite(body.rateAdjustment.amount) && body.rateAdjustment.amount !== 0) {
        const { mode, amount } = body.rateAdjustment;
        const adjustVal = (current) => {
            const base = Number(current) || 0;
            const next = mode === 'percent' ? base * (1 + amount / 100) : base + amount;
            return Math.max(0, Math.round(next * 100) / 100);
        };
        const targets = await MenuItem.find({ _id: { $in: uniqueIds } }).lean();
        for (const item of targets) {
            const perItemPatch = {};
            if (u.sizeRates === undefined && Array.isArray(item.sizeRates) && item.sizeRates.length > 0) {
                const adjRates = item.sizeRates.map(r => ({ ...r, rate: adjustVal(r.rate) }));
                perItemPatch.sizeRates = adjRates;
                if (u.price === undefined) {
                    perItemPatch.price = Math.min(...adjRates.map(r => r.rate));
                }
            } else if (u.price === undefined) {
                perItemPatch.price = adjustVal(item.price);
            }
            if (Object.keys(perItemPatch).length > 0) {
                await MenuItem.findByIdAndUpdate(item._id, { $set: perItemPatch }, { new: true, runValidators: true });
            }
        }
    }

    const updatedDocs = await MenuItem.find({ _id: { $in: uniqueIds } }).lean();
    await log(req, 'bulk_update', 'menu', `${updatedDocs.length} product(s) updated`);

    res.json({
        message: `Updated ${updatedDocs.length} product(s) successfully`,
        modifiedCount: updatedDocs.length,
        data: updatedDocs
    });
};

/** Bulk delete selected products from catalog, skipping items referenced in existing orders. */
export const delete_menu_bulk = async (req, res) => {
    const body = parse(z.object({
        ids: z.array(z.string().trim()).min(1, 'Select at least 1 product to delete').max(200, 'Maximum 200 products per batch')
    }), req.body || {});

    const uniqueIds = [...new Set(body.ids)].filter(validId);
    ensure(uniqueIds.length > 0, 400, 'No valid product IDs provided');

    const targets = await MenuItem.find({ _id: { $in: uniqueIds } }).lean();
    ensure(targets.length > 0, 404, 'No matching products found');

    const deletableIds = [];
    const blocked = [];

    for (const item of targets) {
        const hasOrder = await Order.exists({
            $or: [{ 'items.product': item._id }, { 'items.menuItem': item._id }]
        });
        if (hasOrder) {
            blocked.push({ id: String(item._id), name: item.name, reason: 'Referenced in existing order history (unpublish instead)' });
        } else {
            deletableIds.push(String(item._id));
        }
    }

    if (deletableIds.length > 0) {
        await MenuItem.deleteMany({ _id: { $in: deletableIds } });
        await log(req, 'bulk_delete', 'menu', `${deletableIds.length} product(s) deleted`);
    }

    if (deletableIds.length === 0 && blocked.length > 0) {
        return res.status(409).json({
            message: `${blocked.length} selected product(s) have existing order history; unpublish them instead of deleting.`,
            deletedIds: [],
            blocked
        });
    }

    res.json({
        message: blocked.length > 0
            ? `Deleted ${deletableIds.length} product(s); ${blocked.length} skipped (order history exists).`
            : `Deleted ${deletableIds.length} product(s) successfully.`,
        deletedCount: deletableIds.length,
        deletedIds: deletableIds,
        blocked
    });
};
const normalizeSizeRates = (raw) => {
    if (!Array.isArray(raw)) return [];
    const cleaned = [];
    for (const row of raw) {
        if (!row) continue;
        const size = String(row.size || '').trim().slice(0, 60);
        const rate = Number(row.rate);
        if (!size || !Number.isFinite(rate) || rate < 0) continue;
        cleaned.push({
            size,
            rate: Math.round(rate * 100) / 100,
            chest: String(row.chest || '').trim().slice(0, 60)
        });
    }
    return cleaned.slice(0, 40);
};

/** Generic, field-whitelisted CRUD for small CMS collections. */
export const catalogHandlers = (name, config) => ({
    list: async (req, res) => res.json({ data: await config.model.find().sort(config.sort).limit(1000).lean() }),
    create: async (req, res) => {
        const data = pick(req.body || {}, config.fields);
        if (name === 'menu' && Array.isArray(data.sizeRates)) {
            data.sizeRates = normalizeSizeRates(data.sizeRates);
            if (data.sizeRates.length > 0 && (data.price === undefined || data.price === '' || Number(data.price) === 0)) {
                data.price = Math.min(...data.sizeRates.map(r => r.rate));
            }
        }
        for (const field of config.create)
            ensure(data[field] !== undefined && data[field] !== null && data[field] !== '', 400, `${field} is required`);
        ensure(isSafeImageRef(data.image), 400, 'Image URL must start with https://, http://, or /');
        ensure(isSafeImageRef(data.url), 400, 'URL must start with https://, http://, or /');
        if (config.fields.includes('slug'))
            data.slug = slug(data.slug || data.name);
        const record = await config.model.create(data);
        await log(req, 'create', name, record._id);
        res.status(201).json({ data: record, message: 'Created successfully' });
    },
    update: async (req, res) => {
        ensure(validId(req.params.id), 400, 'Invalid ID');
        const data = pick(req.body || {}, config.fields);
        if (name === 'menu' && Array.isArray(data.sizeRates)) {
            data.sizeRates = normalizeSizeRates(data.sizeRates);
            if (data.sizeRates.length > 0 && (data.price === undefined || data.price === '' || Number(data.price) === 0)) {
                data.price = Math.min(...data.sizeRates.map(r => r.rate));
            }
        }
        ensure(isSafeImageRef(data.image), 400, 'Image URL must start with https://, http://, or /');
        ensure(isSafeImageRef(data.url), 400, 'URL must start with https://, http://, or /');
        if (data.slug)
            data.slug = slug(data.slug);
        const record = await config.model.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
        ensure(record, 404, 'Record not found');
        await log(req, 'update', name, record._id);
        res.json({ data: record, message: 'Saved successfully' });
    },
    remove: async (req, res) => {
        ensure(validId(req.params.id), 400, 'Invalid ID');
        if (name === 'categories')
            ensure(!(await MenuItem.exists({ category: req.params.id })), 409, 'Category has menu items; move dishes before deleting');
        if (name === 'menu')
            ensure(!(await Order.exists({ 'items.menuItem': req.params.id })), 409, 'Dish has order history; unpublish instead of deleting');
        const record = await config.model.findByIdAndDelete(req.params.id);
        ensure(record, 404, 'Record not found');
        await log(req, 'delete', name, req.params.id);
        res.json({ message: 'Deleted successfully' });
    }
});
