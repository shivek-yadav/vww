import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { httpError } from '../lib/utils.js';

const cookieName = 'vww_session';
const legacyCookieName = 'dakshayani_session';

const secret = () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return 'dfhjsbnjvfghgjnbjgnjrgtkjhtjthjkgfjhgjkhtjkj';
  }
  return process.env.JWT_SECRET;
};

const isProd = process.env.NODE_ENV === 'production';

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

export function issueCookie(res, user) {
  const token = jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      ver: user.sessionVersion || 0,
    },
    secret(),
    {
      expiresIn: '7d',
    }
  );

  res.cookie(cookieName, token, cookieOptions);
  return token;
}

export function clearCookie(res) {
  const opts = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(cookieName, opts);
  res.clearCookie(legacyCookieName, opts);
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      token = req.cookies?.[cookieName] || req.cookies?.[legacyCookieName];
    }

    if (!token) {
      throw httpError(401, 'Please log in to continue');
    }

    const data = jwt.verify(token, secret());
    const user = await User.findById(data.sub);

    if (
      !user ||
      user.status !== 'active' ||
      user.role !== data.role ||
      (user.sessionVersion || 0) !== data.ver
    ) {
      throw httpError(401, 'Session expired. Please log in again');
    }

    req.user = user;
    return next();
  } catch {
    return next(httpError(401, 'Please log in to continue'));
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      token = req.cookies?.[cookieName] || req.cookies?.[legacyCookieName];
    }

    if (!token) {
      return next();
    }

    const data = jwt.verify(token, secret());
    const user = await User.findById(data.sub);

    if (user && user.status === 'active') {
      req.user = user;
    }
    return next();
  } catch {
    return next();
  }
}

export const requireAdmin = (req, res, next) => {
  if (req.user?.role === 'admin') {
    return next();
  }
  return next(httpError(403, 'Admin access required'));
};

export const requireCustomer = (req, res, next) => {
  if (req.user?.role === 'customer' || req.user?.role === 'admin') {
    return next();
  }
  return next(httpError(403, 'Customer or Admin access required'));
};
