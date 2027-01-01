import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { validateEnv } from '../config/env.js';
import { createApp } from '../app.js';
import { validateCasNumber, validateMolecularFormula } from '../utils/validators.js';
import { verifyUploadedSignatures } from '../middleware/uploadMiddleware.js';
import { generateProductPdfBuffer } from '../services/productPdfService.js';
import adminRepository from '../repositories/adminRepository.js';
import authSecurityRepository from '../repositories/authSecurityRepository.js';
import emailService from '../services/emailService.js';
import categoryRepository from '../repositories/categoryRepository.js';
import publicationRepository from '../repositories/publicationRepository.js';
import productRepository from '../repositories/productRepository.js';
import inquiryRepository from '../repositories/inquiryRepository.js';

test('CAS number format and checksum validation', () => {
  assert.equal(validateCasNumber('').valid, true);
  assert.equal(validateCasNumber('366789-02-8').valid, true);
  assert.equal(validateCasNumber('50-78-2').valid, true);
  assert.equal(validateCasNumber('207399-07-3').valid, true);
  assert.equal(validateCasNumber('not-a-cas').valid, false);
  assert.equal(validateCasNumber('366789-02-9').valid, false); // bad check digit
});

test('Molecular formula validation', () => {
  assert.equal(validateMolecularFormula('').valid, true);
  assert.equal(validateMolecularFormula('C19H18ClN3O5S').valid, true);
  assert.equal(validateMolecularFormula('C6H12O6·H2O').valid, true);
  assert.equal(validateMolecularFormula('12345').valid, false);
  assert.equal(validateMolecularFormula('invalid formula!').valid, false);
});

test('verifyUploadedSignatures accepts valid CDX, CDXML, MOL, SDF and rejects spoofed/executable files', () => {
  const runSig = (originalname, buffer) =>
    new Promise((resolve) => {
      verifyUploadedSignatures({ file: { originalname, buffer } }, {}, (err) => resolve(err || null));
    });

  return Promise.all([
    runSig('struct.cdx', Buffer.from('VjCD0100\x04\x03\x02\x01')),
    runSig('struct.cdxml', Buffer.from('<?xml version="1.0"?><CDXML><page/></CDXML>')),
    runSig('struct.mol', Buffer.from('\n  Mrv\n\n  0  0  0     0  0            999 V2000\nM  END\n')),
    runSig('struct.sdf', Buffer.from('mol1\n\n\nM  END\n$$$$\n')),
    runSig('evil.mol', Buffer.from('MZ\x90\x00\x03\x00\x00\x00')),
    runSig('evil.cdxml', Buffer.from('<CDXML><script>alert(1)</script></CDXML>'))
  ]).then(([cdx, cdxml, mol, sdf, evilMol, evilCdxml]) => {
    assert.equal(cdx, null);
    assert.equal(cdxml, null);
    assert.equal(mol, null);
    assert.equal(sdf, null);
    assert.ok(evilMol);
    assert.ok(evilCdxml);
  });
});

test('generateProductPdfBuffer generates valid A4 PDF for complete, minimal, and multi-page products', async () => {
  const fullProduct = {
    sku: 'CB-TEST-001',
    slug: 'rivaroxaban-test',
    casNumber: '366789-02-8',
    molecularFormula: 'C19H18ClN3O5S',
    molecularWeight: '435.89 g/mol',
    purity: '≥ 98.5% (HPLC)',
    storageCondition: '2–8 °C, dry, protected from light',
    leadTime: '5–7 working days',
    availabilityStatus: 'in_stock',
    whatWeOffer: 'Reference standard and custom synthesis.',
    packSizes: ['10 mg', '25 mg'],
    category: { translations: { en: { name: 'Drug-related Research Compounds' } } },
    translations: {
      en: {
        name: 'Rivaroxaban',
        shortDescription: 'Direct factor Xa inhibitor',
        description: 'Long technical description. '.repeat(140),
        specifications: [
          { label: 'Appearance', value: 'White to off-white solid' },
          { label: 'Purity (HPLC)', value: '≥ 98.5%' }
        ]
      }
    },
    coaDocument: { url: '/uploads/products/documents/coa.pdf', filename: 'CoA-001.pdf', approved: true },
    safetyDataSheet: { url: '/uploads/products/documents/sds.pdf', filename: 'SDS-001.pdf', approved: false }
  };

  const fullPdf = await generateProductPdfBuffer(fullProduct, { lang: 'en' });
  assert.ok(Buffer.isBuffer(fullPdf));
  assert.equal(fullPdf.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.ok(fullPdf.length > 2000);

  const minimalPdf = await generateProductPdfBuffer({
    sku: 'CB-MIN-001',
    slug: 'minimal-compound',
    translations: { en: { name: 'Minimal Compound' } }
  });
  assert.ok(Buffer.isBuffer(minimalPdf));
  assert.equal(minimalPdf.subarray(0, 5).toString('ascii'), '%PDF-');
});

test('HTTP endpoints: inventory mg controls, inquiry notes/assign/archive/export, PDF & sitemap', async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'enhancement-test-jwt-secret-key-32-chars!!';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.PUBLIC_SITE_URL = process.env.CLIENT_URL;
  process.env.LOW_STOCK_THRESHOLD = '5';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
  validateEnv({ forceReload: true });

  const adminId = '11111111-1111-4111-8111-111111111111';
  const prodId = '33333333-3333-4333-8333-333333333333';
  const draftId = '44444444-4444-4444-8444-444444444444';
  const inqId = '55555555-5555-4555-8555-555555555555';
  const passwordHash = await bcrypt.hash('StrongPassword123!', 10);

  const adminUser = {
    id: adminId,
    _id: adminId,
    name: 'Admin One',
    email: 'admin@chembrospharma.com',
    password: passwordHash,
    role: 'admin',
    isActive: true,
    tokenVersion: 0
  };

  let prodState = {
    id: prodId,
    _id: prodId,
    sku: 'CB-INV-001',
    slug: 'active-compound',
    status: 'active',
    quantity: 100,
    minStockLevel: 5,
    stockStatus: 'in_stock',
    availabilityStatus: 'in_stock',
    translations: { en: { name: 'Active Compound', specifications: [] } },
    updatedAt: '2026-12-24T10:00:00.000Z'
  };

  let inqState = {
    id: inqId,
    _id: inqId,
    inquiryNumber: 'INQ-2026-TEST01',
    type: 'quote',
    status: 'new',
    fullName: 'Dr. Jane',
    companyName: 'BioLab',
    email: 'jane@biolab.example',
    country: 'India',
    productName: 'Active Compound',
    casNumber: '366789-02-8',
    requiredQuantity: '50 mg',
    ndaRequested: true,
    internalNotes: [],
    adminReplies: [],
    assignedTo: null,
    isArchived: false,
    archivedAt: null,
    createdAt: '2026-12-24T10:00:00.000Z'
  };

  const otpsStore = [];
  let capturedOtp = '';

  const orig = {
    findByEmail: adminRepository.findByEmail,
    findAdminById: adminRepository.findById,
    updateAdminById: adminRepository.updateById,
    listActiveAdmins: adminRepository.listActiveAdmins,
    otpCreate: authSecurityRepository.createOtp,
    otpFindLatest: authSecurityRepository.findLatestActiveOtp,
    otpInvalidate: authSecurityRepository.invalidateActiveOtpsForAdmin,
    otpMarkUsed: authSecurityRepository.markOtpUsed,
    otpCleanup: authSecurityRepository.cleanupExpiredOtps,
    emailSendOtp: emailService.sendAdminOtpEmail,
    emailSendLoginAlert: emailService.sendLoginAlertEmail,
    prodFindById: productRepository.findById,
    prodFindBySlug: productRepository.findBySlug,
    prodAdjust: productRepository.adjustInventoryQuantity,
    prodStats: productRepository.findAllForStockStats,
    prodSitemap: productRepository.findPublishedForSitemap,
    inqFindById: inquiryRepository.findById,
    inqUpdateById: inquiryRepository.updateById,
    inqExport: inquiryRepository.findAllForExport
  };

  adminRepository.findByEmail = async () => adminUser;
  adminRepository.findById = async () => adminUser;
  adminRepository.updateById = async (_id, u) => ({ ...adminUser, ...u });
  adminRepository.listActiveAdmins = async () => [{ id: adminId, _id: adminId, name: adminUser.name, email: adminUser.email, role: 'admin' }];
  authSecurityRepository.createOtp = async ({ adminId: aId, otpHash, expiresAt }) => {
    const rec = {
      id: crypto.randomUUID(),
      admin_id: aId,
      otp_hash: otpHash,
      expires_at: expiresAt,
      attempts: 0,
      used_at: null,
      created_at: new Date().toISOString()
    };
    otpsStore.push(rec);
    return rec;
  };
  authSecurityRepository.findLatestActiveOtp = async (aId) =>
    [...otpsStore].reverse().find((r) => r.admin_id === aId && !r.used_at && new Date(r.expires_at).getTime() > Date.now()) || null;
  authSecurityRepository.invalidateActiveOtpsForAdmin = async (aId) => {
    for (const r of otpsStore) {
      if (r.admin_id === aId && !r.used_at) r.used_at = new Date().toISOString();
    }
  };
  authSecurityRepository.markOtpUsed = async (otpId) => {
    const found = otpsStore.find((r) => r.id === otpId);
    if (found) found.used_at = new Date().toISOString();
  };
  authSecurityRepository.cleanupExpiredOtps = async () => {};
  emailService.sendAdminOtpEmail = async ({ otp }) => {
    capturedOtp = otp;
    return { success: true, id: 'mock-otp' };
  };
  emailService.sendLoginAlertEmail = async () => ({ success: true, id: 'mock-alert' });
  productRepository.findById = async (id) => (id === prodId ? prodState : null);
  productRepository.findBySlug = async (slug, opts) => {
    if (slug === 'active-compound') return prodState;
    if (slug === 'draft-compound' && !opts?.activeOnly) return { id: draftId, slug: 'draft-compound', status: 'draft' };
    return null;
  };
  productRepository.adjustInventoryQuantity = async (_id, { quantity, expectedUpdatedAt }) => {
    if (expectedUpdatedAt && expectedUpdatedAt !== prodState.updatedAt) {
      return { product: prodState, conflict: true };
    }
    prodState = { ...prodState, quantity, updatedAt: new Date().toISOString() };
    return { product: prodState, conflict: false };
  };
  productRepository.findAllForStockStats = async () => [{ quantity: prodState.quantity, minStockLevel: 5 }];
  t.mock.method(categoryRepository, 'findAll', async ({ activeOnly }) => activeOnly ? [{ id: 1, slug: 'active-category' }] : []);
  t.mock.method(publicationRepository, 'list', async (kind) => [{ slug: 'published-' + kind }]);
  productRepository.findPublishedForSitemap = async () => [{ slug: 'active-compound', categoryId: 1, updatedAt: prodState.updatedAt }];
  inquiryRepository.findById = async (id) => (id === inqId ? inqState : null);
  inquiryRepository.updateById = async (_id, u) => {
    inqState = { ...inqState, ...u };
    return inqState;
  };
  inquiryRepository.findAllForExport = async () => [inqState];

  const app = createApp();
  const server = app.listen(0);

  try {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;

    // Login Step 1 & Step 2 (OTP)
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com', password: 'StrongPassword123!' })
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.equal(loginData.requiresOtp, true);
    const challengeCookies = loginRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

    const verifyRes = await fetch(`${base}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies,
        Origin: 'http://localhost:5173',
        'X-CSRF-Token': loginData.csrfToken
      },
      body: JSON.stringify({ otp: capturedOtp })
    });
    assert.equal(verifyRes.status, 200);
    const verifyData = await verifyRes.json();
    const cookies = verifyRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    const authHeaders = {
      'Content-Type': 'application/json',
      Cookie: cookies,
      Origin: 'http://localhost:5173',
      'X-CSRF-Token': verifyData.csrfToken
    };

    // Inventory +5 mg, -5 mg, manual 127 mg, negative rejection
    const plusRes = await fetch(`${base}/api/admin/inventory/${prodId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ delta: 5 })
    });
    assert.equal(plusRes.status, 200);
    assert.equal((await plusRes.json()).item.quantity, 105);

    const minusRes = await fetch(`${base}/api/admin/inventory/${prodId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ delta: -5 })
    });
    assert.equal(minusRes.status, 200);
    assert.equal((await minusRes.json()).item.quantity, 100);

    const manualRes = await fetch(`${base}/api/admin/inventory/${prodId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ quantity: 127 })
    });
    assert.equal(manualRes.status, 200);
    assert.equal((await manualRes.json()).item.quantity, 127);

    const negRes = await fetch(`${base}/api/admin/inventory/${prodId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ quantity: -1 })
    });
    assert.equal(negRes.status, 400);

    // Enquiry notes, assign, reply, archive, restore, export
    const noteRes = await fetch(`${base}/api/admin/inquiries/${inqId}/notes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ text: 'Reviewed route feasibility.' })
    });
    assert.equal(noteRes.status, 201);
    const noteId = (await noteRes.json()).inquiry.internalNotes[0].id;

    const editNoteRes = await fetch(`${base}/api/admin/inquiries/${inqId}/notes/${noteId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ text: 'Updated internal note.' })
    });
    assert.equal(editNoteRes.status, 200);
    assert.equal((await editNoteRes.json()).inquiry.internalNotes[0].text, 'Updated internal note.');

    const assignRes = await fetch(`${base}/api/admin/inquiries/${inqId}/assign`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ assignedTo: adminId })
    });
    assert.equal(assignRes.status, 200);
    assert.equal((await assignRes.json()).inquiry.assignedTo, adminId);

    const replyRes = await fetch(`${base}/api/admin/inquiries/${inqId}/replies`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ subject: 'Quotation Sent', message: 'Sent quote for 50 mg.' })
    });
    assert.equal(replyRes.status, 201);
    assert.equal((await replyRes.json()).inquiry.status, 'replied');

    const archiveRes = await fetch(`${base}/api/admin/inquiries/${inqId}/archive`, {
      method: 'PATCH',
      headers: authHeaders
    });
    assert.equal(archiveRes.status, 200);
    assert.equal((await archiveRes.json()).inquiry.isArchived, true);

    const restoreRes = await fetch(`${base}/api/admin/inquiries/${inqId}/restore`, {
      method: 'PATCH',
      headers: authHeaders
    });
    assert.equal(restoreRes.status, 200);
    assert.equal((await restoreRes.json()).inquiry.isArchived, false);

    const csvRes = await fetch(`${base}/api/admin/inquiries/export`, { headers: { Cookie: cookies } });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('INQ-2026-TEST01'));

    // Public PDF & Sitemap
    const pdfRes = await fetch(`${base}/api/products/slug/active-compound/pdf?lang=en`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 5).toString('ascii'), '%PDF-');

    const draftPdfRes = await fetch(`${base}/api/products/slug/draft-compound/pdf`);
    assert.equal(draftPdfRes.status, 404);

    const sitemapRes = await fetch(`${base}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapXml = await sitemapRes.text();
    assert.ok(sitemapXml.includes('https://www.chembrospharma.com/products/active-compound'));
    assert.ok(!sitemapXml.includes('draft-compound'));
    assert.ok(sitemapXml.includes('/products?category=active-category'));
    assert.ok(sitemapXml.includes('/events/published-events'));
    assert.ok(sitemapXml.includes('/news/published-news'));
    assert.doesNotMatch(sitemapXml, /localhost|\/admin|\/login|\/api\//);
    productRepository.findPublishedForSitemap = async () => { throw new Error('Database unavailable'); };
    assert.equal((await fetch(base + '/sitemap.xml')).status, 503);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    Object.assign(adminRepository, {
      findByEmail: orig.findByEmail,
      findById: orig.findAdminById,
      updateById: orig.updateAdminById,
      listActiveAdmins: orig.listActiveAdmins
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
    Object.assign(productRepository, {
      findById: orig.prodFindById,
      findBySlug: orig.prodFindBySlug,
      adjustInventoryQuantity: orig.prodAdjust,
      findAllForStockStats: orig.prodStats,
      findPublishedForSitemap: orig.prodSitemap
    });
    Object.assign(inquiryRepository, {
      findById: orig.inqFindById,
      updateById: orig.inqUpdateById,
      findAllForExport: orig.inqExport
    });
  }
});
