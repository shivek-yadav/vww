/** Admin customers controllers. */
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { User, Order } from '../../models/index.js';
import { wrap, parse, ensure, clean, validId, httpError } from '../../lib/utils.js';
import { log } from '../../services/audit.service.js';
import { sendAdminCreatedAccountEmail } from '../../services/email.service.js';

const getLoginUrl = () => {
    const primaryClient = String(process.env.CLIENT_URL || 'https://www.vijaywoollenwork.in')
        .split(',')[0]
        .trim()
        .replace(/\/+$/, '');
    return `${primaryClient || 'https://www.vijaywoollenwork.in'}/login`;
};

const createCustomerSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(150),
    password: z.string().min(8).max(128),
    phone: z.string().trim().max(25).optional().default(''),
    orgName: z.string().trim().max(150).optional().default(''),
    gstin: z.string().trim().max(25).optional().default(''),
    address: z.string().trim().max(300).optional().default(''),
    city: z.string().trim().max(100).optional().default(''),
    state: z.string().trim().max(100).optional().default(''),
    pincode: z.string().trim().max(15).optional().default(''),
    sendWelcomeEmail: z.boolean().optional().default(true),
    linkMatchingOrders: z.boolean().optional().default(true)
});

const updateCustomerSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(25).optional(),
    orgName: z.string().trim().max(150).optional(),
    gstin: z.string().trim().max(25).optional(),
    address: z.string().trim().max(300).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    pincode: z.string().trim().max(15).optional(),
    status: z.enum(['active', 'blocked']).optional(),
    isEmailVerified: z.boolean().optional(),
    newPassword: z.string().min(8).max(128).optional(),
    sendCredentialsEmail: z.boolean().optional().default(false)
});

export const get_customers = wrap(async (req, res) => {
    const [users, orders] = await Promise.all([
        User.find({ role: 'customer' })
            .select('name email phone orgName gstin address city state pincode status isEmailVerified createdAt lastLogin')
            .sort({ createdAt: -1 })
            .limit(500)
            .lean(),
        Order.find({}, 'customer address total status documents').lean()
    ]);

    const statsByCustomer = new Map();
    const statsByEmail = new Map();
    for (const o of orders) {
        const cid = o.customer ? String(o.customer) : '';
        const email = String(o.address?.email || '').toLowerCase().trim();
        const entry = { total: Number(o.total) || 0, status: o.status };
        if (cid) {
            const list = statsByCustomer.get(cid) || [];
            list.push(entry);
            statsByCustomer.set(cid, list);
        } else if (email) {
            const list = statsByEmail.get(email) || [];
            list.push(entry);
            statsByEmail.set(email, list);
        }
    }

    const enriched = users.map(u => {
        const linked = statsByCustomer.get(String(u._id)) || [];
        const byMail = statsByEmail.get(String(u.email || '').toLowerCase()) || [];
        const combined = [...linked, ...byMail];
        const totalSpent = combined
            .filter(x => !['cancelled', 'rejected'].includes(x.status))
            .reduce((sum, x) => sum + x.total, 0);
        return {
            ...u,
            orderCount: combined.length,
            totalSpent
        };
    });

    res.json({ data: enriched });
});

export const get_customers_id = wrap(async (req, res) => {
    ensure(validId(req.params.id), 400, 'Invalid customer ID');
    const user = await User.findOne({ _id: req.params.id, role: 'customer' })
        .select('name email phone orgName gstin address city state pincode status isEmailVerified createdAt lastLogin')
        .lean();
    ensure(user, 404, 'Customer not found');

    const userEmail = String(user.email || '').toLowerCase().trim();
    const allOrders = await Order.find({}).sort({ createdAt: -1 }).limit(300).lean();
    const orders = allOrders.filter(
        o => String(o.customer || '') === String(user._id) || (userEmail && String(o.address?.email || '').toLowerCase().trim() === userEmail)
    );

    res.json({ data: { user, orders } });
});

export const post_customers = wrap(async (req, res) => {
    const d = parse(createCustomerSchema, req.body);
    if (await User.exists({ email: d.email })) {
        throw httpError(409, 'A user with this email is already registered');
    }

    const passwordHash = await bcrypt.hash(d.password, 12);
    const user = await User.create({
        name: d.name,
        email: d.email,
        phone: d.phone,
        orgName: d.orgName,
        gstin: d.gstin.toUpperCase(),
        address: d.address,
        city: d.city,
        state: d.state,
        pincode: d.pincode,
        passwordHash,
        role: 'customer',
        status: 'active',
        isEmailVerified: true
    });

    let linkedOrdersCount = 0;
    if (d.linkMatchingOrders) {
        const unlinked = await Order.find({ customer: null }).lean();
        const matchingIds = unlinked
            .filter(o => String(o.address?.email || '').toLowerCase().trim() === d.email)
            .map(o => o._id);
        for (const oid of matchingIds) {
            await Order.findByIdAndUpdate(oid, { $set: { customer: user._id } });
            linkedOrdersCount++;
        }
    }

    let emailResult = { success: false, skipped: true };
    if (d.sendWelcomeEmail) {
        emailResult = await sendAdminCreatedAccountEmail({
            toEmail: user.email,
            name: user.name,
            orgName: user.orgName,
            password: d.password,
            loginUrl: getLoginUrl(),
            isPasswordReset: false
        });
    }

    await log(req, 'create', 'customers', user._id, `${user.email}${linkedOrdersCount ? ` (linked ${linkedOrdersCount} orders)` : ''}`);
    res.status(201).json({
        data: clean(user),
        linkedOrdersCount,
        emailSent: emailResult.success === true && !emailResult.fallback,
        emailFallback: Boolean(emailResult.fallback),
        message: 'Verified client profile created without OTP'
    });
});

export const patch_customers_id = wrap(async (req, res) => {
    ensure(validId(req.params.id), 400, 'Invalid customer ID');
    const d = parse(updateCustomerSchema, req.body);

    const user = await User.findOne({ _id: req.params.id, role: 'customer' }).select('+passwordHash');
    ensure(user, 404, 'Customer not found');

    if (d.name !== undefined) user.name = d.name;
    if (d.phone !== undefined) user.phone = d.phone;
    if (d.orgName !== undefined) user.orgName = d.orgName;
    if (d.gstin !== undefined) user.gstin = d.gstin.toUpperCase();
    if (d.address !== undefined) user.address = d.address;
    if (d.city !== undefined) user.city = d.city;
    if (d.state !== undefined) user.state = d.state;
    if (d.pincode !== undefined) user.pincode = d.pincode;
    if (d.status !== undefined) user.status = d.status;
    if (d.isEmailVerified !== undefined) user.isEmailVerified = d.isEmailVerified;

    let passwordUpdated = false;
    if (d.newPassword) {
        user.passwordHash = await bcrypt.hash(d.newPassword, 12);
        user.isEmailVerified = true;
        user.sessionVersion = (user.sessionVersion || 0) + 1;
        passwordUpdated = true;
    }

    await user.save();

    let emailResult = { success: false, skipped: true };
    if (passwordUpdated && d.sendCredentialsEmail) {
        emailResult = await sendAdminCreatedAccountEmail({
            toEmail: user.email,
            name: user.name,
            orgName: user.orgName,
            password: d.newPassword,
            loginUrl: getLoginUrl(),
            isPasswordReset: true
        });
    }

    await log(req, 'update', 'customers', user._id, passwordUpdated ? 'profile_and_password' : 'profile');
    res.json({
        data: clean(user),
        passwordUpdated,
        emailSent: emailResult.success === true && !emailResult.fallback,
        emailFallback: Boolean(emailResult.fallback),
        message: passwordUpdated ? 'Client profile & password updated' : 'Client profile updated'
    });
});

export const patch_customers_id_status = wrap(async (req, res) => {
    const d = parse(z.object({ status: z.enum(['active', 'blocked']) }), req.body);
    ensure(validId(req.params.id), 400, 'Invalid ID');
    const u = await User.findOneAndUpdate({ _id: req.params.id, role: 'customer' }, { $set: d }, { new: true });
    ensure(u, 404, 'Customer not found');
    await log(req, 'status_change', 'customers', u._id, d.status);
    res.json({ data: clean(u) });
});
