/** Admin settings controllers with Admin Email OTP verification for all setting updates. */
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { SiteSettings, User } from '../../models/index.js';
import { wrap, parse, isSafeUrl, ensure } from '../../lib/utils.js';
import { log } from '../../services/audit.service.js';
import { sendAdminSettingsOtpEmail } from '../../services/email.service.js';
import { SUGGESTED_ADMIN_QUESTIONS } from './auth.controller.js';

const safeUrlField = (maxLen) =>
    z.string().trim().max(maxLen).refine(isSafeUrl, { message: 'URL must start with https://, http://, or /' }).optional();

const normAnswer = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');

async function verifyAdminSettingsOtp(reqUser, providedOtp) {
    const cleanOtp = String(providedOtp || '').trim();
    ensure(/^\d{6}$/.test(cleanOtp), 400, 'Enter the 6-digit Admin Email Verification OTP before saving settings');

    const admin = await User.findById(reqUser._id).select('+adminSettingsOtpHash');
    ensure(
        admin &&
        admin.adminSettingsOtpHash &&
        admin.adminSettingsOtpExpiresAt &&
        new Date(admin.adminSettingsOtpExpiresAt) > new Date(),
        401,
        'Settings OTP expired or not requested. Request a fresh OTP on your admin email.'
    );

    const match = await bcrypt.compare(cleanOtp, admin.adminSettingsOtpHash);
    ensure(match, 401, 'Invalid Admin Email OTP code');

    // Single-use OTP: invalidate immediately after verification
    admin.adminSettingsOtpHash = undefined;
    admin.adminSettingsOtpExpiresAt = undefined;
    await admin.save();
}

export const get_settings = wrap(async (req, res) => res.json({ data: await SiteSettings.findOne({ key: 'primary' }) }));

export const post_request_settings_otp = wrap(async (req, res) => {
    const body = parse(z.object({
        summary: z.string().trim().max(160).optional().default('Factory Settings Update')
    }), req.body || {});

    const admin = await User.findById(req.user._id).select('+adminSettingsOtpHash');
    ensure(admin, 404, 'Admin account not found');

    const otp = String(crypto.randomInt(100000, 999999));
    admin.adminSettingsOtpHash = await bcrypt.hash(otp, 10);
    admin.adminSettingsOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await admin.save();

    const mailRes = await sendAdminSettingsOtpEmail(admin.email, admin.name, otp, body.summary);
    res.json({
        message: `Verification OTP sent to your admin email (${admin.email})`,
        email: admin.email,
        ...(mailRes?.otp ? { devOtp: mailRes.otp } : {})
    });
});

export const patch_settings = wrap(async (req, res) => {
    const schema = z.object({
        settingsOtp: z.string().trim().optional(),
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
    const parsed = parse(schema, req.body);
    const otpFromHeaderOrBody = parsed.settingsOtp || req.headers['x-admin-settings-otp'];
    await verifyAdminSettingsOtp(req.user, otpFromHeaderOrBody);

    const { settingsOtp: _ignoredOtp, ...d } = parsed;
    ensure(Object.keys(d).length > 0, 400, 'No settings fields to update');

    const record = await SiteSettings.findOneAndUpdate({ key: 'primary' }, { $set: d }, { new: true, upsert: true, runValidators: true });
    await log(req, 'update', 'settings', record._id);
    res.json({ data: record, message: 'Settings verified & saved successfully' });
});

export const get_security_questions = wrap(async (req, res) => {
    const admin = await User.findById(req.user._id).select('+adminSecurityQuestions').lean();
    const list = Array.isArray(admin?.adminSecurityQuestions) ? admin.adminSecurityQuestions : [];
    res.json({
        configured: list.length === 2,
        questions: list.map(q => q.question),
        suggestedQuestions: SUGGESTED_ADMIN_QUESTIONS
    });
});

export const patch_security_questions = wrap(async (req, res) => {
    const d = parse(z.object({
        settingsOtp: z.string().trim().optional(),
        questions: z.array(z.object({
            question: z.string().trim().min(5).max(200),
            answer: z.string().trim().min(2).max(150)
        })).length(2, 'Provide exactly 2 security questions & answers')
    }), req.body);

    ensure(
        d.questions[0].question.toLowerCase() !== d.questions[1].question.toLowerCase(),
        400,
        'Choose two distinct security questions'
    );

    const otpFromHeaderOrBody = d.settingsOtp || req.headers['x-admin-settings-otp'];
    await verifyAdminSettingsOtp(req.user, otpFromHeaderOrBody);

    const [hash1, hash2] = await Promise.all([
        bcrypt.hash(normAnswer(d.questions[0].answer), 12),
        bcrypt.hash(normAnswer(d.questions[1].answer), 12)
    ]);

    const admin = await User.findById(req.user._id);
    ensure(admin, 404, 'Admin account not found');
    admin.adminSecurityQuestions = [
        { question: d.questions[0].question, answerHash: hash1 },
        { question: d.questions[1].question, answerHash: hash2 }
    ];
    await admin.save();

    await log(req, 'update_security_questions', 'admin', admin._id);
    res.json({
        configured: true,
        questions: d.questions.map(q => q.question),
        message: 'Admin login security questions updated!'
    });
});
