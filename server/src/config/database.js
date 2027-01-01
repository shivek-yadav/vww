import dns from 'node:dns';
import mongoose from 'mongoose';
import { initFallbackStore } from './fallbackStore.js';

let fallbackMode = false;
let lastDbError = null;
let reconnectTimer = null;
let connectingPromise = null;
let listenersBound = false;

const CONNECT_OPTIONS = {
    serverSelectionTimeoutMS: 12000,
    connectTimeoutMS: 12000,
    socketTimeoutMS: 45000,
    family: 4
};

export function cleanMongoUri(raw = process.env.MONGO_URI || process.env.MONGODB_URI) {
    return String(raw || '').trim().replace(/^["']|["']$/g, '');
}

function sanitizeDbError(err) {
    const msg = String(err?.message || 'Unknown database connection error');
    // Redact any embedded credentials if present
    return msg.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***:***@');
}

function bindConnectionListeners() {
    if (listenersBound) return;
    listenersBound = true;

    mongoose.connection.on('connected', () => {
        fallbackMode = false;
        lastDbError = null;
        if (reconnectTimer) {
            clearInterval(reconnectTimer);
            reconnectTimer = null;
        }
    });

    mongoose.connection.on('disconnected', () => {
        if (process.env.NODE_ENV !== 'test') {
            scheduleBackgroundReconnect();
        }
    });
}

async function attemptMongooseConnect(uri) {
    try {
        await mongoose.connect(uri, CONNECT_OPTIONS);
        return true;
    } catch (err) {
        const msg = String(err?.message || '');
        const isDnsError = /querySrv|ENOTFOUND|ETIMEOUT|ECONNREFUSED/i.test(msg);
        if (isDnsError) {
            try {
                dns.setServers(['8.8.8.8', '8.8.4.4']);
                await mongoose.connect(uri, CONNECT_OPTIONS);
                return true;
            } catch (retryErr) {
                throw retryErr;
            }
        }
        throw err;
    }
}

export function scheduleBackgroundReconnect() {
    if (reconnectTimer || process.env.NODE_ENV === 'test') return;
    const uri = cleanMongoUri();
    if (!uri) return;

    reconnectTimer = setInterval(async () => {
        if (mongoose.connection.readyState === 1) {
            fallbackMode = false;
            clearInterval(reconnectTimer);
            reconnectTimer = null;
            return;
        }
        await tryReconnectAtlas();
    }, 60000);
    reconnectTimer.unref?.();
}

export async function tryReconnectAtlas() {
    const uri = cleanMongoUri();
    if (!uri || mongoose.connection.readyState === 1) {
        if (mongoose.connection.readyState === 1) fallbackMode = false;
        return mongoose.connection.readyState === 1;
    }
    if (connectingPromise) return connectingPromise;

    connectingPromise = (async () => {
        try {
            await attemptMongooseConnect(uri);
            fallbackMode = false;
            lastDbError = null;
            console.log('MongoDB Atlas reconnected successfully');
            return true;
        } catch (err) {
            lastDbError = sanitizeDbError(err);
            return false;
        } finally {
            connectingPromise = null;
        }
    })();

    return connectingPromise;
}

export function isFallbackActive() {
    return fallbackMode || mongoose.connection.readyState !== 1;
}

export function getDbStatus() {
    const connected = mongoose.connection.readyState === 1 && !fallbackMode;
    return {
        connected,
        mode: connected ? 'atlas' : 'fallback',
        readyState: mongoose.connection.readyState,
        lastError: connected ? null : lastDbError
    };
}

export async function connectDatabase() {
    bindConnectionListeners();
    const uri = cleanMongoUri();
    if (!uri) {
        console.warn('MONGO_URI is missing. Initializing fallback database.');
        fallbackMode = true;
        lastDbError = 'MONGO_URI is not configured';
        await initFallbackStore();
        return mongoose.connection;
    }

    try {
        await attemptMongooseConnect(uri);
        fallbackMode = false;
        lastDbError = null;
        console.log('MongoDB Atlas connected successfully');
        return mongoose.connection;
    } catch (err) {
        lastDbError = sanitizeDbError(err);
        const whitelistHint = /whitelist|not authorized|Could not connect to any servers/i.test(lastDbError)
            ? ' [Tip: Ensure 0.0.0.0/0 is added in MongoDB Atlas -> Network Access -> IP Access List and MONGO_URI has no surrounding quotes]'
            : '';
        console.warn(`[Notice] Cloud MongoDB not reachable (${lastDbError}).${whitelistHint} Using resilient local database.`);
        fallbackMode = true;
        await initFallbackStore();
        scheduleBackgroundReconnect();
        return mongoose.connection;
    }
}
