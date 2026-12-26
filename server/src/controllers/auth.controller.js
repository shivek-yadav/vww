/** Business controllers for auth with OTP verification and password reset. */
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { User } from '../models/index.js';
import { wrap, parse, httpError, clean } from '../lib/utils.js';
import { issueCookie, clearCookie } from '../middlewares/auth.middleware.js';
import { sendVerificationOtpEmail, sendPasswordResetOtpEmail } from '../services/email.service.js';

const email = z.string().trim().toLowerCase().email().max(150);
const password = z.string().min(8).max(128);
const otpCode = z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code');

const generateOtp = () => String(crypto.randomInt(100000, 1000000));
const hashValue = (val) => crypto.createHash('sha256').update(String(val)).digest('hex');
const getClientOrigin = (req) => {
    const headerOrigin = String(req?.get?.('origin') || '').trim();
    if (headerOrigin && /^https?:\/\//i.test(headerOrigin)) return headerOrigin;
    return (process.env.CLIENT_URL || 'https://www.vijaywoollenwork.in').split(',')[0].trim();
};
const safeHashEquals = (storedHex, candidateHex) => {
    if (!storedHex || !candidateHex || storedHex.length !== candidateHex.length) return false;
    return crypto.timingSafeEqual(Buffer.from(storedHex, 'utf8'), Buffer.from(candidateHex, 'utf8'));
};

/**
 * Customer Registration:
 * Creates user with isEmailVerified: false, generates a 6-digit OTP,
 * and sends it to their email address.
 */
export const post_register = wrap(async (req, res) => {
    const d = parse(z.object({ 
        name: z.string().trim().min(2).max(100), 
        email, 
        phone: z.string().max(25).optional().default(''), 
        orgName: z.string().max(150).optional().default(''),
        gstin: z.string().max(25).optional().default(''),
        city: z.string().max(100).optional().default(''),
        state: z.string().max(100).optional().default(''),
        address: z.string().max(300).optional().default(''),
        password 
    }), req.body);

    if (await User.exists({ email: d.email }))
        throw httpError(409, 'Email is already registered');

    // Generate 6-digit numeric CSPRNG OTP
    const otp = generateOtp();
    const otpHash = hashValue(otp);
    const otpExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const user = await User.create({ 
        name: d.name, 
        email: d.email, 
        phone: d.phone, 
        orgName: d.orgName,
        gstin: d.gstin,
        city: d.city,
        state: d.state,
        address: d.address,
        passwordHash: await bcrypt.hash(d.password, 12), 
        role: 'customer',
        isEmailVerified: false,
        emailVerificationOtp: otpHash,
        emailVerificationExpiresAt: otpExpires
    });

    // Send verification email with OTP + 1-click verify link
    const verifyUrl = `${getClientOrigin(req)}/login?verifyEmail=${encodeURIComponent(user.email)}&otp=${encodeURIComponent(otp)}`;
    await sendVerificationOtpEmail(user.email, user.name, otp, verifyUrl);

    res.status(201).json({ 
        requiresVerification: true,
        email: user.email,
        message: 'Account created! Please enter the 6-digit verification code sent to your email to activate your account.',
        ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {})
    });
});

/**
 * Customer Login:
 * Verifies credentials. If user's email is not yet verified (first-time login),
 * sends an OTP to their email and asks for verification before issuing session.
 */
export const post_login = wrap(async (req, res) => {
    const d = parse(z.object({ email, password }), req.body);
    const user = await User.findOne({ email: d.email }).select('+passwordHash +emailVerificationOtp');
    
    if (!user || user.role !== 'customer' || user.status !== 'active' || !(await bcrypt.compare(d.password, user.passwordHash)))
        throw httpError(401, 'Invalid email or password');

    // Check if user email is verified
    if (user.isEmailVerified === false) {
        // First-time login verification required
        const otp = generateOtp();
        user.emailVerificationOtp = hashValue(otp);
        user.emailVerificationExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        const verifyUrl = `${getClientOrigin(req)}/login?verifyEmail=${encodeURIComponent(user.email)}&otp=${encodeURIComponent(otp)}`;
        await sendVerificationOtpEmail(user.email, user.name, otp, verifyUrl);

        return res.status(200).json({
            requiresVerification: true,
            email: user.email,
            message: 'First time verification required. We have sent a 6-digit OTP code to your email address.',
            ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {})
        });
    }

    user.lastLogin = new Date();
    await user.save();
    const token = issueCookie(res, user);
    res.json({ message: 'Logged in successfully', token, user: clean(user) });
});

/**
 * Verify Email OTP:
 * Validates the 6-digit code. On success, marks user as email verified and issues login token.
 */
export const post_verify_email_otp = wrap(async (req, res) => {
    const d = parse(z.object({ 
        email, 
        otp: otpCode 
    }), req.body);

    const user = await User.findOne({ email: d.email }).select('+emailVerificationOtp +passwordHash');
    if (!user) throw httpError(404, 'User account not found');
    if (user.status !== 'active') throw httpError(403, 'Account is inactive or suspended');

    if (user.isEmailVerified) {
        user.lastLogin = new Date();
        await user.save();
        const token = issueCookie(res, user);
        return res.json({ message: 'Email is already verified', token, user: clean(user) });
    }

    if (!user.emailVerificationExpiresAt || new Date() > user.emailVerificationExpiresAt) {
        throw httpError(400, 'Verification code has expired. Please request a new code.');
    }

    const otpHash = hashValue(d.otp);
    if (!safeHashEquals(user.emailVerificationOtp, otpHash)) {
        throw httpError(400, 'Invalid verification code. Please check your email and try again.');
    }

    user.isEmailVerified = true;
    user.emailVerificationOtp = undefined;
    user.emailVerificationExpiresAt = undefined;
    user.lastLogin = new Date();
    await user.save();

    const token = issueCookie(res, user);
    res.json({ 
        message: 'Email verified successfully! Welcome to Vijay Woollen Work.', 
        token, 
        user: clean(user) 
    });
});

/**
 * Resend Verification OTP:
 */
export const post_resend_verification_otp = wrap(async (req, res) => {
    const d = parse(z.object({ email }), req.body);
    const user = await User.findOne({ email: d.email }).select('+emailVerificationOtp');
    if (!user) throw httpError(404, 'User account not found');
    if (user.status !== 'active') throw httpError(403, 'Account is inactive or suspended');

    if (user.isEmailVerified) {
        return res.json({ message: 'Email is already verified. Please sign in.' });
    }

    const otp = generateOtp();
    user.emailVerificationOtp = hashValue(otp);
    user.emailVerificationExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const verifyUrl = `${getClientOrigin(req)}/login?verifyEmail=${encodeURIComponent(user.email)}&otp=${encodeURIComponent(otp)}`;
    await sendVerificationOtpEmail(user.email, user.name, otp, verifyUrl);

    res.json({ 
        message: 'A fresh 6-digit verification code has been sent to your email.',
        email: user.email,
        ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {})
    });
});

export const post_logout = wrap(async (req, res) => {
    req.user.sessionVersion = (req.user.sessionVersion || 0) + 1;
    await req.user.save();
    clearCookie(res);
    res.json({ message: 'Logged out and active sessions invalidated' });
});

export const get_me = (req, res) => res.json({ user: clean(req.user) });

/** Rotates session token by incrementing sessionVersion (invalidating previous token) and issuing a fresh JWT + cookie. */
export const post_rotate_token = wrap(async (req, res) => {
    req.user.sessionVersion = (req.user.sessionVersion || 0) + 1;
    await req.user.save();
    const token = issueCookie(res, req.user);
    res.json({ token, user: clean(req.user), message: 'Session token rotated' });
});

/**
 * Forgot Password:
 * Generates both a 6-digit OTP code and a token, saving them with 15 mins expiry.
 * Sends email with OTP and direct reset link. Works for both customer and admin accounts.
 */
export const post_forgot_password = wrap(async (req, res) => {
    const d = parse(z.object({ email }), req.body);
    const user = await User.findOne({ email: d.email }).select('+resetOtp +resetTokenHash');
    
    let devOtp = null;
    let devUrl = null;

    if (user && user.status === 'active') {
        const otp = generateOtp();
        const token = crypto.randomBytes(32).toString('hex');
        
        user.resetOtp = hashValue(otp);
        user.resetTokenHash = hashValue(token);
        user.resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();

        const clientOrigin = getClientOrigin(req);
        const resetUrl = `${clientOrigin}/reset-password?email=${encodeURIComponent(user.email)}&token=${token}&otp=${otp}`;

        await sendPasswordResetOtpEmail(user.email, user.name, otp, resetUrl);
        devOtp = otp;
        devUrl = resetUrl;
    }

    res.json({ 
        message: 'If the email is registered, a 6-digit password reset code has been sent to your inbox.',
        email: d.email,
        ...(process.env.NODE_ENV !== 'production' && devOtp ? { devOtp, resetUrl: devUrl } : {})
    });
});

/**
 * Verify Reset OTP:
 * Pre-validates the OTP before user enters a new password.
 */
export const post_verify_reset_otp = wrap(async (req, res) => {
    const d = parse(z.object({ 
        email, 
        otp: otpCode 
    }), req.body);

    const user = await User.findOne({ email: d.email }).select('+resetOtp +resetTokenHash +resetExpiresAt');
    if (!user || user.status !== 'active' || !user.resetExpiresAt || new Date() > user.resetExpiresAt) {
        throw httpError(400, 'Reset code has expired. Please request a new one.');
    }

    const otpHash = hashValue(d.otp);
    if (!safeHashEquals(user.resetOtp, otpHash)) {
        throw httpError(400, 'Invalid reset code. Please check your email and try again.');
    }

    res.json({ valid: true, message: 'Reset code verified successfully. Please enter your new password.' });
});

/**
 * Reset Password:
 * Accepts { email, otp, password } OR { token, password }.
 */
export const post_reset_password = wrap(async (req, res) => {
    const d = parse(z.object({ 
        email: email.optional(),
        otp: otpCode.optional(),
        token: z.string().trim().regex(/^[a-f0-9]{64}$/i).optional(),
        password 
    }), req.body);

    let user = null;

    if (d.token) {
        const hash = hashValue(d.token);
        user = await User.findOne({ resetTokenHash: hash, resetExpiresAt: { $gt: new Date() }, status: 'active' }).select('+resetTokenHash');
    } else if (d.email && d.otp) {
        user = await User.findOne({ email: d.email, resetExpiresAt: { $gt: new Date() }, status: 'active' }).select('+resetOtp +resetTokenHash +passwordHash');
        if (user) {
            const otpHash = hashValue(d.otp);
            if (!safeHashEquals(user.resetOtp, otpHash)) user = null;
        }
    }

    if (!user) {
        throw httpError(400, 'Password reset link or OTP code is invalid or has expired.');
    }

    user.passwordHash = await bcrypt.hash(d.password, 12);
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    user.resetOtp = undefined;
    user.resetTokenHash = undefined;
    user.resetExpiresAt = undefined;
    await user.save();

    clearCookie(res);
    res.json({ message: 'Your password has been changed successfully. You may now sign in.' });
});
