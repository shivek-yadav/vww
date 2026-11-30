import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
        return null;
    }

    if (host) {
        transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
            tls: { rejectUnauthorized: false }
        });
    } else if (user.includes('@gmail.com') || process.env.EMAIL_SERVICE === 'gmail') {
        transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user, pass }
        });
    }

    return transporter;
}

const FROM_ADDRESS = process.env.SMTP_FROM || '"Vijay Woollen Works" <noreply@vijaywoollenworks.com>';

function getEmailTemplate({ title, headline, name, message, otp, ctaUrl, ctaText, note }) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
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
                                <h1 style="margin: 0 0 6px 0; font-size: 20px; letter-spacing: 1.5px; font-weight: 800; text-transform: uppercase;">VIJAY WOOLLEN WORKS</h1>
                                <p style="margin: 0; font-size: 11px; letter-spacing: 1.5px; color: #93c5fd; text-transform: uppercase; font-weight: 600;">Ludhiana · Uniforms & Winter Knitwear Manufacturer</p>
                            </td>
                        </tr>

                        <!-- Body Content -->
                        <tr>
                            <td style="padding: 36px 32px 28px 32px;">
                                <h2 style="margin: 0 0 14px 0; font-size: 20px; color: #0f172a; font-weight: 700;">${headline}</h2>
                                <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #334155;">Hello <strong>${name || 'Valued Client'}</strong>,</p>
                                <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">${message}</p>

                                ${otp ? `
                                <div style="margin: 28px 0; text-align: center; background: #eff6ff; border: 2px dashed #93c5fd; border-radius: 12px; padding: 22px;">
                                    <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #1e40af; font-weight: 700; margin-bottom: 8px;">Your 6-Digit One-Time Code</div>
                                    <div style="font-size: 36px; font-weight: 900; letter-spacing: 10px; color: #1e3a8a; font-family: monospace;">${otp}</div>
                                    <div style="font-size: 12px; color: #64748b; margin-top: 8px;">Valid for 15 minutes. Do not share this OTP with anyone.</div>
                                </div>
                                ` : ''}

                                ${ctaUrl ? `
                                <div style="text-align: center; margin: 28px 0;">
                                    <a href="${ctaUrl}" style="background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #ffffff; text-decoration: none; padding: 14px 32px; font-size: 14px; font-weight: 700; border-radius: 8px; display: inline-block; box-shadow: 0 4px 14px rgba(37,99,235,0.35);">
                                        ${ctaText || 'Proceed to Verify'}
                                    </a>
                                </div>
                                ` : ''}

                                ${note ? `
                                <div style="background: #f8fafc; border-left: 4px solid #cbd5e1; padding: 12px 16px; margin: 24px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.5;">
                                    ${note}
                                </div>
                                ` : ''}
                            </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; font-size: 11.5px; color: #64748b; text-align: center; line-height: 1.6;">
                                <p style="margin: 0 0 4px 0;"><strong>Vijay Woollen Works (VWW)</strong> · B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana - 141008, Punjab</p>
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
export async function sendVerificationOtpEmail(toEmail, name, otp) {
    const mailOptions = {
        from: FROM_ADDRESS,
        to: toEmail,
        subject: `[Vijay Woollen Works] ${otp} is your Email Verification Code`,
        text: `Welcome to Vijay Woollen Works! Your 6-digit email verification code is: ${otp}. It expires in 15 minutes.`,
        html: getEmailTemplate({
            title: 'Verify Your Email - Vijay Woollen Works',
            headline: 'Verify Your Account Email',
            name,
            message: 'Thank you for registering on the Vijay Woollen Works wholesale platform. To activate your wholesale purchasing and sample request features, please verify your email address using the one-time password (OTP) below:',
            otp,
            note: 'Security Note: If you did not create an account with Vijay Woollen Works, please safely disregard this email.'
        })
    };

    const client = getTransporter();
    if (client) {
        try {
            const info = await client.sendMail(mailOptions);
            console.log(`[EMAIL SENT] Verification OTP sent to ${toEmail}. MessageId: ${info.messageId}`);
            return { success: true, messageId: info.messageId };
        } catch (err) {
            console.error(`[EMAIL ERROR] Failed to send via SMTP to ${toEmail}: ${err.message}`);
        }
    }

    // Dev / Fallback mode
    console.log(`\n======================================================`);
    console.log(`[EMAIL SERVICE DEV/FALLBACK]`);
    console.log(`Type: EMAIL VERIFICATION OTP`);
    console.log(`To: ${toEmail} (${name || 'Client'})`);
    console.log(`OTP Code: >>> ${otp} <<< (Valid for 15 minutes)`);
    console.log(`======================================================\n`);

    return { success: true, fallback: true, otp };
}

/**
 * Sends a 6-digit password reset OTP and direct link to a user.
 */
export async function sendPasswordResetOtpEmail(toEmail, name, otp, resetUrl) {
    const mailOptions = {
        from: FROM_ADDRESS,
        to: toEmail,
        subject: `[Vijay Woollen Works] ${otp} is your Password Reset Code`,
        text: `You requested a password reset for Vijay Woollen Works. Your 6-digit reset code is: ${otp}. Valid for 15 minutes. Or reset at: ${resetUrl}`,
        html: getEmailTemplate({
            title: 'Password Reset - Vijay Woollen Works',
            headline: 'Reset Your Password',
            name,
            message: 'We received a request to reset your password for Vijay Woollen Works. You can enter the 6-digit OTP code on the reset page or click the link below to set a new password:',
            otp,
            ctaUrl: resetUrl,
            ctaText: 'Reset Password Directly',
            note: 'Security Notice: This password reset code is valid for 15 minutes. If you did not request a password reset, your account is still secure and you can safely ignore this message.'
        })
    };

    const client = getTransporter();
    if (client) {
        try {
            const info = await client.sendMail(mailOptions);
            console.log(`[EMAIL SENT] Password Reset OTP sent to ${toEmail}. MessageId: ${info.messageId}`);
            return { success: true, messageId: info.messageId };
        } catch (err) {
            console.error(`[EMAIL ERROR] Failed to send password reset via SMTP to ${toEmail}: ${err.message}`);
        }
    }

    // Dev / Fallback mode
    console.log(`\n======================================================`);
    console.log(`[EMAIL SERVICE DEV/FALLBACK]`);
    console.log(`Type: PASSWORD RESET OTP`);
    console.log(`To: ${toEmail} (${name || 'Client'})`);
    console.log(`OTP Code: >>> ${otp} <<< (Valid for 15 minutes)`);
    console.log(`Direct Link: ${resetUrl}`);
    console.log(`======================================================\n`);

    return { success: true, fallback: true, otp, resetUrl };
}
