import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnv } from '../config/env.js';
import connectDB, { getSupabase } from '../config/db.js';
import { createApp } from '../app.js';
import adminRepository from '../repositories/adminRepository.js';

import emailService from '../services/emailService.js';

// This suite writes fixture accounts and deletes records. Never load the app's .env here.
if (!process.env.TEST_SUPABASE_URL || !process.env.TEST_SUPABASE_SECRET_KEY) {
  throw new Error('Use a disposable TEST_SUPABASE_URL and TEST_SUPABASE_SECRET_KEY for the integration suite.');
}
process.env.SUPABASE_URL = process.env.TEST_SUPABASE_URL;
process.env.SUPABASE_SECRET_KEY = process.env.TEST_SUPABASE_SECRET_KEY;

let code;
emailService.sendAdminOtpEmail = async ({ otp }) => { code = otp; return { success: true }; };
emailService.sendLoginAlertEmail = async () => ({ success: true });

let server;
let baseUrl;
let adminCookie = '';
let csrfToken = '';
let createdAdminId;
let createdCategoryId;
let createdProductId;
let createdInquiryId;

const extractCookies = (res) => {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return raw.map((c) => c.split(';')[0]).join('; ');
};

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET?.length >= 32
    ? process.env.JWT_SECRET
    : 'test-suite-random-jwt-secret-key-min-32-chars!';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.LOW_STOCK_THRESHOLD = '5';
  validateEnv({ forceReload: true });

  await connectDB();

  const existingAdmin = await adminRepository.findByEmail('testadmin@chembrospharma.example');
  if (existingAdmin) throw new Error('Test admin already exists. Use a clean disposable project.');
  const admin = await adminRepository.create({
    name: 'Test Admin',
    email: 'testadmin@chembrospharma.example',
    password: 'StrongPassword123!',
    role: 'super_admin'
  });
  createdAdminId = admin.id;

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  try {
    const supabase = getSupabase();
    if (createdInquiryId) await supabase.from('enquiries').delete().eq('id', createdInquiryId);
    if (createdProductId) await supabase.from('Product').delete().eq('id', createdProductId);
    if (createdCategoryId) await supabase.from('Category').delete().eq('id', createdCategoryId);
    if (createdAdminId) await supabase.from('profiles').delete().eq('id', createdAdminId);
  } catch {
    // Ignore cleanup errors if DB was not initialized
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns service status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.success, true);
  assert.equal(data.status, 'ok');
});

test('Admin authentication uses HttpOnly cookie + CSRF protection and guards protected endpoints', async () => {
  assert.equal((await fetch(`${baseUrl}/api/admin/products`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/admin/inventory/dashboard`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/admin/inquiries`)).status, 401);

  const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'testadmin@chembrospharma.example', password: 'WrongPassword1!' })
  });
  assert.equal(badLoginRes.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'testadmin@chembrospharma.example', password: 'StrongPassword123!' })
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.ok(loginData.csrfToken);
  const verified = await fetch(baseUrl + '/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: extractCookies(loginRes), 'X-CSRF-Token': loginData.csrfToken },
    body: JSON.stringify({ otp: code })
  });
  assert.equal(verified.status, 200);
  csrfToken = (await verified.json()).csrfToken;
  adminCookie = extractCookies(verified);
  assert.match(adminCookie, /chembros_admin_jwt=/);

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(meRes.status, 200);
  assert.equal((await meRes.json()).admin.email, 'testadmin@chembrospharma.example');
});

test('CSRF protection rejects state-changing admin requests without X-CSRF-Token', async () => {
  const res = await fetch(`${baseUrl}/api/admin/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie
    },
    body: JSON.stringify({ sku: 'NO-CSRF' })
  });
  assert.equal(res.status, 403);
});

test('Product CRUD, stock calculations, and dashboard statistics work end-to-end', async () => {
  const catRes = await fetch(`${baseUrl}/api/admin/categories`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({
      slug: 'impurity-standards',
      translations: {
        en: { name: 'Impurity Standards', description: 'API reference standards' },
        fr: { name: "Étalons d'Impuretés", description: 'Étalons de référence' },
        zh: { name: '杂质对照品', description: '高纯度药物杂质对照品' }
      }
    })
  });
  assert.equal(catRes.status, 201);
  createdCategoryId = (await catRes.json()).category._id;

  // Reject SVG upload
  const svgForm = new FormData();
  svgForm.append('sku', 'CB-SVG-BLOCK');
  svgForm.append('category', createdCategoryId);
  svgForm.append('translations', JSON.stringify({ en: { name: 'SVG Block Test' } }));
  svgForm.append('images', new File(['<svg><script>alert(1)</script></svg>'], 'xss.svg', { type: 'image/svg+xml' }));

  const svgRes = await fetch(`${baseUrl}/api/admin/products`, {
    method: 'POST',
    headers: { Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
    body: svgForm
  });
  assert.equal(svgRes.status, 400);

  // Create real product
  const form = new FormData();
  form.append('sku', 'CB-TEST-001');
  form.append('category', createdCategoryId);
  form.append('casNumber', '50-78-2');
  form.append('molecularFormula', 'C33H33FN2O4');
  form.append('molecularWeight', '540.63 g/mol');
  form.append('purity', '>= 98.5%');
  form.append('quantity', '12');
  form.append('minStockLevel', '5');
  form.append('price', '350');
  form.append('showPrice', 'true');
  form.append('status', 'active');
  form.append(
    'translations',
    JSON.stringify({
      en: { name: 'Atorvastatin Lactone Standard', shortDescription: 'EN summary', description: 'EN full desc' },
      fr: { name: 'Lactone Atorvastatine', shortDescription: 'FR résumé', description: 'FR description' },
      zh: { name: '阿托伐他汀内酯标准品', shortDescription: '中文简介', description: '中文详细说明' }
    })
  );

  const prodRes = await fetch(`${baseUrl}/api/admin/products`, {
    method: 'POST',
    headers: { Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
    body: form
  });
  assert.equal(prodRes.status, 201);
  const prodData = await prodRes.json();
  createdProductId = prodData.product._id;
  assert.equal(prodData.product.stockStatus, 'in_stock');

  // Update quantity via PUT /api/admin/products/:id to low_stock (<= 5)
  const lowUpdate = await fetch(`${baseUrl}/api/admin/products/${createdProductId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify({ quantity: 4 })
  });
  assert.equal(lowUpdate.status, 200);
  assert.equal((await lowUpdate.json()).product.stockStatus, 'low_stock');

  // Check dashboard overview stats
  const dashRes = await fetch(`${baseUrl}/api/admin/inventory/dashboard`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(dashRes.status, 200);
  const dashData = await dashRes.json();
  assert.equal(dashData.stats.totalProducts, 1);
  assert.equal(dashData.stats.lowStockProducts, 1);
  assert.equal(dashData.stats.availableStockQuantity, 4);
});

test('Enquiries store privately, require auth for view/attachment/delete, and disallow editing', async () => {
  const pdfHeader = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  const form = new FormData();
  form.append('type', 'quote');
  form.append('privacyConsent', 'true');
  form.append('fullName', 'Dr. Elena Vance');
  form.append('companyName', 'Nordic Pharma R&D');
  form.append('email', 'elena@nordicpharma.example');
  form.append('product', createdProductId);
  form.append('requiredQuantity', '50 mg');
  form.append('projectRequirements', 'Need CoA package');
  form.append('attachment', new File([pdfHeader], 'spec.pdf', { type: 'application/pdf' }));

  const submitRes = await fetch(`${baseUrl}/api/inquiries`, {
    method: 'POST',
    body: form
  });
  assert.equal(submitRes.status, 201);
  createdInquiryId = (await submitRes.json()).inquiry.id;

  const listRes = await fetch(`${baseUrl}/api/admin/inquiries`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.equal(listData.inquiries.length, 1);

  assert.equal((await fetch(`${baseUrl}/api/admin/inquiries/${createdInquiryId}/attachment`)).status, 401);

  const authAtt = await fetch(`${baseUrl}/api/admin/inquiries/${createdInquiryId}/attachment`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(authAtt.status, 200);

  const patchInq = await fetch(`${baseUrl}/api/admin/inquiries/${createdInquiryId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({ status: 'completed' })
  });
  assert.equal(patchInq.status, 404);

  const delInq = await fetch(`${baseUrl}/api/admin/inquiries/${createdInquiryId}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie, 'X-CSRF-Token': csrfToken }
  });
  assert.equal(delInq.status, 200);

  const delProd = await fetch(`${baseUrl}/api/admin/products/${createdProductId}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie, 'X-CSRF-Token': csrfToken }
  });
  assert.equal(delProd.status, 200);
});

test('Admin logout invalidates active session via tokenVersion and clears cookie', async () => {
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: adminCookie, 'X-CSRF-Token': csrfToken }
  });
  assert.equal(logoutRes.status, 200);

  const staleRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(staleRes.status, 401);
});
