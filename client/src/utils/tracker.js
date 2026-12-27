/**
 * Lightweight first-party site visitor, cart & user-action analytics tracker.
 * Runs non-blocking via fetch keepalive so it never slows page rendering or INP.
 */

const VISITOR_STORAGE_KEY = 'vww_visitor_id';
const SESSION_STORAGE_KEY = 'vww_session_id';

function createRandomId(prefix) {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        }
    } catch {
        // Fallback
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getVisitorId() {
    if (typeof window === 'undefined') return 'ssr_visitor';
    try {
        let id = localStorage.getItem(VISITOR_STORAGE_KEY);
        if (!id) {
            id = createRandomId('vis');
            localStorage.setItem(VISITOR_STORAGE_KEY, id);
        }
        return id;
    } catch {
        return createRandomId('vis');
    }
}

function getSessionId() {
    if (typeof window === 'undefined') return 'ssr_session';
    try {
        let id = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (!id) {
            id = createRandomId('ses');
            sessionStorage.setItem(SESSION_STORAGE_KEY, id);
        }
        return id;
    } catch {
        return createRandomId('ses');
    }
}

function detectClientDevice() {
    if (typeof window === 'undefined') return 'desktop';
    const w = window.innerWidth || 1280;
    if (w <= 640) return 'mobile';
    if (w <= 1024) return 'tablet';
    return 'desktop';
}

let lastTrackedPageKey = '';
let lastTrackedPageTs = 0;

export function trackEvent(event, { path, label = '', value = 0 } = {}) {
    if (typeof window === 'undefined') return;
    const currentPath = String(path || window.location?.pathname || '/').split('?')[0];

    // Do not pollute storefront visitor analytics with Admin console sessions
    if (currentPath.startsWith('/admin')) return;

    // Deduplicate identical consecutive page_view calls within 2 seconds (e.g. StrictMode double-effect)
    if (event === 'page_view') {
        const key = `${currentPath}|${label}`;
        const now = Date.now();
        if (key === lastTrackedPageKey && now - lastTrackedPageTs < 2000) {
            return;
        }
        lastTrackedPageKey = key;
        lastTrackedPageTs = now;
    }

    const baseUrl = import.meta.env.VITE_API_URL || '/api/v1';
    const endpoint = `${baseUrl.replace(/\/$/, '')}/analytics/track`;
    const token = (() => {
        try {
            return localStorage.getItem('vww_token') || '';
        } catch {
            return '';
        }
    })();

    const payload = {
        visitorId: getVisitorId(),
        sessionId: getSessionId(),
        event,
        path: currentPath.slice(0, 180),
        label: String(label || '').slice(0, 200),
        value: Number(value) || 0,
        device: detectClientDevice(),
        referrer: String(document.referrer || 'direct').slice(0, 250)
    };

    try {
        fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify(payload),
            credentials: 'include',
            keepalive: true
        }).catch(() => {});
    } catch {
        // Never disrupt user interaction
    }
}
