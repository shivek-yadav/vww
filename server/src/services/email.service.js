import nodemailer from 'nodemailer';

let transporter = null;

function cleanEnv(val) {
    return String(val || '').trim().replace(/^["']|["']$/g, '');
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getFromAddress() {
    const raw = cleanEnv(process.env.SMTP_FROM);
    if (raw) return raw;
    const smtpUser = cleanEnv(process.env.SMTP_USER);
    return smtpUser
        ? `"Vijay Woollen Work" <${smtpUser}>`
        : '"Vijay Woollen Work" <noreply@vijaywoollenwork.com>';
}

function parseFromParts(fromStr) {
    const match = String(fromStr || '').match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
    if (match) {
        return { name: (match[1] || 'Vijay Woollen Work').trim(), email: match[2].trim() };
    }
    return { name: 'Vijay Woollen Work', email: String(fromStr || 'noreply@vijaywoollenwork.com').trim() };
}

function getTransporter() {
    if (transporter) return transporter;

    const host = cleanEnv(process.env.SMTP_HOST);
    const port = Number(cleanEnv(process.env.SMTP_PORT) || 587);
    const user = cleanEnv(process.env.SMTP_USER);
    const pass = cleanEnv(process.env.SMTP_PASS);

    if (!user || !pass) {
        return null;
    }

    const timeoutOpts = {
        family: 4,
        connectionTimeout: 6000,
        greetingTimeout: 6000,
        socketTimeout: 8000
    };

    if (host) {
        transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
            ...timeoutOpts
        });
    } else if (user.includes('@gmail.com') || process.env.EMAIL_SERVICE === 'gmail') {
        transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            auth: { user, pass },
            ...timeoutOpts
        });
    }

    return transporter;
}

async function sendViaHttpsApi({ to, subject, text, html }) {
    const fromStr = getFromAddress();
    const { name: fromName, email: fromEmail } = parseFromParts(fromStr);

    // 1. Resend HTTPS API (Port 443 - works on Render Free Tier)
    const resendKey = cleanEnv(process.env.RESEND_API_KEY);
    if (resendKey) {
        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${resendKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ from: fromStr, to: [to], subject, text, html }),
            signal: AbortSignal.timeout(8000)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(`Resend API ${res.status}: ${data.message || res.statusText}`);
        }
        return { provider: 'resend', messageId: data.id };
    }

    // 2. Brevo HTTP API (Port 443 - works on Render Free Tier without domain DNS setup)
    const brevoKey = cleanEnv(process.env.BREVO_API_KEY);
    if (brevoKey) {
        const res = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'api-key': brevoKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                sender: { name: fromName, email: fromEmail },
                to: [{ email: to }],
                subject,
                textContent: text,
                htmlContent: html
            }),
            signal: AbortSignal.timeout(8000)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(`Brevo API ${res.status}: ${data.message || res.statusText}`);
        }
        return { provider: 'brevo', messageId: data.messageId };
    }

    // 3. Optional HTTPS Email Webhook (e.g., Google Apps Script Gmail relay)
    const webhookUrl = cleanEnv(process.env.EMAIL_WEBHOOK_URL);
    if (webhookUrl) {
        const webhookSecret = cleanEnv(process.env.EMAIL_WEBHOOK_SECRET);
        const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(webhookSecret ? { 'X-Webhook-Secret': webhookSecret } : {})
            },
            body: JSON.stringify({ to, subject, text, html, secret: webhookSecret }),
            signal: AbortSignal.timeout(8000)
        });
        if (!res.ok) {
            throw new Error(`Email webhook ${res.status}: ${res.statusText}`);
        }
        return { provider: 'webhook', messageId: `webhook-${Date.now()}` };
    }

    return null;
}

async function dispatchEmail({ to, subject, text, html, fallbackLog }) {
    // Prefer HTTPS (port 443) APIs first since Render Free Tier blocks outbound SMTP ports 25/465/587
    try {
        const apiRes = await sendViaHttpsApi({ to, subject, text, html });
        if (apiRes) {
            console.log(`[EMAIL SENT via ${apiRes.provider}] To: ${to} MessageId: ${apiRes.messageId}`);
            return { success: true, messageId: apiRes.messageId, provider: apiRes.provider };
        }
    } catch (err) {
        console.error(`[EMAIL ERROR] HTTPS email delivery failed to ${to}: ${err.message}`);
    }

    const client = getTransporter();
    if (client) {
        try {
            const info = await client.sendMail({ from: getFromAddress(), to, subject, text, html });
            console.log(`[EMAIL SENT via SMTP] To: ${to} MessageId: ${info.messageId}`);
            return { success: true, messageId: info.messageId, provider: 'smtp' };
        } catch (err) {
            const hint = /timeout|ETIMEDOUT|ECONNREFUSED/i.test(err.message)
                ? ' (Note: Render Free Tier blocks outbound SMTP ports 25/465/587 — set BREVO_API_KEY, RESEND_API_KEY, or EMAIL_WEBHOOK_URL to send over HTTPS port 443)'
                : '';
            console.error(`[EMAIL ERROR] Failed to send via SMTP to ${to}: ${err.message}${hint}`);
        }
    }

    // Never log plaintext OTPs or reset links in production logs (CWE-532)
    if (process.env.NODE_ENV === 'production') {
        console.warn(`[EMAIL FALLBACK] Email delivery skipped/unavailable in production for ${to}. Configure BREVO_API_KEY, RESEND_API_KEY, or EMAIL_WEBHOOK_URL.`);
        return { success: false, fallback: true };
    }

    fallbackLog();
    return { success: true, fallback: true };
}

function getEmailTemplate({ title, headline, name, message, otp, ctaUrl, ctaText, note }) {
    const safeTitle = escapeHtml(title);
    const safeHeadline = escapeHtml(headline);
    const safeName = escapeHtml(name || 'Valued Client');
    const safeMessage = escapeHtml(message);
    const safeOtp = otp ? escapeHtml(otp) : '';
    const safeCtaText = escapeHtml(ctaText || 'Proceed to Verify');
    const safeNote = note ? escapeHtml(note) : '';
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${safeTitle}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9; padding: 30px 10px;">
            <tr>
                <td align="center">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
                        <!-- Header -->
                        <tr>
                            <td align="center" style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 32px 24px; color: #ffffff;">
                                <div style="display: inline-block; background: #ffffff; color: #1e3a8a; font-weight: 900; font-size: 20px; width: 44px; height: 44px; line-height: 44px; border-radius: 12px; margin-bottom: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.2);">
                                    VWW
                                </div>
                                <h1 style="margin: 0 0 6px 0; font-size: 20px; letter-spacing: 1.5px; font-weight: 800; text-transform: uppercase;">VIJAY WOOLLEN WORK</h1>
                                <p style="margin: 0; font-size: 11px; letter-spacing: 1.5px; color: #93c5fd; text-transform: uppercase; font-weight: 600;">Ludhiana · Uniforms & Winter Knitwear Manufacturer</p>
                            </td>
                        </tr>

                        <!-- Body Content -->
                        <tr>
                            <td style="padding: 36px 32px 28px 32px;">
                                <h2 style="margin: 0 0 14px 0; font-size: 20px; color: #0f172a; font-weight: 700;">${safeHeadline}</h2>
                                <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">Hello <strong>${safeName}</strong>,</p>
                                <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">${safeMessage}</p>

                                ${safeOtp ? `
                                <div style="margin: 28px 0; text-align: center; background: #eff6ff; border: 2px dashed #93c5fd; border-radius: 12px; padding: 22px;">
                                    <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #1e40af; font-weight: 700; margin-bottom: 10px;">Your 6-Digit One-Time Code</div>
                                    <div style="display: inline-block; background: #ffffff; border: 2px solid #2563eb; border-radius: 10px; padding: 10px 24px; font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #1e3a8a; font-family: monospace; font-variant-numeric: tabular-nums; user-select: all; -webkit-user-select: all; -moz-user-select: all; -ms-user-select: all; cursor: pointer;">${safeOtp}</div>
                                    <div style="font-size: 12.5px; color: #1e40af; font-weight: 600; margin-top: 10px;">Tap / Click the code above to highlight &amp; copy</div>
                                    <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">Valid for 15 minutes. Do not share this OTP with anyone.</div>
                                </div>
                                ` : ''}

                                ${ctaUrl ? `
                                <div style="text-align: center; margin: 28px 0;">
                                    <a href="${escapeHtml(ctaUrl)}" style="background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #ffffff; text-decoration: none; padding: 14px 32px; font-size: 14px; font-weight: 700; border-radius: 8px; display: inline-block; box-shadow: 0 4px 14px rgba(37,99,235,0.35);">
                                        ${safeCtaText}
                                    </a>
                                </div>
                                ` : ''}

                                ${safeNote ? `
                                <div style="background: #f8fafc; border-left: 4px solid #cbd5e1; padding: 12px 16px; margin: 24px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.5;">
                                    ${safeNote}
                                </div>
                                ` : ''}
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; font-size: 11.5px; color: #64748b; text-align: center; line-height: 1.6;">
                                <p style="margin: 0 0 4px 0;"><strong>Vijay Woollen Work (VWW)</strong> · B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana - 141008, Punjab</p>
                                <p style="margin: 0 0 4px 0;">GSTIN: 03AWNPV3468J1ZX · MSME Registered · Call: +91 84272 57106</p>
                                <p style="margin: 8px 0 0 0; color: #94a3b8; font-size: 11px;">This is an automated system message. Please do not reply directly to this email.</p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
}

/**
 * Sends a 6-digit email verification OTP to a user.
 */
export async function sendVerificationOtpEmail(toEmail, name, otp, verifyUrl = '') {
    const subject = `[Vijay Woollen Work] ${otp} is your Email Verification Code`;
    const text = `Welcome to Vijay Woollen Work! Your 6-digit email verification code is: ${otp} (Valid for 15 minutes).${verifyUrl ? `\nVerify directly at: ${verifyUrl}` : ''}`;
    const html = getEmailTemplate({
        title: 'Verify Your Email - Vijay Woollen Work',
        headline: 'Verify Your Account Email',
        name,
        message: 'Thank you for signing in on the Vijay Woollen Work wholesale platform. Tap the OTP code below to highlight & copy it, or click the button to open & auto-fill verification:',
        otp,
        ...(verifyUrl ? { ctaUrl: verifyUrl, ctaText: `Auto-Fill & Verify (${otp})` } : {}),
        note: 'Security Note: Your browser verification screen stays active for 15 minutes so you can switch back smoothly. If you did not sign in, please disregard this email.'
    });

    const result = await dispatchEmail({
        to: toEmail,
        subject,
        text,
        html,
        fallbackLog: () => {
            console.log(`\n======================================================`);
            console.log(`[EMAIL SERVICE DEV/FALLBACK]`);
            console.log(`Type: EMAIL VERIFICATION OTP`);
            console.log(`To: ${toEmail} (${name || 'Client'})`);
            console.log(`OTP Code: >>> ${otp} <<< (Valid for 15 minutes)`);
            console.log(`======================================================\n`);
        }
    });

    return result.fallback ? { ...result, ...(process.env.NODE_ENV !== 'production' ? { otp } : {}) } : result;
}

/**
 * Sends a 6-digit password reset OTP and direct link to a user.
 */
export async function sendPasswordResetOtpEmail(toEmail, name, otp, resetUrl) {
    const subject = `[Vijay Woollen Work] ${otp} is your Password Reset Code`;
    const text = `You requested a password reset for Vijay Woollen Work. Your 6-digit reset code is: ${otp}. Valid for 15 minutes. Or reset at: ${resetUrl}`;
    const html = getEmailTemplate({
        title: 'Password Reset - Vijay Woollen Work',
        headline: 'Reset Your Password',
        name,
        message: 'We received a request to reset your password for Vijay Woollen Work. You can enter the 6-digit OTP code on the reset page or click the link below to set a new password:',
        otp,
        ctaUrl: resetUrl,
        ctaText: 'Reset Password Directly',
        note: 'Security Notice: This password reset code is valid for 15 minutes. If you did not request a password reset, your account is still secure and you can safely ignore this message.'
    });

    const result = await dispatchEmail({
        to: toEmail,
        subject,
        text,
        html,
        fallbackLog: () => {
            console.log(`\n======================================================`);
            console.log(`[EMAIL SERVICE DEV/FALLBACK]`);
            console.log(`Type: PASSWORD RESET OTP`);
            console.log(`To: ${toEmail} (${name || 'Client'})`);
            console.log(`OTP Code: >>> ${otp} <<< (Valid for 15 minutes)`);
            console.log(`Direct Link: ${resetUrl}`);
            console.log(`======================================================\n`);
        }
    });

    return result.fallback ? { ...result, ...(process.env.NODE_ENV !== 'production' ? { otp, resetUrl } : {}) } : result;
}

/**
 * Sends login credentials (email + password) when Admin creates or updates a client account.
 */
export async function sendAdminCreatedAccountEmail({ toEmail, name, orgName, password, loginUrl, isPasswordReset = false }) {
    const safeEmail = escapeHtml(toEmail);
    const safePassword = escapeHtml(password);
    const safeOrg = orgName ? ` (${escapeHtml(orgName)})` : '';
    const subject = isPasswordReset
        ? `[Vijay Woollen Work] Your Updated Client Portal Login Credentials`
        : `[Vijay Woollen Work] Your Wholesale Client Account is Ready`;
    const text =
        `Hello ${name || 'Valued Client'},\n\n` +
        `${isPasswordReset ? 'Your Vijay Woollen Work Client Portal login credentials have been updated by our factory team.' : 'Your Vijay Woollen Work B2B Client Portal profile has been created.'}\n\n` +
        `Login URL: ${loginUrl}\n` +
        `User ID (Email): ${toEmail}\n` +
        `Password: ${password}\n\n` +
        `You can sign in directly (no OTP required) to view your wholesale orders, live production/dispatch status, transport bilty details, and invoices/documents.\n\n` +
        `Vijay Woollen Work, Ludhiana (+91 84272 57106)`;

    const baseHtml = getEmailTemplate({
        title: isPasswordReset ? 'Updated Client Portal Credentials' : 'Your Wholesale Account Credentials',
        headline: isPasswordReset ? 'Updated Client Portal Credentials' : 'Your Wholesale Account is Active',
        name,
        message: `${isPasswordReset ? 'Our Ludhiana factory team has updated your login password' : 'Our Ludhiana factory team has created your verified B2B Client Portal account'}${safeOrg}. Sign in anytime using the User ID & Password below to track orders, status updates, and download invoices/documents:`,
        ctaUrl: loginUrl,
        ctaText: 'Sign In to Client Portal',
        note: 'No OTP verification is required to sign in. We recommend saving this email or updating your password after logging in.'
    });

    const credentialsBox = `
        <div style="margin: 22px 0; background: #eff6ff; border: 1.5px solid #93c5fd; border-radius: 12px; padding: 18px 20px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #1e40af; font-weight: 700; margin-bottom: 10px;">Your Client Portal Login Details</div>
            <div style="font-size: 13.5px; color: #0f172a; margin-bottom: 6px;"><strong>Portal Link:</strong> <a href="${escapeHtml(loginUrl)}" style="color: #1d4ed8;">${escapeHtml(loginUrl)}</a></div>
            <div style="font-size: 13.5px; color: #0f172a; margin-bottom: 6px;"><strong>User ID (Email):</strong> <span style="font-family: monospace; background: #ffffff; padding: 2px 6px; border-radius: 4px; border: 1px solid #cbd5e1;">${safeEmail}</span></div>
            <div style="font-size: 13.5px; color: #0f172a;"><strong>Password:</strong> <span style="font-family: monospace; font-size: 15px; font-weight: 800; color: #1e3a8a; background: #ffffff; padding: 3px 8px; border-radius: 4px; border: 1px solid #93c5fd;">${safePassword}</span></div>
        </div>
    `;

    const html = baseHtml.replace('<!-- Body Content -->', '<!-- Body Content -->').replace(
        '<div style="text-align: center; margin: 28px 0;">',
        `${credentialsBox}<div style="text-align: center; margin: 28px 0;">`
    );

    const result = await dispatchEmail({
        to: toEmail,
        subject,
        text,
        html,
        fallbackLog: () => {
            console.log(`\n======================================================`);
            console.log(`[EMAIL SERVICE DEV/FALLBACK]`);
            console.log(`Type: ${isPasswordReset ? 'ADMIN PASSWORD UPDATE' : 'ADMIN CREATED ACCOUNT'}`);
            console.log(`To: ${toEmail} (${name || 'Client'})`);
            console.log(`Login URL: ${loginUrl}`);
            console.log(`======================================================\n`);
        }
    });

    return result;
}

/**
 * Sends a 6-digit security OTP to Admin's email before applying Factory Settings or Login Question changes.
 */
export async function sendAdminSettingsOtpEmail(toEmail, name, otp, actionSummary = 'Admin Settings Update') {
    const subject = `[Vijay Woollen Work Security] ${otp} is your Admin Verification OTP`;
    const text = `Admin Security Verification (${actionSummary}): Your 6-digit OTP code is ${otp}. Valid for 10 minutes. Do not share this code.`;
    const html = getEmailTemplate({
        title: 'Admin Security Verification - Vijay Woollen Work',
        headline: 'Admin Settings / Security OTP',
        name: name || 'Administrator',
        message: `A sensitive configuration update (${actionSummary}) was requested in the Vijay Woollen Work Admin Console. Enter the 6-digit OTP code below to authorize this change:`,
        otp,
        note: 'Security Alert: This code expires in 10 minutes. If you did not initiate this change, do not share this OTP and review your admin activity log immediately.'
    });

    const result = await dispatchEmail({
        to: toEmail,
        subject,
        text,
        html,
        fallbackLog: () => {
            console.log(`\n======================================================`);
            console.log(`[EMAIL SERVICE DEV/FALLBACK]`);
            console.log(`Type: ADMIN SECURITY OTP (${actionSummary})`);
            console.log(`To: ${toEmail}`);
            console.log(`OTP Code: >>> ${otp} <<< (Valid for 10 minutes)`);
            console.log(`======================================================\n`);
        }
    });

    return result.fallback ? { ...result, ...(process.env.NODE_ENV !== 'production' ? { otp } : {}) } : result;
}
