import crypto from 'crypto';
import AppError from '../utils/AppError.js';
import { getEnvConfig } from '../config/env.js';
import { isValidRecordId } from '../utils/validators.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const rawVal = pair.slice(idx + 1).trim();
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
};

export const attachCookies = (req, res, next) => {
  req.cookies = parseCookies(req.headers.cookie);
  return next();
};

const stripUnsafeObject = (value, depth = 0) => {
  if (depth > 10) return undefined;
  if (Array.isArray(value)) {
    return value.map((item) => stripUnsafeObject(item, depth + 1));
  }
  if (value && typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) {
        continue;
      }
      clean[key] = stripUnsafeObject(val, depth + 1);
    }
    return clean;
  }
  return value;
};

export const sanitizeInputs = (req, res, next) => {
  try {
    if (req.body && typeof req.body === 'object') {
      req.body = stripUnsafeObject(req.body);
    }

    if (req.query && typeof req.query === 'object') {
      const cleanedQuery = stripUnsafeObject(req.query);

      for (const [key, value] of Object.entries(cleanedQuery)) {
        if (Array.isArray(value)) {
          cleanedQuery[key] =
            typeof value[0] === 'string' ? value[0] : '';
        }
      }

      // Express 4 and Express 5 compatible approach
      req.sanitizedQuery = cleanedQuery;
      const descriptor = Object.getOwnPropertyDescriptor(req, 'query');
      if (!descriptor || descriptor.writable) {
        req.query = cleanedQuery;
      } else if (req.query && typeof req.query === 'object') {
        for (const key of Object.keys(req.query)) {
          if (!(key in cleanedQuery)) {
            delete req.query[key];
          }
        }
        Object.assign(req.query, cleanedQuery);
      }
    }

    if (req.params && typeof req.params === 'object') {
      req.params = stripUnsafeObject(req.params);
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const validateUuid = (paramName = 'id') => (req, res, next) => {
  const val = req.params?.[paramName];
  if (!isValidRecordId(String(val || ''))) {
    return next(new AppError('Invalid identifier.', 400));
  }
  return next();
};

export const verifyCsrfProtection = (req, res, next) => {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  const { allowedOrigins } = getEnvConfig();
  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;

  if (originHeader) {
    if (!allowedOrigins.includes(originHeader)) {
      return next(new AppError('Forbidden origin.', 403));
    }
  } else if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (!allowedOrigins.includes(refOrigin)) {
        return next(new AppError('Forbidden referer.', 403));
      }
    } catch {
      return next(new AppError('Invalid referer header.', 403));
    }
  }

  const cookieToken = String(req.cookies?.chembros_csrf_token || '');
  const headerToken = String(req.headers['x-csrf-token'] || '');

  if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length) {
    return next(new AppError('Invalid or missing CSRF token.', 403));
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new AppError('Invalid or missing CSRF token.', 403));
  }

  return next();
};
