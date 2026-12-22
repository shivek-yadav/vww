/**
 * Input Sanitization Middleware
 * Recursively strips NoSQL query operators ('$*', '*.*'), prototype-pollution keys
 * ('__proto__', 'constructor', 'prototype'), and null bytes from req.body, req.query, and req.params.
 */

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeObject(obj, depth = 0) {
    if (depth > 20) {
        return undefined;
    }

    if (typeof obj === 'string') {
        return obj.replace(/\0/g, '');
    }

    if (!obj || typeof obj !== 'object') {
        return obj;
    }

    if (obj instanceof Date) {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(item => sanitizeObject(item, depth + 1));
    }

    const clean = {};
    for (const key of Object.keys(obj)) {
        if (BLOCKED_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
            continue;
        }
        const sanitizedVal = sanitizeObject(obj[key], depth + 1);
        if (sanitizedVal !== undefined) {
            clean[key] = sanitizedVal;
        }
    }
    return clean;
}

export function sanitizeInputs(req, res, next) {
    if (req.body) {
        req.body = sanitizeObject(req.body);
    }
    if (req.query) {
        req.query = sanitizeObject(req.query);
    }
    if (req.params) {
        req.params = sanitizeObject(req.params);
    }
    next();
}
