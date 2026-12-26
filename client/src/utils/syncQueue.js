import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api';
import { clearFetchCache } from './fetchCache';

export const SYNC_STORAGE_KEY = 'vww_pending_sync_v1';
export const SYNC_DLQ_STORAGE_KEY = 'vww_sync_dlq_v1';
export const SYNC_DEBOUNCE_MS = 20000; // 20 seconds client buffer window
export const SYNC_MAX_WAIT_MS = 22000; // 22 seconds max batching window

let queue = [];
let deadLetters = [];
let flushTimer = null;
let countdownTimer = null;
let flushing = false;
let listeners = new Set();
let callbacksByKey = new Map();

function hasDom() {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

function loadJsonArray(storageKey) {
    if (!hasDom()) return [];
    try {
        const raw = localStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function persistArray(storageKey, arr) {
    if (!hasDom()) return;
    try {
        if (!arr || arr.length === 0) {
            localStorage.removeItem(storageKey);
        } else {
            localStorage.setItem(storageKey, JSON.stringify(arr));
        }
    } catch {
        // ignore storage errors
    }
}

function loadQueue() {
    return loadJsonArray(SYNC_STORAGE_KEY);
}

function persistQueue() {
    persistArray(SYNC_STORAGE_KEY, queue);
}

function persistDeadLetters() {
    persistArray(SYNC_DLQ_STORAGE_KEY, deadLetters);
}

export function getSyncSnapshot() {
    const now = Date.now();
    let secondsLeft = 0;
    if (queue.length > 0) {
        const nextFlushAt = Math.min(...queue.map(item => item.flushAt || now));
        secondsLeft = Math.max(0, Math.ceil((nextFlushAt - now) / 1000));
    }
    return {
        pendingCount: queue.length,
        pendingLabels: queue.map(x => x.label || x.url),
        deadLetterCount: deadLetters.length,
        deadLetters: [...deadLetters],
        secondsLeft,
        flushing
    };
}

function notify() {
    const snap = getSyncSnapshot();
    listeners.forEach(fn => {
        try {
            fn(snap);
        } catch {
            // ignore subscriber errors
        }
    });
}

function scheduleFlush() {
    if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
    }
    if (queue.length === 0) {
        notify();
        return;
    }
    const now = Date.now();
    const nextFlushAt = Math.min(...queue.map(item => item.flushAt || (now + SYNC_DEBOUNCE_MS)));
    const waitMs = Math.max(50, nextFlushAt - now);

    flushTimer = setTimeout(() => {
        flushPendingWrites().catch(() => {});
    }, waitMs);

    countdownTimer = setInterval(() => {
        if (queue.length === 0) {
            clearInterval(countdownTimer);
            countdownTimer = null;
            return;
        }
        notify();
    }, 1000);

    notify();
}

export function queueBufferedWrite({
    key,
    method = 'PATCH',
    url,
    payload,
    label = 'Changes',
    onSynced,
    onError
}) {
    const upperMethod = method.toUpperCase();
    const opKey = key || `${upperMethod}:${url}`;
    const now = Date.now();

    // If deleting a resource, drop any pending PATCH/PUT on the exact same URL
    if (upperMethod === 'DELETE') {
        queue = queue.filter(item => item.url !== url && item.key !== `PATCH:${url}` && item.key !== `PUT:${url}`);
        callbacksByKey.delete(`PATCH:${url}`);
        callbacksByKey.delete(`PUT:${url}`);
    }

    const existingIdx = queue.findIndex(item => item.key === opKey);

    if (onSynced || onError) {
        callbacksByKey.set(opKey, { onSynced, onError });
    }

    if (existingIdx >= 0) {
        const existing = queue[existingIdx];
        const hardDeadline = (existing.firstQueuedAt || now) + SYNC_MAX_WAIT_MS;
        queue[existingIdx] = {
            ...existing,
            method: method.toUpperCase(),
            url,
            label,
            payload: (existing.payload && typeof existing.payload === 'object' && !Array.isArray(existing.payload) && payload && typeof payload === 'object' && !Array.isArray(payload))
                ? { ...existing.payload, ...payload }
                : payload,
            updatedAt: now,
            flushAt: Math.min(hardDeadline, now + SYNC_DEBOUNCE_MS)
        };
    } else {
        queue.push({
            key: opKey,
            method: method.toUpperCase(),
            url,
            label,
            payload,
            firstQueuedAt: now,
            updatedAt: now,
            flushAt: now + SYNC_DEBOUNCE_MS
        });
    }

    persistQueue();
    scheduleFlush();
    return getSyncSnapshot();
}

export async function flushPendingWrites({ keepalive = false, silent = false } = {}) {
    if (flushing || queue.length === 0) return { flushed: 0, errors: 0 };

    if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
    }

    const batch = [...queue];
    queue = [];
    persistQueue();
    flushing = true;
    notify();

    let flushed = 0;
    let errors = 0;
    const baseUrl = (import.meta?.env?.VITE_API_URL || '/api/v1').replace(/\/+$/, '');
    const token = hasDom() ? (localStorage.getItem('vww_token') || localStorage.getItem('dakshayani_token')) : null;

    for (const item of batch) {
        try {
            if (keepalive && typeof fetch === 'function') {
                const fullUrl = `${baseUrl}${item.url.startsWith('/') ? item.url : `/${item.url}`}`;
                await fetch(fullUrl, {
                    method: item.method || 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    credentials: 'include',
                    body: JSON.stringify(item.payload),
                    keepalive: true
                });
                flushed++;
            } else {
                const res = await api.request({
                    method: item.method || 'PATCH',
                    url: item.url,
                    data: item.payload
                });
                flushed++;
                const cb = callbacksByKey.get(item.key);
                if (cb) {
                    try {
                        if (typeof cb === 'function') cb(res.data);
                        else cb.onSynced?.(res.data);
                    } catch {
                        // ignore callback errors
                    }
                    callbacksByKey.delete(item.key);
                }
            }
        } catch (err) {
            errors++;
            const status = err?.response?.status;
            // Push non-4xx transient failures (or network errors) to dead-letter queue so changes are never silently dropped
            if (!status || status >= 500 || status === 429) {
                deadLetters = [
                    ...deadLetters.filter(d => d.key !== item.key),
                    { ...item, failedAt: Date.now(), lastError: err.message || 'Server error', attempts: (item.attempts || 0) + 1 }
                ].slice(-25);
                persistDeadLetters();
            }
            const cb = callbacksByKey.get(item.key);
            if (cb && typeof cb === 'object' && cb.onError) {
                try {
                    cb.onError(err);
                } catch {
                    // ignore rollback errors
                }
            }
            callbacksByKey.delete(item.key);
            if (!silent && !keepalive) {
                toast.error(`Sync failed (${item.label}): ${err.message || 'Server error'}`);
            }
        }
    }

    if (flushed > 0) {
        clearFetchCache();
        if (!silent && !keepalive) {
            toast.success(
                flushed === 1
                    ? 'Buffered changes synced to server!'
                    : `${flushed} batched changes synced to server!`
            );
        }
    }

    flushing = false;
    scheduleFlush();
    return { flushed, errors };
}

export async function retryDeadLetters() {
    if (deadLetters.length === 0) return { flushed: 0, errors: 0 };
    const toRetry = [...deadLetters];
    deadLetters = [];
    persistDeadLetters();
    for (const item of toRetry) {
        queue.push({ ...item, flushAt: Date.now() });
    }
    persistQueue();
    notify();
    return flushPendingWrites();
}

export function dismissDeadLetters() {
    deadLetters = [];
    persistDeadLetters();
    notify();
}

export function clearSyncQueueForTests() {
    if (flushTimer) clearTimeout(flushTimer);
    if (countdownTimer) clearInterval(countdownTimer);
    flushTimer = null;
    countdownTimer = null;
    queue = [];
    deadLetters = [];
    flushing = false;
    callbacksByKey.clear();
    persistQueue();
    persistDeadLetters();
    notify();
}

export function useSyncQueue() {
    const [snap, setSnap] = useState(getSyncSnapshot);
    useEffect(() => {
        listeners.add(setSnap);
        setSnap(getSyncSnapshot());
        return () => listeners.delete(setSnap);
    }, []);
    return snap;
}

if (hasDom()) {
    queue = loadQueue();
    deadLetters = loadJsonArray(SYNC_DLQ_STORAGE_KEY);
    if (queue.length > 0) {
        // Flush any leftover pending client edits recovered from localStorage after a brief delay
        setTimeout(() => {
            flushPendingWrites({ silent: true }).catch(() => {});
        }, 1200);
    }

    window.addEventListener('pagehide', () => {
        if (queue.length > 0) {
            flushPendingWrites({ keepalive: true, silent: true }).catch(() => {});
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && queue.length > 0) {
            flushPendingWrites({ keepalive: true, silent: true }).catch(() => {});
        }
    });
}
