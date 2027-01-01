import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnv } from '../config/env.js';
import { computeStockStatus } from '../utils/stock.js';
import { sanitizeInputs, parseCookies, verifyCsrfProtection } from '../middleware/securityMiddleware.js';
import { verifyUploadedSignatures } from '../middleware/uploadMiddleware.js';
import { errorHandler } from '../middleware/errorMiddleware.js';
import { createApp } from '../app.js';
import connectDB, { getSupabase } from '../config/db.js';
import { DEMO_PRODUCTS } from '../../client/src/data/demoProducts.js';
import { SITE_CONTENT } from '../../client/src/data/siteContent.js';
import { safeHref, resolveAssetUrl } from '../../client/src/utils/formatters.js';
import { API_BASE_URL, API_ORIGIN, normalizeApiBaseUrl } from '../../client/src/services/api.js';

test('validateEnv rejects missing or weak production secrets and missing Supabase config', () => {
  const snapshot = { ...process.env };
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_URL;
    process.env.JWT_SECRET = 'short';
    process.env.CLIENT_URL = 'https://chembrospharma.com';
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
    assert.throws(() => validateEnv({ forceReload: true }), /at least 32 characters/);

    process.env.JWT_SECRET = 'a'.repeat(32);
    assert.throws(() => validateEnv({ forceReload: true }), /ADMIN_URL/);
    process.env.ADMIN_URL = 'https://admin.chembrospharma.com';
    process.env.PUBLIC_SITE_URL = process.env.CLIENT_URL;
    process.env.ADMIN_EMAIL = 'admin@example.test';
    process.env.RESEND_API_KEY = 'local-only';
    process.env.EMAIL_FROM = 'sender@example.test';
    const cfg = validateEnv({ forceReload: true });
    assert.equal(cfg.lowStockThreshold, 5);
    assert.deepEqual(cfg.adminOrigins, ['https://admin.chembrospharma.com']);
    assert.equal(cfg.supabaseUrl, 'https://example.supabase.co');
    assert.equal(cfg.supabaseSecretKey, 'sb_secret_test_key');

    process.env.ADMIN_URL = 'https://admin.chembrospharma.com/';
    process.env.COOKIE_DOMAIN = '.chembrospharma.com';
    const multiCfg = validateEnv({ forceReload: true });
    assert.deepEqual(multiCfg.allowedOrigins, [
      'https://chembrospharma.com',
      'https://admin.chembrospharma.com'
    ]);
    assert.equal(multiCfg.adminUrl, 'https://admin.chembrospharma.com');
    assert.equal(multiCfg.cookieDomain, '.chembrospharma.com');
    delete process.env.COOKIE_DOMAIN;

    delete process.env.SUPABASE_URL;
    assert.throws(() => validateEnv({ forceReload: true }), /SUPABASE_URL is required/);
  } finally {
    process.env = snapshot;
    if (process.env.JWT_SECRET && process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      validateEnv({ forceReload: true });
    }
  }
});

test('computeStockStatus accurately classifies in_stock, low_stock, and out_of_stock with configurable threshold', () => {
  const prevThreshold = process.env.LOW_STOCK_THRESHOLD;
  try {
    process.env.LOW_STOCK_THRESHOLD = '5';
    assert.equal(computeStockStatus(0, 5), 'out_of_stock');
    assert.equal(computeStockStatus(-2, 5), 'out_of_stock');
    assert.equal(computeStockStatus(1, 5), 'low_stock');
    assert.equal(computeStockStatus(5, 5), 'low_stock');
    assert.equal(computeStockStatus(6, 5), 'in_stock');
    assert.equal(computeStockStatus(4, undefined), 'low_stock');

    process.env.LOW_STOCK_THRESHOLD = '10';
    assert.equal(computeStockStatus(10, undefined), 'low_stock');
    assert.equal(computeStockStatus(11, undefined), 'in_stock');
  } finally {
    process.env.LOW_STOCK_THRESHOLD = prevThreshold;
  }
});

test('sanitizeInputs strips MongoDB $ operators, dotted keys, prototype keys, and query arrays', () => {
  const req = {
    body: {
      email: 'admin@example.com',
      $where: 'malicious',
      nested: { $ne: '', ok: 'yes', 'a.b': 'dot' }
    },
    query: {
      search: ['first', 'second'],
      $gt: '100'
    },
    params: {}
  };
  sanitizeInputs(req, {}, () => {});
  assert.equal(req.body.$where, undefined);
  assert.equal(req.body.nested.$ne, undefined);
  assert.equal(req.body.nested['a.b'], undefined);
  assert.equal(req.body.nested.ok, 'yes');
  assert.equal(req.query.search, 'first');
  assert.equal(req.query.$gt, undefined);
});

test('verifyUploadedSignatures rejects spoofed magic bytes and SVG payloads', () => {
  let err = null;
  verifyUploadedSignatures(
    {
      file: {
        originalname: 'fake.png',
        mimetype: 'image/png',
        buffer: Buffer.from('<svg><script>alert(1)</script></svg>')
      }
    },
    {},
    (e) => {
      err = e;
    }
  );
  assert.ok(err);
  assert.equal(err.statusCode, 400);

  let validErr = null;
  verifyUploadedSignatures(
    {
      file: {
        originalname: 'real.png',
        mimetype: 'image/png',
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
      }
    },
    {},
    (e) => {
      validErr = e;
    }
  );
  assert.equal(validErr, undefined);
});

test('verifyCsrfProtection rejects mismatched tokens and untrusted origins', () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'b'.repeat(32);
  process.env.CLIENT_URL = 'https://chembrospharma.com';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
  validateEnv({ forceReload: true });

  let csrfErr = null;
  verifyCsrfProtection(
    {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'x-csrf-token': 'abc' },
      cookies: { chembros_csrf_token: 'abc' }
    },
    {},
    (e) => {
      csrfErr = e;
    }
  );
  assert.equal(csrfErr.statusCode, 403);

  let okErr = null;
  verifyCsrfProtection(
    {
      method: 'POST',
      headers: { origin: 'https://chembrospharma.com', 'x-csrf-token': 'abc123' },
      cookies: { chembros_csrf_token: 'abc123' }
    },
    {},
    (e) => {
      okErr = e;
    }
  );
  assert.equal(okErr, undefined);
});

test('errorHandler masks internal 500 error details in production', () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  let statusSeen = 0;
  let bodySeen = null;
  errorHandler(
    new Error('MongoServerError: secret internal connection detail'),
    { originalUrl: '/api/test', method: 'GET' },
    {
      status(code) {
        statusSeen = code;
        return this;
      },
      json(payload) {
        bodySeen = payload;
      }
    },
    () => {}
  );
  process.env.NODE_ENV = prev;
  assert.equal(statusSeen, 500);
  assert.equal(bodySeen.message, 'Internal server error.');
  assert.equal(bodySeen.stack, undefined);
});

test('HTTP smoke checks without DB: /api/health, 401 admin guards, and removed endpoints return 404', async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'c'.repeat(32);
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
  validateEnv({ forceReload: true });

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('x-robots-tag'), 'noindex, nofollow');
    const healthJson = await health.json();
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.service, 'chembros-pharma-api');

    assert.equal((await fetch(`${base}/api/admin/products`, { method: 'POST' })).status, 401);
    assert.equal((await fetch(`${base}/api/admin/inventory/dashboard`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/inquiries`)).status, 401);
    assert.equal((await fetch(`${base}/api/admin/inquiries/507f1f77bcf86cd799439011`, { method: 'DELETE' })).status, 401);

    // Removed unnecessary / duplicate endpoints
    assert.equal((await fetch(`${base}/api/content`)).status, 404);
    assert.equal((await fetch(`${base}/api/inventory/stats`)).status, 404);
    assert.equal((await fetch(`${base}/api/products`, { method: 'POST' })).status, 404);
    assert.equal((await fetch(`${base}/api/inquiries`)).status, 404);
    assert.equal((await fetch(`${base}/api/users`)).status, 404);
    assert.equal((await fetch(`${base}/api/auth/forgot-password`, { method: 'POST' })).status, 400);
    assert.equal((await fetch(`${base}/uploads/inquiries/secret.pdf`)).status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Static client siteContent & DEMO_PRODUCTS are intact and safeHref blocks javascript: URLs', () => {
  assert.equal(DEMO_PRODUCTS.length, 3);
  assert.equal(SITE_CONTENT.companyInfo.name, 'Chembros Pharma');
  assert.ok(Array.isArray(SITE_CONTENT.services) && SITE_CONTENT.services.length > 0);
  for (const item of DEMO_PRODUCTS) {
    assert.equal(item.isDemo, true);
    assert.ok(item.price === null || item.price > 0);
    assert.ok(item.images?.[0]?.url.startsWith('/images/'));
  }
  assert.equal(safeHref('javascript:alert(1)'), '#');
  assert.equal(safeHref('https://www.linkedin.com', { allowRelative: false }), 'https://www.linkedin.com');
  assert.equal(safeHref('/products'), '/products');
  assert.equal(parseCookies('a=1; __proto__=bad; chembros_csrf_token=tok').chembros_csrf_token, 'tok');
  assert.equal(API_BASE_URL, '/api');
  assert.equal(API_ORIGIN, '');
  assert.equal(normalizeApiBaseUrl(''), '/api');
  assert.equal(normalizeApiBaseUrl('https://backend.example.com'), 'https://backend.example.com/api');
  assert.equal(normalizeApiBaseUrl('https://backend.example.com/'), 'https://backend.example.com/api');
  assert.equal(normalizeApiBaseUrl('https://backend.example.com/api'), 'https://backend.example.com/api');
  assert.equal(normalizeApiBaseUrl('https://backend.example.com/api/'), 'https://backend.example.com/api');
  assert.equal(normalizeApiBaseUrl('https://backend.example.com/api/api'), 'https://backend.example.com/api');
  assert.equal(resolveAssetUrl('/uploads/products/images/a.jpg'), '/uploads/products/images/a.jpg');
  assert.equal(resolveAssetUrl('/images/demo 1.webp'), '/images/demo 1.webp');
  assert.equal(resolveAssetUrl('/images/demo 1.jpg'), '/images/demo 1.webp');
  assert.equal(resolveAssetUrl('/api/products/slug/x/pdf'), '/api/products/slug/x/pdf');
  assert.equal(resolveAssetUrl('https://cdn.example.com/img.jpg'), 'https://cdn.example.com/img.jpg');
});

test('getEnvConfig returns Supabase config and validates SUPABASE_URL; getSupabase requires initialization', async () => {
  const snapshot = { ...process.env };
  try {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'e'.repeat(32);
    process.env.SUPABASE_URL = 'not-a-valid-url';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
    assert.throws(() => validateEnv({ forceReload: true }), /SUPABASE_URL must be a valid URL/);

    process.env.SUPABASE_URL = 'https://example.supabase.co';
    const cfg = validateEnv({ forceReload: true });
    assert.equal(cfg.supabaseUrl, 'https://example.supabase.co');
    assert.equal(cfg.supabaseSecretKey, 'sb_secret_test_key');

    assert.throws(() => getSupabase(), /Supabase has not been initialized/);

    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    await assert.rejects(async () => {
      validateEnv({ forceReload: true });
      return connectDB();
    }, /SUPABASE_URL is required/);
  } finally {
    process.env = snapshot;
    if (process.env.JWT_SECRET && process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      validateEnv({ forceReload: true });
    }
  }
});
