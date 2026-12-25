/**
 * Persists pending OTP / 2FA verification state across mobile browser tab switches
 * and OS-triggered page reloads (e.g., when user switches to Gmail app to read OTP).
 */

const PREFIX = 'vww_pending_otp_v1_';

export function savePendingOtp(flowKey, data, ttlMs = 15 * 60 * 1000) {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const record = {
        ...data,
        expiresAt: data?.expiresAt || (Date.now() + ttlMs)
    };
    try {
        window.localStorage.setItem(`${PREFIX}${flowKey}`, JSON.stringify(record));
    } catch {
        // ignore storage quota errors
    }
    return record;
}

export function loadPendingOtp(flowKey) {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
        const raw = window.localStorage.getItem(`${PREFIX}${flowKey}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.expiresAt || Date.now() > Number(parsed.expiresAt)) {
            window.localStorage.removeItem(`${PREFIX}${flowKey}`);
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

export function clearPendingOtp(flowKey) {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        window.localStorage.removeItem(`${PREFIX}${flowKey}`);
    } catch {
        // ignore
    }
}

/** Extracts a 6-digit OTP cleanly even if the user copied surrounding email text. */
export function extractSixDigitOtp(rawText) {
    const str = String(rawText || '');
    const exactMatch = str.match(/\b(\d{6})\b/);
    if (exactMatch) return exactMatch[1];
    return str.replace(/\D/g, '').slice(0, 6);
}
