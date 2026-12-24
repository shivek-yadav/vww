/** Admin auth controllers with mandatory 2-Security-Question challenge & OTP recovery. */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { User } from '../../models/index.js';
import { issueCookie } from '../../middlewares/auth.middleware.js';
import { wrap, parse, httpError, clean, ensure } from '../../lib/utils.js';
import { sendAdminSettingsOtpEmail } from '../../services/email.service.js';
import { log } from '../../services/audit.service.js';

const getSecret = () => {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        return 'dfhjsbnjvfghgjnbjgnjrgtkjhtjthjkgfjhgjkhtjkj';
    }
    return process.env.JWT_SECRET;
};

const normAnswer = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');

export const SUGGESTED_ADMIN_QUESTIONS = [
    'What is your factory / birth city?',
    'What is the name of your first school?',
    'What is your secret family nickname or lucky number?',
    'Which yarn or knitwear item is your signature product?'
];

function getEnvQuestions() {
    const q1 = String(process.env.ADMIN_SEC_Q1 || '').trim();
    const a1 = normAnswer(process.env.ADMIN_SEC_A1);
    const q2 = String(process.env.ADMIN_SEC_Q2 || '').trim();
    const a2 = normAnswer(process.env.ADMIN_SEC_A2);
    if (q1 && a1 && q2 && a2) {
        return [
            { question: q1, plainAnswer: a1 },
            { question: q2, plainAnswer: a2 }
        ];
    }
    return null;
}

function signChallengeToken(user) {
    return jwt.sign(
        {
            sub: String(user._id),
            role: user.role,
            ver: user.sessionVersion || 0,
            purpose: 'admin_login_2fa'
        },
        getSecret(),
        { expiresIn: '10m' }
    );
}

async function resolveChallengeUser(challengeToken) {
    let payload;
    try {
        payload = jwt.verify(challengeToken, getSecret());
    } catch {
        throw httpError(401, 'Security challenge expired. Please sign in again.');
    }
    if (!payload || payload.purpose !== 'admin_login_2fa' || payload.role !== 'admin') {
        throw httpError(401, 'Invalid admin security challenge');
    }
    const user = await User.findOne({ _id: payload.sub, role: 'admin', status: 'active' })
        .select('+adminSecurityQuestions +adminSettingsOtpHash');
    if (!user || (user.sessionVersion || 0) !== payload.ver) {
        throw httpError(401, 'Admin session invalidated. Please sign in again.');
    }
    return user;
}

export const post_auth_login = wrap(async (req, res) => {
    const d = parse(z.object({ email: z.string().trim().toLowerCase().email().max(150), password: z.string().min(1).max(128) }), req.body);
    const user = await User.findOne({ email: d.email, role: 'admin', status: 'active' }).select('+passwordHash +adminSecurityQuestions');

    const envMaster = process.env.ADMIN_PASSWORD || '';
    const isEnvMaster = Boolean(envMaster && d.password === envMaster && d.email === (process.env.ADMIN_EMAIL || 'shivekyadav82@gmail.com').toLowerCase());
    const passwordValid = user && (isEnvMaster || (await bcrypt.compare(d.password, user.passwordHash)));

    if (!user || !passwordValid)
        throw httpError(401, 'Invalid admin credentials');

    if (isEnvMaster && !(await bcrypt.compare(d.password, user.passwordHash))) {
        user.passwordHash = await bcrypt.hash(d.password, 12);
        await user.save();
    }

    const challengeToken = signChallengeToken(user);
    const dbQuestions = Array.isArray(user.adminSecurityQuestions) && user.adminSecurityQuestions.length === 2
        ? user.adminSecurityQuestions
        : null;
    const envQuestions = dbQuestions ? null : getEnvQuestions();

    if (dbQuestions || envQuestions) {
        const list = dbQuestions || envQuestions;
        return res.json({
            requiresSecurityQuestions: true,
            challengeToken,
            email: user.email,
            questions: list.map((q, idx) => ({ index: idx, question: q.question })),
            message: 'Credentials verified. Answer your 2 security questions to enter Admin Console.'
        });
    }

    return res.json({
        requiresSecuritySetup: true,
        challengeToken,
        email: user.email,
        suggestedQuestions: SUGGESTED_ADMIN_QUESTIONS,
        message: 'First-time security setup: choose & save 2 security questions to protect Admin login.'
    });
});

export const post_auth_verify_questions = wrap(async (req, res) => {
    const d = parse(z.object({
        challengeToken: z.string().min(10).max(1000),
        answers: z.array(z.string().min(1).max(200)).length(2, 'Answer both security questions')
    }), req.body);

    const user = await resolveChallengeUser(d.challengeToken);
    const dbQuestions = Array.isArray(user.adminSecurityQuestions) && user.adminSecurityQuestions.length === 2
        ? user.adminSecurityQuestions
        : null;
    const envQuestions = dbQuestions ? null : getEnvQuestions();

    ensure(dbQuestions || envQuestions, 400, 'Security questions are not configured yet. Complete setup first.');

    if (dbQuestions) {
        const ok1 = await bcrypt.compare(normAnswer(d.answers[0]), dbQuestions[0].answerHash);
        const ok2 = await bcrypt.compare(normAnswer(d.answers[1]), dbQuestions[1].answerHash);
        if (!ok1 || !ok2) throw httpError(401, 'One or both security answers are incorrect');
    } else {
        const ok1 = normAnswer(d.answers[0]) === envQuestions[0].plainAnswer;
        const ok2 = normAnswer(d.answers[1]) === envQuestions[1].plainAnswer;
        if (!ok1 || !ok2) throw httpError(401, 'One or both security answers are incorrect');
    }

    user.lastLogin = new Date();
    await user.save();
    const token = issueCookie(res, user);
    await log({ user }, 'login', 'admin', user._id);
    res.json({ token, user: clean(user), message: 'Security questions verified. Welcome back!' });
});

export const post_auth_request_question_reset_otp = wrap(async (req, res) => {
    const d = parse(z.object({
        challengeToken: z.string().min(10).max(1000)
    }), req.body);

    const user = await resolveChallengeUser(d.challengeToken);
    const otp = String(crypto.randomInt(100000, 999999));
    user.adminSettingsOtpHash = await bcrypt.hash(otp, 10);
    user.adminSettingsOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const mailRes = await sendAdminSettingsOtpEmail(user.email, user.name, otp, 'Reset Admin Login Security Questions');
    res.json({
        message: `Verification OTP sent to ${user.email}`,
        email: user.email,
        ...(mailRes?.otp ? { devOtp: mailRes.otp } : {})
    });
});

export const post_auth_setup_questions = wrap(async (req, res) => {
    const d = parse(z.object({
        challengeToken: z.string().min(10).max(1000),
        otp: z.string().trim().length(6).optional(),
        questions: z.array(z.object({
            question: z.string().trim().min(5, 'Question must be at least 5 characters').max(200),
            answer: z.string().trim().min(2, 'Answer must be at least 2 characters').max(150)
        })).length(2, 'Exactly 2 security questions are required')
    }), req.body);

    const user = await resolveChallengeUser(d.challengeToken);
    const alreadyConfigured = (Array.isArray(user.adminSecurityQuestions) && user.adminSecurityQuestions.length === 2) || Boolean(getEnvQuestions());

    if (alreadyConfigured) {
        ensure(d.otp, 400, 'Security questions are already set. Provide the 6-digit Email OTP to reset them.');
        ensure(
            user.adminSettingsOtpHash &&
            user.adminSettingsOtpExpiresAt &&
            new Date(user.adminSettingsOtpExpiresAt) > new Date(),
            400,
            'OTP expired or not requested. Request a fresh Email OTP first.'
        );
        const otpMatch = await bcrypt.compare(d.otp, user.adminSettingsOtpHash);
        ensure(otpMatch, 401, 'Invalid Email OTP code');
        user.adminSettingsOtpHash = undefined;
        user.adminSettingsOtpExpiresAt = undefined;
    }

    ensure(
        d.questions[0].question.toLowerCase() !== d.questions[1].question.toLowerCase(),
        400,
        'Choose two distinct security questions'
    );

    const [hash1, hash2] = await Promise.all([
        bcrypt.hash(normAnswer(d.questions[0].answer), 12),
        bcrypt.hash(normAnswer(d.questions[1].answer), 12)
    ]);

    user.adminSecurityQuestions = [
        { question: d.questions[0].question, answerHash: hash1 },
        { question: d.questions[1].question, answerHash: hash2 }
    ];
    user.lastLogin = new Date();
    await user.save();

    const token = issueCookie(res, user);
    await log({ user }, 'setup_2fa_questions', 'admin', user._id);
    res.json({ token, user: clean(user), message: 'Security questions saved! Welcome to Admin Console.' });
});

export const get_auth_me = (req, res) => res.json({ user: clean(req.user) });
