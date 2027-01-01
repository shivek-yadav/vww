
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';

import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customer.js';
import adminRoutes from './routes/admin/index.js';

import {
  notFound,
  errorHandler,
} from './middlewares/error.middleware.js';

import { trustedOrigin } from './middlewares/origin.middleware.js';
import { sanitizeInputs } from './middlewares/sanitize.middleware.js';
import { executeWarmup } from './controllers/warmup.controller.js';
import { get_sitemap_xml } from './controllers/public.controller.js';
import { getDbStatus } from './config/database.js';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const isProd = process.env.NODE_ENV === 'production';

// Dynamically combine configured CLIENT_URL with known origins
const clientUrls = (process.env.CLIENT_URL || '')
  .split(',')
  .map(u => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const origins = [
  'https://www.vijaywoollenwork.in',
  'https://vijaywoollenwork.in',
  'https://www.vijaywoollenwork.com',
  'https://vijaywoollenwork.com',
  'https://vww-wine.vercel.app',
  'http://localhost:5173',
  ...clientUrls
];

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (origins.includes(origin)) return true;
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
  if (/^https:\/\/vww(-[a-z0-9-]+)?\.vercel\.app$/i.test(origin)) return true;
  return false;
};

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    const err = new Error('Not allowed by CORS');
    err.status = 403;
    return callback(err);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Force HTTPS in production behind proxy (excluding health checks & localhost)
app.use((req, res, next) => {
  if (
    isProd &&
    req.headers['x-forwarded-proto'] === 'http' &&
    !String(req.hostname || '').startsWith('localhost') &&
    !String(req.hostname || '').startsWith('127.0.0.1') &&
    req.path !== '/api/v1/health'
  ) {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  return next();
});

// Robust security headers via Helmet (including strict Content Security Policy)
app.use(
  helmet({
    crossOriginResourcePolicy: false,
    xContentTypeOptions: true,
    xFrameOptions: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://va.vercel-scripts.com', 'https://www.googletagmanager.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://ik.imagekit.io', 'https://www.google-analytics.com', 'https://www.googletagmanager.com', 'https:'],
        frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.youtube-nocookie.com', 'https://www.google.com', 'https://maps.google.com'],
        connectSrc: [
          "'self'",
          'https://www.vijaywoollenwork.in',
          'https://vijaywoollenwork.in',
          'https://www.vijaywoollenwork.com',
          'https://vijaywoollenwork.com',
          'https://vww-1.onrender.com',
          'https://vitals.vercel-insights.com',
          'https://ik.imagekit.io',
          'https://www.googletagmanager.com',
          'https://*.google-analytics.com',
          'https://*.analytics.google.com',
        ],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        ...(isProd ? { upgradeInsecureRequests: [] } : {}),
      },
    },
  })
);

// Body parsing with strict size limit & socket backpressure timeout
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setTimeout(30000);
  next();
});

// Anti-NoSQL-injection sanitizer (strips malicious operators from body, query & params)
app.use(sanitizeInputs);

// Validate origins for protected cross-origin mutations
app.use('/api', trustedOrigin(origins));

// Health check and Universal Keep-Alive / Cron Warmup endpoints (keeps all APIs and database active 24/7)
app.get('/api/v1/health', (req, res) => {
  const db = getDbStatus();
  res.json({
    status: 'ok',
    database: db.connected ? 'connected' : 'disconnected',
    mode: db.mode,
    uptimeSeconds: Math.round(process.uptime()),
    memoryMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    timestamp: new Date().toISOString(),
    ...(db.lastError ? { dbNotice: db.lastError } : {}),
  });
});

app.get('/api/v1/cron/warmup', executeWarmup);
app.get('/api/v1/keepalive', executeWarmup);
app.get('/api/v1/ping', executeWarmup);
app.get('/api/v1/warmup', executeWarmup);
app.get('/sitemap.xml', get_sitemap_xml);

// Global API rate limiter (protects against scraping and volumetric DDoS, skips cron & health pings)
const globalApiLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 300 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => {
    const cleanPath = (req.originalUrl || req.path || '').split('?')[0];
    return ['/api/v1/health', '/api/v1/keepalive', '/api/v1/ping', '/api/v1/warmup', '/api/v1/cron/warmup', '/api/v1/analytics/track'].includes(cleanPath);
  },
  message: {
    message: 'Too many requests from this IP. Please slow down and try again later.',
  },
});
app.use('/api', globalApiLimit);

// Customer auth rate limiter
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 30 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many login or registration attempts. Please try again after 15 minutes.',
  },
});

const analyticsLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 180 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many analytics events from this IP.'
  }
});

// Strict Admin login rate limiter (prevents credential stuffing & brute force in production)
const adminAuthLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 15 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many admin authentication attempts. For security, please wait 15 minutes before trying again.',
  },
});

// Contact & wholesale quotation inquiry form rate limiter
const formLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many messages sent. Please try again later or contact our factory directly.',
  },
});

// Orders & sample requests rate limiter (prevents order flooding)
const orderLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many order submissions. Please wait a moment before trying again.',
  },
});

// Strict OTP & Password Reset brute-force limiter
const otpLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 10 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many verification or password reset attempts. Please wait 15 minutes before trying again.',
  },
});

// API routes with attached rate limiters
app.use('/api/v1/analytics/track', analyticsLimit);
app.use('/api/v1/inquiries', formLimit);
app.use('/api/v1/wholesale-orders', orderLimit);
app.use('/api/v1/order-request', orderLimit);
app.use('/api/v1/orders', orderLimit);
app.use('/api/v1/sample-requests', orderLimit);
app.use('/api/v1/bookings', orderLimit);
app.use('/api/v1/auth/verify-email-otp', otpLimit);
app.use('/api/v1/auth/resend-verification-otp', otpLimit);
app.use('/api/v1/auth/forgot-password', otpLimit);
app.use('/api/v1/auth/verify-reset-otp', otpLimit);
app.use('/api/v1/auth/reset-password', otpLimit);
app.use('/api/v1/auth', authLimit, authRoutes);
app.use('/api/v1/admin/auth/login', adminAuthLimit);

app.use('/api/v1', publicRoutes);
app.use('/api/v1', customerRoutes);
app.use('/api/v1/admin', adminRoutes);

// Serve built React frontend when deployed as a unified full-stack Node app (e.g. Hostinger)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const candidateDistDirs = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
  path.resolve(process.cwd(), '../client/dist')
];
const clientDistDir = candidateDistDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html')));

if (clientDistDir) {
  const clientIndexFile = path.join(clientDistDir, 'index.html');
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[Frontend] Serving built React app from ${clientDistDir}`);
  }
  app.use(express.static(clientDistDir, {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
  }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(clientIndexFile);
  });
} else if (process.env.NODE_ENV !== 'test') {
  console.warn('[Frontend] Warning: client/dist/index.html not found. Run "npm run build" before starting server.');
}

// 404 and error handlers
app.use(notFound);
app.use(errorHandler);

export { app };
