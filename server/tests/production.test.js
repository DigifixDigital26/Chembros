import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { validateEnv } from '../config/env.js';
import { createApp } from '../app.js';
import { listen } from './publicationFixture.js';
import { publicPaths } from '../services/sitemapService.js';
import express from 'express';
import connectDB from '../config/db.js';
import bcrypt from 'bcrypt';
import admins from '../repositories/adminRepository.js';
import security from '../repositories/authSecurityRepository.js';
import email from '../services/emailService.js';
import products from '../repositories/productRepository.js';

test('bootstrap and migrations match the repository and deny browser database access', async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
    const root = new URL('../supabase/', import.meta.url);
    const scripts = ['schema.sql', ...readdirSync(new URL('migrations/', root)).sort().map(name => 'migrations/' + name)];
    for (const script of scripts) await db.exec(readFileSync(new URL(script, root), 'utf8'));
    await db.exec(`SET ROLE service_role;
      INSERT INTO "Category"(slug, is_active, display_order) VALUES ('test', true, 1);
      INSERT INTO "Product"(sku, slug, category_id) SELECT 'sample', 'sample', id FROM "Category";
      UPDATE "Product" SET show_price = false, availability_status = 'made_to_order';
      INSERT INTO enquiries(inquiry_number, type, full_name, email, product_id)
        SELECT 'e1', 'quote', 'Example', 'test@example.test', id FROM "Product";
      UPDATE enquiries SET status = 'in_progress', internal_notes = '[]';
      RESET ROLE;`);
    for (const role of ['anon', 'authenticated']) {
      await db.exec('SET ROLE ' + role);
      for (const table of ['profiles', 'enquiries', '"Category"', '"Product"', '"Publication"', 'admin_otps', 'admin_password_resets']) {
        await assert.rejects(db.query('SELECT * FROM ' + table), /permission denied/);
      }
      await db.exec('RESET ROLE');
    }
  } finally { await db.close(); }
});

test('production origin separation, request limits and public product redaction', async (t) => {
  Object.assign(process.env, {
    NODE_ENV: 'production', CLIENT_URL: 'https://www.chembrospharma.com', PUBLIC_SITE_URL: 'https://www.chembrospharma.com',
    ADMIN_URL: 'https://admin.example.test', JWT_SECRET: 'r'.repeat(64), ADMIN_EMAIL: 'user@example.test',
    EMAIL_FROM: 'user@example.test', RESEND_API_KEY: 'local-only',
    SUPABASE_URL: 'https://example.test', SUPABASE_SECRET_KEY: 'local-only'
  });
  const env = validateEnv({ forceReload: true });
  const { url, close } = await listen(createApp());
  t.after(close);
  for (const origin of [env.clientUrl, 'https://other.example.test']) {
    assert.equal((await fetch(url + '/api/auth/me', { headers: { origin } })).status, 403);
  }
  const headers = { origin: env.adminUrl, 'content-type': 'application/json' };
  const me = await fetch(url + '/api/auth/me', { headers });
  assert.equal(me.status, 401);
  assert.equal(me.headers.get('access-control-allow-origin'), env.adminUrl);
  assert.equal(me.headers.get('access-control-allow-credentials'), 'true');
  assert.equal(me.headers.get('cache-control'), 'no-store');
  assert.equal((await fetch(url + '/api/auth/login', { method: 'POST' })).status, 403);
  assert.equal((await fetch(url + '/api/auth/login', { method: 'POST', headers, body: 'x'.repeat(1050000) })).status, 413);
  t.mock.method(products, 'findById', async () => ({
    price: 42, showPrice: false, quantity: 200, createdBy: 1, updatedBy: 2, coaDocument: { approved: false, url: '/private' }
  }));
  const { product } = await (await fetch(url + '/api/products/1')).json();
  assert.equal(product.price, null);
  assert.equal(product.quantity, undefined);
  assert.equal(product.createdBy, undefined);
  assert.deepEqual(product.coaDocument, {});
  const submission = await fetch(url + '/api/inquiries', {
    method: 'POST', headers: { ...headers, origin: env.clientUrl },
    body: JSON.stringify({ fullName: 'Test', email: 'test@example.test' })
  });
  assert.equal(submission.status, 400);
  assert.match((await submission.json()).message, /privacy policy/);
  assert.equal(submission.headers.get('access-control-allow-origin'), env.clientUrl);

  const password = 'Test-only-Password7';
  const admin = { id: 1, role: 'admin', isActive: true, tokenVersion: 1, password: await bcrypt.hash(password, 4) };
  let otp, record;
  t.mock.method(admins, 'findByEmail', async () => admin);
  t.mock.method(admins, 'findById', async () => admin);
  t.mock.method(admins, 'updateById', async () => admin);
  t.mock.method(security, 'createOtp', async ({ otpHash }) => { record = { id: 1, otp_hash: otpHash, attempts: 0 }; });
  t.mock.method(security, 'findLatestActiveOtp', async () => record);
  for (const name of ['markOtpUsed', 'invalidateActiveOtpsForAdmin', 'cleanupExpiredOtps']) {
    t.mock.method(security, name, async () => {});
  }
  t.mock.method(email, 'sendAdminOtpEmail', async (data) => { otp = data.otp; return { success: true }; });
  t.mock.method(email, 'sendLoginAlertEmail', async () => {});
  const login = await fetch(url + '/api/auth/login', {
    method: 'POST', headers, body: JSON.stringify({ email: env.adminEmail, password })
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.getSetCookie().map((s) => s.split(';')[0]).join('; ');
  const challenge = { method: 'POST', headers: { ...headers, cookie }, body: JSON.stringify({ otp }) };
  const endpoint = url + '/api/auth/verify-otp';
  assert.equal((await fetch(endpoint, challenge)).status, 403);
  challenge.headers['x-csrf-token'] = (await login.json()).csrfToken;
  const verified = await fetch(endpoint, challenge);
  assert.equal(verified.status, 200);
  const jwtCookie = verified.headers.getSetCookie().find((s) => s.startsWith('chembros_admin_jwt='));
  for (const flag of ['Secure', 'HttpOnly', 'SameSite=None']) assert.ok(jwtCookie.includes(flag));
  assert.doesNotMatch(jwtCookie, /Domain=/i);
  assert.equal((await verified.json()).token, undefined);
  t.mock.method(products, 'isPublicDocument', async () => false);
  const privatePdf = await fetch(url + '/uploads/products/documents/unapproved.pdf');
  assert.equal(privatePdf.status, 404);
  assert.match(privatePdf.headers.get('cache-control'), /no-store/);
  assert.equal((await fetch(url + '/uploads/%69nquiries/private.pdf')).status, 403);
  for (let i = 0; i < 10; i++) {
    const attempt = await fetch(url + '/api/auth/login', { headers, method: 'POST', body: '{}' });
    assert.equal(attempt.status, i === 9 ? 429 : 400);
  }
});

test('sitemap static routes exist in the public router', () => {
  const routes = readFileSync(new URL('../../client/src/App.jsx', import.meta.url), 'utf8');
  for (const path of publicPaths.slice(1)) assert.ok(routes.includes('path="' + path.slice(1)), path);
});

test('Supabase SDK paginates active slugs and filters local document approvals', async (t) => {
  const rest = express();
  const url = '/uploads/products/documents/reference.pdf';
  const requests = [];
  let approved = false;
  rest.get('/rest/v1/Category', (_req, res) => res.json([]));
  rest.get('/rest/v1/Product', (req, res) => {
    requests.push(req.query);
    if (req.query.or) return res.json([{ technical_data_sheet: { url, approved } }]);
    const offset = Number(req.query.offset || 0);
    res.set('Content-Range', offset + '-' + offset + '/2').json([{ slug: 'product-' + offset }]);
  });
  const transport = await listen(rest);
  t.after(transport.close);
  Object.assign(process.env, {
    NODE_ENV: 'test', SUPABASE_URL: transport.url, SUPABASE_SECRET_KEY: 'local-only',
    JWT_SECRET: 'z'.repeat(48)
  });
  validateEnv({ forceReload: true });
  await connectDB();
  assert.deepEqual((await products.findPublishedForSitemap()).map((p) => p.slug), ['product-0', 'product-1']);
  assert.equal(await products.isPublicDocument(url), false);
  approved = true;
  assert.equal(await products.isPublicDocument(url), true);
  assert.equal(requests.length, 4);
  assert.ok(requests.every((q) => q.status === 'eq.active'));
  assert.ok(requests[2].or.includes('technical_data_sheet->>url.eq.' + url));
});
