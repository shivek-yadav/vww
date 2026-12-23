/** Admin orders controllers. */
import crypto from 'node:crypto';
import { z } from 'zod';
import { Order, User, MenuItem } from '../../models/index.js';
import { wrap, parse, ensure, validId, uid, isSafeUrl } from '../../lib/utils.js';
import { log } from '../../services/audit.service.js';
import { ORDER_TRANSITIONS, mayTransition } from '../../services/order.service.js';

const docTypeEnum = z.enum(['proforma_invoice', 'gst_invoice', 'bilty_lr', 'packing_slip', 'dispatch_photo', 'other']);

const addDocSchema = z.object({
    title: z.string().trim().min(1).max(150),
    type: docTypeEnum.optional().default('other'),
    url: z.string().trim().min(1).max(1000).refine(isSafeUrl, 'Invalid or unsafe document URL'),
    note: z.string().trim().max(300).optional().default('')
});

const adminOrderUpdateSchema = z.object({
    customerId: z.string().nullable().optional(),
    trackingNumber: z.string().trim().max(120).optional(),
    transportAgency: z.string().trim().max(150).optional(),
    notes: z.string().trim().max(1000).optional(),
    fulfillment: z.string().trim().max(60).optional()
});

const adminCreateOrderSchema = z.object({
    customerId: z.string().optional(),
    name: z.string().trim().min(2).max(100).optional(),
    orgName: z.string().trim().max(150).optional().default(''),
    email: z.string().trim().toLowerCase().max(150).optional().default(''),
    phone: z.string().trim().max(25).optional().default(''),
    line1: z.string().trim().max(250).optional().default('Direct Factory Dispatch'),
    city: z.string().trim().max(100).optional().default('Ludhiana'),
    state: z.string().trim().max(100).optional().default('Punjab'),
    pincode: z.string().trim().max(15).optional().default('141008'),
    gstin: z.string().trim().max(25).optional().default(''),
    fulfillment: z.string().trim().max(60).optional().default('road_transport'),
    paymentMethod: z.string().trim().max(60).optional().default('bank_transfer'),
    paymentStatus: z.enum(['unpaid', 'paid', 'refunded']).optional().default('unpaid'),
    status: z.enum(['placed', 'accepted', 'preparing', 'ready', 'completed']).optional().default('accepted'),
    trackingNumber: z.string().trim().max(120).optional().default(''),
    transportAgency: z.string().trim().max(150).optional().default(''),
    notes: z.string().trim().max(1000).optional().default(''),
    items: z.array(z.object({
        productId: z.string().optional(),
        name: z.string().trim().min(1).max(200),
        quantity: z.coerce.number().int().min(1).max(50000),
        price: z.coerce.number().min(0).max(500000)
    })).min(1).max(50),
    discount: z.coerce.number().min(0).optional().default(0)
});

export const get_orders = wrap(async (req, res) => {
    const filter = req.query.status ? { status: req.query.status } : {};
    const data = await Order.find(filter).populate('customer', 'name email phone orgName gstin').sort({ createdAt: -1 }).limit(300).lean();
    res.json({ data });
});

export const post_orders = wrap(async (req, res) => {
    const d = parse(adminCreateOrderSchema, req.body);

    let linkedUser = null;
    if (d.customerId) {
        ensure(validId(d.customerId), 400, 'Invalid customer ID');
        linkedUser = await User.findById(d.customerId).lean();
        ensure(linkedUser, 404, 'Customer account not found');
    }

    const subtotal = Math.round(d.items.reduce((s, it) => s + Number(it.price) * Number(it.quantity), 0) * 100) / 100;
    const totalPieces = d.items.reduce((s, it) => s + Number(it.quantity), 0);
    const discount = Math.min(subtotal, Math.max(0, Number(d.discount) || 0));
    const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

    const resolvedItems = await Promise.all(
        d.items.map(async (it) => {
            let product = null;
            if (it.productId && validId(it.productId)) {
                const found = await MenuItem.findById(it.productId).select('_id').lean();
                if (found) product = found._id;
            }
            return {
                product,
                name: it.name,
                quantity: it.quantity,
                price: it.price,
                lineTotal: Math.round(Number(it.price) * Number(it.quantity) * 100) / 100
            };
        })
    );

    const orderDoc = await Order.create({
        orderNumber: uid('VWW-ORD'),
        customer: linkedUser ? linkedUser._id : null,
        items: resolvedItems,
        totalPieces,
        fulfillment: d.fulfillment,
        address: {
            name: d.name || linkedUser?.name || 'Direct Client',
            orgName: d.orgName || linkedUser?.orgName || '',
            email: (d.email || linkedUser?.email || '').toLowerCase().trim(),
            phone: d.phone || linkedUser?.phone || '',
            line1: d.line1 || linkedUser?.address || 'Direct Factory Dispatch',
            city: d.city || linkedUser?.city || 'Ludhiana',
            state: d.state || linkedUser?.state || 'Punjab',
            pincode: d.pincode || linkedUser?.pincode || '141008',
            gstin: (d.gstin || linkedUser?.gstin || '').toUpperCase(),
            transportPreference: d.transportAgency || 'Standard Road Freight'
        },
        notes: d.notes,
        subtotal,
        deliveryFee: 0,
        discount,
        total,
        paymentMethod: d.paymentMethod,
        paymentStatus: d.paymentStatus,
        status: d.status,
        trackingNumber: d.trackingNumber,
        transportAgency: d.transportAgency,
        statusHistory: [{ status: d.status, at: new Date(), by: 'admin' }]
    });

    await log(req, 'create', 'orders', orderDoc._id, `${orderDoc.orderNumber} (${totalPieces} pcs)`);
    res.status(201).json({ data: orderDoc, message: `Order ${orderDoc.orderNumber} created` });
});

export const patch_orders_id = wrap(async (req, res) => {
    ensure(validId(req.params.id), 400, 'Invalid ID');
    const d = parse(adminOrderUpdateSchema, req.body);
    const order = await Order.findById(req.params.id);
    ensure(order, 404, 'Order not found');

    if (d.customerId !== undefined) {
        if (d.customerId === null || d.customerId === '') {
            order.customer = null;
        } else {
            ensure(validId(d.customerId), 400, 'Invalid customer ID');
            const customerUser = await User.findOne({ _id: d.customerId, role: 'customer' }).lean();
            ensure(customerUser, 404, 'Customer account not found');
            order.customer = customerUser._id;
            if (!order.address?.email && customerUser.email) {
                order.address = { ...(order.address || {}), email: customerUser.email };
            }
        }
    }
    if (d.trackingNumber !== undefined) order.trackingNumber = d.trackingNumber;
    if (d.transportAgency !== undefined) order.transportAgency = d.transportAgency;
    if (d.notes !== undefined) order.notes = d.notes;
    if (d.fulfillment !== undefined) order.fulfillment = d.fulfillment;

    await order.save();
    await log(req, 'update', 'orders', order._id, order.orderNumber);
    res.json({ data: order, message: 'Order details updated' });
});

export const post_orders_id_documents = wrap(async (req, res) => {
    ensure(validId(req.params.id), 400, 'Invalid ID');
    const d = parse(addDocSchema, req.body);
    const order = await Order.findById(req.params.id);
    ensure(order, 404, 'Order not found');

    const docs = Array.isArray(order.documents) ? [...order.documents] : [];
    docs.push({
        _id: crypto.randomBytes(12).toString('hex'),
        title: d.title,
        type: d.type,
        url: d.url,
        note: d.note,
        uploadedAt: new Date()
    });
    order.documents = docs;
    await order.save();
    await log(req, 'add_document', 'orders', order._id, `${d.type}: ${d.title}`);
    res.status(201).json({ data: order, message: 'Document attached to order' });
});

export const delete_orders_id_documents = wrap(async (req, res) => {
    ensure(validId(req.params.id), 400, 'Invalid ID');
    const order = await Order.findById(req.params.id);
    ensure(order, 404, 'Order not found');

    const target = String(req.params.docId || '');
    const before = (order.documents || []).length;
    order.documents = (order.documents || []).filter((doc, idx) => String(doc._id || idx) !== target);
    ensure(order.documents.length < before, 404, 'Document not found');
    await order.save();
    await log(req, 'remove_document', 'orders', order._id, target);
    res.json({ data: order, message: 'Document removed from order' });
});

export const patch_orders_id_status = wrap(async (req, res) => {
    const d = parse(z.object({ status: z.enum(['placed', 'accepted', 'preparing', 'ready', 'completed', 'rejected', 'cancelled']) }), req.body);
    ensure(validId(req.params.id), 400, 'Invalid ID');
    const order = await Order.findById(req.params.id);
    ensure(order, 404, 'Order not found');
    ensure(mayTransition(ORDER_TRANSITIONS, order.status, d.status), 400, `Cannot change ${order.status} to ${d.status}`);
    order.status = d.status;
    order.statusHistory.push({ status: d.status, at: new Date(), by: 'admin' });
    await order.save();
    await log(req, 'status_change', 'orders', order._id, d.status);
    res.json({ data: order, message: 'Order status updated' });
});
export const patch_orders_id_payment = wrap(async (req, res) => {
    const d = parse(z.object({ paymentStatus: z.enum(['unpaid', 'paid', 'refunded']) }), req.body);
    ensure(validId(req.params.id), 400, 'Invalid ID');
    const order = await Order.findById(req.params.id);
    ensure(order, 404, 'Order not found');
    ensure(!(d.paymentStatus === 'paid' && ['rejected', 'cancelled'].includes(order.status)), 400, 'Cannot mark a cancelled/rejected order paid');
    order.paymentStatus = d.paymentStatus;
    await order.save();
    await log(req, 'payment_status', 'orders', order._id, d.paymentStatus);
    res.json({ data: order, message: 'Payment record updated manually' });
});
