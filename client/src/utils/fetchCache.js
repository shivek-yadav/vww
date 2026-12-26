const MEMORY_CACHE = new Map();
const INFLIGHT_REQUESTS = new Map();
const DEFAULT_TTL_MS = 60 * 1000; // 60 seconds client-side read cache
const STORAGE_PREFIX = 'vww_fc_';

/** Deduplicates simultaneous identical GET requests so duplicate network calls don't fire in parallel. */
export function dedupeFetch(key, fetcher) {
    if (!key) return fetcher();
    const existing = INFLIGHT_REQUESTS.get(key);
    if (existing) return existing;

    const promise = Promise.resolve()
        .then(fetcher)
        .finally(() => {
            if (INFLIGHT_REQUESTS.get(key) === promise) {
                INFLIGHT_REQUESTS.delete(key);
            }
        });
    INFLIGHT_REQUESTS.set(key, promise);
    return promise;
}

export function getCachedFetch(url, ttlMs = DEFAULT_TTL_MS) {
    if (!url) return null;
    const now = Date.now();
    const mem = MEMORY_CACHE.get(url);
    if (mem && now - mem.at < ttlMs) {
        return mem.data;
    }
    try {
        if (typeof sessionStorage !== 'undefined') {
            const raw = sessionStorage.getItem(STORAGE_PREFIX + url);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && now - parsed.at < ttlMs) {
                    MEMORY_CACHE.set(url, parsed);
                    return parsed.data;
                }
            }
        }
    } catch {
        // ignore storage quota errors
    }
    return null;
}

export function setCachedFetch(url, data) {
    if (!url) return;
    const entry = { at: Date.now(), data };
    MEMORY_CACHE.set(url, entry);
    try {
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(STORAGE_PREFIX + url, JSON.stringify(entry));
        }
    } catch {
        // ignore storage quota errors
    }
}

export function clearFetchCache(prefix = '') {
    if (!prefix) {
        MEMORY_CACHE.clear();
        try {
            if (typeof sessionStorage !== 'undefined') {
                Object.keys(sessionStorage)
                    .filter(k => k.startsWith(STORAGE_PREFIX))
                    .forEach(k => sessionStorage.removeItem(k));
            }
        } catch {
            // ignore
        }
        return;
    }

    for (const k of [...MEMORY_CACHE.keys()]) {
        if (k.includes(prefix)) MEMORY_CACHE.delete(k);
    }
    try {
        if (typeof sessionStorage !== 'undefined') {
            Object.keys(sessionStorage)
                .filter(k => k.startsWith(STORAGE_PREFIX) && k.includes(prefix))
                .forEach(k => sessionStorage.removeItem(k));
        }
    } catch {
        // ignore
    }
}
