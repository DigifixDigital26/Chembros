import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import sharp from 'sharp';
import { validateEnv } from '../config/env.js';
import { createApp } from '../app.js';
import adminRepository from '../repositories/adminRepository.js';
import authSecurityRepository from '../repositories/authSecurityRepository.js';
import emailService from '../services/emailService.js';
import categoryRepository from '../repositories/categoryRepository.js';
import productRepository from '../repositories/productRepository.js';
import inquiryRepository from '../repositories/inquiryRepository.js';
import { computeStockStatus } from '../utils/stock.js';

test('End-to-end HTTP controller suite verifies Auth, Product CRUD, Stock Calculations, Dashboard Overview, Enquiries & Security', async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'controller-test-jwt-secret-key-at-least-32-chars!';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.LOW_STOCK_THRESHOLD = '5';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
  validateEnv({ forceReload: true });

  const adminId = '11111111-1111-4111-8111-111111111111';
  const categoryId = '22222222-2222-4222-8222-222222222222';
  const adminPasswordHash = await bcrypt.hash('StrongPassword123!', 10);

  const adminDoc = {
    id: adminId,
    _id: adminId,
    name: 'Test Admin',
    email: 'admin@chembrospharma.com',
    password: adminPasswordHash,
    role: 'super_admin',
    isActive: true,
    tokenVersion: 0,
    lastLoginAt: null
  };

  const categoryDoc = {
    id: categoryId,
    _id: categoryId,
    slug: 'drug-related-research-compounds',
    isActive: true,
    translations: {
      en: { name: 'Drug-related Research Compounds', description: 'Research compounds' },
      fr: { name: 'Composés de Recherche Pharmaceutique', description: 'Research compounds' },
      zh: { name: '药物相关研究化合物', description: 'Research compounds' }
    }
  };

  const productsStore = [];
  const inquiriesStore = [];
  const otpsStore = [];
  let capturedOtp = '';

  const orig = {
    adminFindByEmail: adminRepository.findByEmail,
    adminFindById: adminRepository.findById,
    adminUpdateById: adminRepository.updateById,
    adminIncrementTokenVersion: adminRepository.incrementTokenVersion,
    otpCreate: authSecurityRepository.createOtp,
    otpFindLatest: authSecurityRepository.findLatestActiveOtp,
    otpInvalidate: authSecurityRepository.invalidateActiveOtpsForAdmin,
    otpMarkUsed: authSecurityRepository.markOtpUsed,
    otpCleanup: authSecurityRepository.cleanupExpiredOtps,
    emailSendOtp: emailService.sendAdminOtpEmail,
    emailSendLoginAlert: emailService.sendLoginAlertEmail,
    catFindAll: categoryRepository.findAll,
    catFindById: categoryRepository.findById,
    catFindBySlug: categoryRepository.findBySlug,
    catFindIdsByNameSearch: categoryRepository.findIdsByNameSearch,
    prodCountByCategory: productRepository.countByCategory,
    prodCountForCategory: productRepository.countForCategory,
    prodFindPublic: productRepository.findPublic,
    prodFindAdmin: productRepository.findAdmin,
    prodFindById: productRepository.findById,
    prodFindBySlug: productRepository.findBySlug,
    prodFindRelatedActive: productRepository.findRelatedActive,
    prodFindAllForStockStats: productRepository.findAllForStockStats,
    prodFindRecent: productRepository.findRecent,
    prodFindInventory: productRepository.findInventory,
    prodCreate: productRepository.create,
    prodUpdateById: productRepository.updateById,
    prodDeleteById: productRepository.deleteById,
    inqCountAll: inquiryRepository.countAll,
    inqFindRecent: inquiryRepository.findRecent,
    inqFindAdmin: inquiryRepository.findAdmin,
    inqFindById: inquiryRepository.findById,
    inqCreate: inquiryRepository.create,
    inqUpdateById: inquiryRepository.updateById,
    inqDeleteById: inquiryRepository.deleteById
  };

  adminRepository.findByEmail = async (email, { includePassword = false } = {}) => {
    if (email !== adminDoc.email) return null;
    const copy = { ...adminDoc };
    if (!includePassword) delete copy.password;
    return copy;
  };
  adminRepository.findById = async (id, { includePassword = false } = {}) => {
    if (String(id) !== String(adminDoc.id)) return null;
    const copy = { ...adminDoc };
    if (!includePassword) delete copy.password;
    return copy;
  };
  adminRepository.updateById = async (id, updates) => {
    if (String(id) !== String(adminDoc.id)) return null;
    Object.assign(adminDoc, updates);
    const copy = { ...adminDoc };
    delete copy.password;
    return copy;
  };
  adminRepository.incrementTokenVersion = async (id) => {
    if (String(id) !== String(adminDoc.id)) return null;
    adminDoc.tokenVersion += 1;
    const copy = { ...adminDoc };
    delete copy.password;
    return copy;
  };

  authSecurityRepository.createOtp = async ({ adminId, otpHash, expiresAt }) => {
    const rec = {
      id: crypto.randomUUID(),
      admin_id: adminId,
      otp_hash: otpHash,
      expires_at: expiresAt,
      attempts: 0,
      used_at: null,
      created_at: new Date().toISOString()
    };
    otpsStore.push(rec);
    return rec;
  };
  authSecurityRepository.findLatestActiveOtp = async (adminId) =>
    [...otpsStore]
      .reverse()
      .find((r) => r.admin_id === adminId && !r.used_at && new Date(r.expires_at).getTime() > Date.now()) || null;
  authSecurityRepository.invalidateActiveOtpsForAdmin = async (adminId) => {
    for (const r of otpsStore) {
      if (r.admin_id === adminId && !r.used_at) r.used_at = new Date().toISOString();
    }
  };
  authSecurityRepository.markOtpUsed = async (otpId) => {
    const found = otpsStore.find((r) => r.id === otpId);
    if (found) found.used_at = new Date().toISOString();
  };
  authSecurityRepository.cleanupExpiredOtps = async () => {};
  emailService.sendAdminOtpEmail = async ({ otp }) => {
    capturedOtp = otp;
    return { success: true, id: 'mock-otp-email' };
  };
  emailService.sendLoginAlertEmail = async () => ({ success: true, id: 'mock-alert-email' });

  categoryRepository.findAll = async () => [categoryDoc];
  categoryRepository.findById = async (id) => (String(id) === String(categoryDoc.id) ? categoryDoc : null);
  categoryRepository.findBySlug = async (slug) => (slug === categoryDoc.slug ? categoryDoc : null);
  categoryRepository.findIdsByNameSearch = async () => [categoryDoc.id];

  productRepository.countByCategory = async () => new Map([[categoryDoc.id, productsStore.length]]);
  productRepository.countForCategory = async () => productsStore.length;
  productRepository.findPublic = async ({ status = 'active', stockStatus, search } = {}) => {
    let list = productsStore
      .filter((p) => p.status === status)
      .filter((p) => !stockStatus || p.stockStatus === stockStatus);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.sku.toLowerCase().includes(q) || p.translations.en.name.toLowerCase().includes(q));
    }
    return { products: list.map((p) => ({ ...p, category: categoryDoc })), total: list.length };
  };
  productRepository.findAdmin = async ({ status, stockStatus } = {}) => {
    const list = productsStore
      .filter((p) => !status || p.status === status)
      .filter((p) => !stockStatus || p.stockStatus === stockStatus)
      .map((p) => ({ ...p, category: categoryDoc }));
    return { products: list, total: list.length };
  };
  productRepository.findById = async (id, { activeOnly = false } = {}) => {
    const found = productsStore.find((p) => String(p.id) === String(id) && (!activeOnly || p.status === 'active'));
    return found ? { ...found, category: categoryDoc } : null;
  };
  productRepository.findBySlug = async (slug, { activeOnly = false } = {}) => {
    const found = productsStore.find((p) => p.slug === slug && (!activeOnly || p.status === 'active'));
    return found ? { ...found, category: categoryDoc } : null;
  };
  productRepository.findRelatedActive = async () => [];
  productRepository.findAllForStockStats = async () =>
    productsStore.map((p) => ({ quantity: p.quantity, minStockLevel: p.minStockLevel }));
  productRepository.findRecent = async () => productsStore.slice(0, 5).map((p) => ({ ...p, category: categoryDoc }));
  productRepository.findInventory = async () => ({
    items: productsStore.map((p) => ({ ...p, category: categoryDoc })),
    total: productsStore.length
  });
  productRepository.create = async (data) => {
    const id = crypto.randomUUID();
    const created = {
      id,
      _id: id,
      ...data,
      stockStatus: computeStockStatus(data.quantity, data.minStockLevel),
      category: categoryDoc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    productsStore.push(created);
    return created;
  };
  productRepository.updateById = async (id, updates) => {
    const idx = productsStore.findIndex((p) => String(p.id) === String(id));
    if (idx === -1) return null;
    const merged = { ...productsStore[idx], ...updates };
    merged.stockStatus = computeStockStatus(merged.quantity, merged.minStockLevel);
    merged.updatedAt = new Date().toISOString();
    productsStore[idx] = merged;
    return { ...merged, category: categoryDoc };
  };
  productRepository.deleteById = async (id) => {
    const idx = productsStore.findIndex((p) => String(p.id) === String(id));
    if (idx !== -1) productsStore.splice(idx, 1);
  };

  inquiryRepository.countAll = async () => inquiriesStore.length;
  inquiryRepository.findRecent = async () => [...inquiriesStore];
  inquiryRepository.findAdmin = async () => ({ inquiries: [...inquiriesStore], total: inquiriesStore.length });
  inquiryRepository.findById = async (id) => inquiriesStore.find((i) => String(i.id) === String(id)) || null;
  inquiryRepository.create = async (data) => {
    const id = crypto.randomUUID();
    const doc = {
      id,
      _id: id,
      inquiryNumber: `INQ-2026-${id.slice(0, 6).toUpperCase()}`,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    inquiriesStore.push(doc);
    return doc;
  };
  inquiryRepository.updateById = async (id, updates) => {
    const idx = inquiriesStore.findIndex((i) => String(i.id) === String(id));
    if (idx === -1) return null;
    inquiriesStore[idx] = { ...inquiriesStore[idx], ...updates, updatedAt: new Date().toISOString() };
    return inquiriesStore[idx];
  };
  inquiryRepository.deleteById = async (id) => {
    const idx = inquiriesStore.findIndex((i) => String(i.id) === String(id));
    if (idx !== -1) inquiriesStore.splice(idx, 1);
  };

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Admin Login Step 1 (Credentials -> OTP Challenge, no session JWT yet)
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com', password: 'StrongPassword123!' })
    });
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    assert.equal(loginJson.requiresOtp, true);
    assert.match(capturedOtp, /^\d{6}$/);
    const challengeCookies = (loginRes.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');
    assert.doesNotMatch(challengeCookies, /chembros_admin_jwt=ey/);

    // 1b. Admin Login Step 2 (OTP Verification -> HttpOnly cookie + CSRF)
    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies,
        'X-CSRF-Token': loginJson.csrfToken
      },
      body: JSON.stringify({ otp: capturedOtp })
    });
    assert.equal(verifyRes.status, 200);
    const verifyJson = await verifyRes.json();
    const csrfToken = verifyJson.csrfToken;
    const cookieHeader = (verifyRes.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');
    assert.match(cookieHeader, /chembros_admin_jwt=/);

    // 2. Create 3 products (in_stock: 10, low_stock: 5, out_of_stock: 0)
    const validPng = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'white' } }).png().toBuffer();
    const form1 = new FormData();
    form1.append('sku', 'CB-101');
    form1.append('category', categoryDoc._id);
    form1.append('pubchemCid', '2244');
    form1.append('smiles', 'CC(=O)OC1=CC=CC=C1C(=O)O.[Na+]');
    form1.append('whatWeOffer', 'Custom synthesis from 10 mg to 5 g\nFull CoA (HPLC, HRMS, 1H-NMR)');
    form1.append('quantity', '10');
    form1.append('minStockLevel', '5');
    form1.append('price', '420');
    form1.append('showPrice', 'true');
    form1.append('status', 'active');
    form1.append('translations', JSON.stringify({ en: { name: 'Compound Alpha', shortDescription: 'Alpha' } }));
    form1.append('images', new File([validPng], 'alpha.png', { type: 'image/png' }));

    const create1 = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: form1
    });
    assert.equal(create1.status, 201);
    const prod1 = (await create1.json()).product;
    assert.equal(prod1.stockStatus, 'in_stock');
    assert.equal(prod1.pubchemCid, 2244);
    assert.equal(prod1.smiles, 'CC(=O)OC1=CC=CC=C1C(=O)O.[Na+]');
    assert.equal(prod1.whatWeOffer, 'Custom synthesis from 10 mg to 5 g\nFull CoA (HPLC, HRMS, 1H-NMR)');

    // Invalid PubChem CID rejected
    const invalidCidRes = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        sku: 'CB-BAD-CID',
        category: categoryDoc._id,
        pubchemCid: 'abc-123',
        translations: { en: { name: 'Invalid CID Compound' } }
      })
    });
    assert.equal(invalidCidRes.status, 400);

    const create2 = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        sku: 'CB-102',
        category: categoryDoc._id,
        quantity: 5,
        status: 'active',
        translations: { en: { name: 'Compound Beta' } }
      })
    });
    assert.equal(create2.status, 201);
    assert.equal((await create2.json()).product.stockStatus, 'low_stock');

    const create3 = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        sku: 'CB-103',
        category: categoryDoc._id,
        quantity: 0,
        status: 'active',
        translations: { en: { name: 'Compound Gamma' } }
      })
    });
    assert.equal(create3.status, 201);
    assert.equal((await create3.json()).product.stockStatus, 'out_of_stock');

    // 3. Public product fetching
    const pubList = await fetch(`${baseUrl}/api/products`);
    assert.equal(pubList.status, 200);
    assert.equal((await pubList.json()).products.length, 3);

    // 4. Dashboard overview dynamic stats & Stock Overview list
    const dashRes = await fetch(`${baseUrl}/api/admin/inventory/dashboard`, {
      headers: { Cookie: cookieHeader }
    });
    assert.equal(dashRes.status, 200);
    const dashJson = await dashRes.json();
    assert.deepEqual(dashJson.stats, {
      totalProducts: 3,
      inStockProducts: 1,
      lowStockProducts: 1,
      outOfStockProducts: 1,
      availableStockQuantity: 15,
      lowStockThreshold: 5,
      totalInquiries: 0
    });

    const invListRes = await fetch(`${baseUrl}/api/admin/inventory`, {
      headers: { Cookie: cookieHeader }
    });
    assert.equal(invListRes.status, 200);
    const invListJson = await invListRes.json();
    assert.equal(invListJson.items.length, 3);
    assert.equal(invListJson.summary.total, 3);

    // 5. Update product quantity -> stockStatus recalculates & dashboard reflects it
    const updRes = await fetch(`${baseUrl}/api/admin/products/${prod1._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ quantity: 3 })
    });
    assert.equal(updRes.status, 200);
    assert.equal((await updRes.json()).product.stockStatus, 'low_stock');

    // 6. Enquiry submission -> admin view & attachment download -> delete
    const inqForm = new FormData();
    inqForm.append('type', 'quote');
    inqForm.append('privacyConsent', 'true');
    inqForm.append('fullName', 'Dr. Arjun Mehta');
    inqForm.append('email', 'arjun@biolab.in');
    inqForm.append('product', prod1._id);
    inqForm.append('requiredQuantity', '25 mg');
    inqForm.append('projectRequirements', 'NMR & CoA needed');
    inqForm.append('attachment', new File([Buffer.from('%PDF-1.4\n%EOF')], 'structure.pdf', { type: 'application/pdf' }));

    const inqPost = await fetch(`${baseUrl}/api/inquiries`, { method: 'POST', body: inqForm });
    assert.equal(inqPost.status, 201);
    const inqId = (await inqPost.json()).inquiry.id;

    // Dashboard totalInquiries updates dynamically
    const dashAfterInq = (await (await fetch(`${baseUrl}/api/admin/inventory/dashboard`, { headers: { Cookie: cookieHeader } })).json()).stats;
    assert.equal(dashAfterInq.totalInquiries, 1);
    assert.equal(dashAfterInq.inStockProducts, 0);
    assert.equal(dashAfterInq.lowStockProducts, 2);

    // Unauthenticated admin enquiry access blocked
    assert.equal((await fetch(`${baseUrl}/api/admin/inquiries`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/api/admin/inquiries/${inqId}/attachment`)).status, 401);

    // Authenticated view & attachment download
    const inqGet = await fetch(`${baseUrl}/api/admin/inquiries/${inqId}`, { headers: { Cookie: cookieHeader } });
    assert.equal(inqGet.status, 200);
    const inqData = await inqGet.json();
    assert.equal(inqData.inquiry.fullName, 'Dr. Arjun Mehta');
    assert.equal(inqData.inquiry.attachment.url, `/api/admin/inquiries/${inqId}/attachment`);

    const attGet = await fetch(`${baseUrl}/api/admin/inquiries/${inqId}/attachment`, { headers: { Cookie: cookieHeader } });
    assert.equal(attGet.status, 200);
    assert.match(attGet.headers.get('content-disposition') || '', /attachment; filename="structure\.pdf"/);

    // Delete enquiry & product
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/inquiries/${inqId}`, {
        method: 'DELETE',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken }
      })).status,
      200
    );
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/products/${prod1._id}`, {
        method: 'DELETE',
        headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken }
      })).status,
      200
    );

    // 7. Logout invalidates session cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken }
    });
    assert.equal(logoutRes.status, 200);
    assert.equal((await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookieHeader } })).status, 401);
  } finally {
    Object.assign(adminRepository, {
      findByEmail: orig.adminFindByEmail,
      findById: orig.adminFindById,
      updateById: orig.adminUpdateById,
      incrementTokenVersion: orig.adminIncrementTokenVersion
    });
    Object.assign(authSecurityRepository, {
      createOtp: orig.otpCreate,
      findLatestActiveOtp: orig.otpFindLatest,
      invalidateActiveOtpsForAdmin: orig.otpInvalidate,
      markOtpUsed: orig.otpMarkUsed,
      cleanupExpiredOtps: orig.otpCleanup
    });
    Object.assign(emailService, {
      sendAdminOtpEmail: orig.emailSendOtp,
      sendLoginAlertEmail: orig.emailSendLoginAlert
    });
    Object.assign(categoryRepository, {
      findAll: orig.catFindAll,
      findById: orig.catFindById,
      findBySlug: orig.catFindBySlug,
      findIdsByNameSearch: orig.catFindIdsByNameSearch
    });
    Object.assign(productRepository, {
      countByCategory: orig.prodCountByCategory,
      countForCategory: orig.prodCountForCategory,
      findPublic: orig.prodFindPublic,
      findAdmin: orig.prodFindAdmin,
      findById: orig.prodFindById,
      findBySlug: orig.prodFindBySlug,
      findRelatedActive: orig.prodFindRelatedActive,
      findAllForStockStats: orig.prodFindAllForStockStats,
      findRecent: orig.prodFindRecent,
      findInventory: orig.prodFindInventory,
      create: orig.prodCreate,
      updateById: orig.prodUpdateById,
      deleteById: orig.prodDeleteById
    });
    Object.assign(inquiryRepository, {
      countAll: orig.inqCountAll,
      findRecent: orig.inqFindRecent,
      findAdmin: orig.inqFindAdmin,
      findById: orig.inqFindById,
      create: orig.inqCreate,
      updateById: orig.inqUpdateById,
      deleteById: orig.inqDeleteById
    });
    await new Promise((resolve) => server.close(resolve));
  }
});
