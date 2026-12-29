import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { validateEnv } from '../config/env.js';
import { createApp } from '../app.js';
import adminRepository from '../repositories/adminRepository.js';
import authSecurityRepository from '../repositories/authSecurityRepository.js';
import emailService, { setResendClientFactory } from '../services/emailService.js';

const extractCookies = (res) =>
  (res.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');

test('Email service handles Resend delivery, API errors, invalid sender domain, and missing env vars', async () => {
  const snapshot = { ...process.env };
  try {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'email-test-jwt-secret-key-at-least-32-chars!';
    process.env.CLIENT_URL = 'http://localhost:5173';
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';

    // 1. Missing environment variables
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.ADMIN_EMAIL;
    validateEnv({ forceReload: true });

    const missingResult = await emailService.sendAdminOtpEmail({ otp: '123456', adminName: 'Admin' });
    assert.equal(missingResult.success, false);
    assert.match(missingResult.error, /missing/i);

    // 2. Successful Resend delivery
    process.env.RESEND_API_KEY = 're_test_key_123';
    process.env.EMAIL_FROM = 'Chembros Pharma <security@chembrospharma.com>';
    process.env.ADMIN_EMAIL = 'admin@chembrospharma.com';
    validateEnv({ forceReload: true });

    let lastPayload = null;
    setResendClientFactory(() => ({
      emails: {
        send: async (payload) => {
          lastPayload = payload;
          return { data: { id: 're_msg_001' }, error: null };
        }
      }
    }));

    const okResult = await emailService.sendAdminOtpEmail({ otp: '654321', adminName: 'Dr. Patel' });
    assert.equal(okResult.success, true);
    assert.equal(okResult.id, 're_msg_001');
    assert.equal(lastPayload.to[0], 'admin@chembrospharma.com');
    assert.match(lastPayload.html, /654321/);
    assert.match(lastPayload.html, /CHEMBROS PHARMA/);

    // 3. Invalid sender domain / Resend API failure
    setResendClientFactory(() => ({
      emails: {
        send: async () => ({
          data: null,
          error: { message: 'The domain is not verified in Resend.' }
        })
      }
    }));

    const domainErr = await emailService.sendPasswordResetEmail({
      resetUrl: 'http://localhost:5173/admin/reset-password?token=abc',
      adminName: 'Dr. Patel'
    });
    assert.equal(domainErr.success, false);
    assert.match(domainErr.error, /not verified/i);
  } finally {
    setResendClientFactory(null);
    process.env = snapshot;
    if (process.env.JWT_SECRET && process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      validateEnv({ forceReload: true });
    }
  }
});

test('2-step OTP login, attempt limits, resend cooldown, expiration, reuse, and login alert resilience', async () => {
  const snapshot = { ...process.env };
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'otp-auth-test-jwt-secret-key-at-least-32-chars!';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
  process.env.RESEND_API_KEY = 're_test_key_123';
  process.env.EMAIL_FROM = 'Chembros Pharma <security@chembrospharma.com>';
  process.env.ADMIN_EMAIL = 'admin@chembrospharma.com';
  validateEnv({ forceReload: true });

  const adminDoc = {
    id: 1,
    _id: 1,
    name: 'Chembros Admin',
    email: 'admin@chembrospharma.com',
    password: await bcrypt.hash('StrongPassword123!', 10),
    role: 'super_admin',
    isActive: true,
    tokenVersion: 0,
    lastLoginAt: null
  };

  const otpsStore = [];
  const sentEmails = [];
  let failLoginAlert = false;

  const orig = {
    findByEmail: adminRepository.findByEmail,
    findById: adminRepository.findById,
    updateById: adminRepository.updateById,
    createOtp: authSecurityRepository.createOtp,
    findLatestActiveOtp: authSecurityRepository.findLatestActiveOtp,
    findLatestOtpForCooldown: authSecurityRepository.findLatestOtpForCooldown,
    invalidateActiveOtpsForAdmin: authSecurityRepository.invalidateActiveOtpsForAdmin,
    incrementOtpAttempts: authSecurityRepository.incrementOtpAttempts,
    markOtpUsed: authSecurityRepository.markOtpUsed,
    cleanupExpiredOtps: authSecurityRepository.cleanupExpiredOtps,
    sendAdminOtpEmail: emailService.sendAdminOtpEmail,
    sendLoginAlertEmail: emailService.sendLoginAlertEmail
  };

  adminRepository.findByEmail = async (email, { includePassword = false } = {}) => {
    if (email !== adminDoc.email) return null;
    const copy = { ...adminDoc };
    if (!includePassword) delete copy.password;
    return copy;
  };
  adminRepository.findById = async (id, { includePassword = false } = {}) => {
    if (Number(id) !== adminDoc.id) return null;
    const copy = { ...adminDoc };
    if (!includePassword) delete copy.password;
    return copy;
  };
  adminRepository.updateById = async (id, updates) => {
    if (Number(id) !== adminDoc.id) return null;
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }
    Object.assign(adminDoc, updates);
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
  authSecurityRepository.findLatestOtpForCooldown = async (adminId) =>
    [...otpsStore].reverse().find((r) => r.admin_id === adminId) || null;
  authSecurityRepository.invalidateActiveOtpsForAdmin = async (adminId) => {
    for (const r of otpsStore) {
      if (r.admin_id === adminId && !r.used_at) r.used_at = new Date().toISOString();
    }
  };
  authSecurityRepository.incrementOtpAttempts = async (otpId, nextAttempts, { invalidate = false } = {}) => {
    const rec = otpsStore.find((r) => r.id === otpId);
    if (!rec) return null;
    rec.attempts = nextAttempts;
    if (invalidate) rec.used_at = new Date().toISOString();
    return rec;
  };
  authSecurityRepository.markOtpUsed = async (otpId) => {
    const rec = otpsStore.find((r) => r.id === otpId);
    if (rec) rec.used_at = new Date().toISOString();
  };
  authSecurityRepository.cleanupExpiredOtps = async () => {};

  emailService.sendAdminOtpEmail = async ({ otp }) => {
    sentEmails.push({ type: 'otp', otp });
    return { success: true, id: 'otp-1' };
  };
  emailService.sendLoginAlertEmail = async (payload) => {
    if (failLoginAlert) return { success: false, error: 'Simulated alert failure' };
    sentEmails.push({ type: 'alert', payload });
    return { success: true, id: 'alert-1' };
  };

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Incorrect password -> 401
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com', password: 'WrongPassword1!' })
    });
    assert.equal(badLogin.status, 401);

    // 2. Correct credentials -> OTP sent, NO session JWT issued
    const login1 = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com', password: 'StrongPassword123!' })
    });
    assert.equal(login1.status, 200);
    const login1Data = await login1.json();
    assert.equal(login1Data.requiresOtp, true);
    assert.equal(login1Data.otp, undefined);
    const firstOtp = sentEmails[0].otp;
    const challengeCookies1 = extractCookies(login1);
    assert.doesNotMatch(challengeCookies1, /chembros_admin_jwt=ey/);

    // Protected route must still reject before OTP verification
    assert.equal(
      (await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: challengeCookies1 } })).status,
      401
    );

    // 3. Resend cooldown (<60s) -> 429
    const cooldownRes = await fetch(`${baseUrl}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { Cookie: challengeCookies1, 'X-CSRF-Token': login1Data.csrfToken }
    });
    assert.equal(cooldownRes.status, 429);

    // 4. Resend after 60s -> invalidates previous OTP & issues new one
    otpsStore[otpsStore.length - 1].created_at = new Date(Date.now() - 65_000).toISOString();
    const resendRes = await fetch(`${baseUrl}/api/auth/resend-otp`, {
      method: 'POST',
      headers: { Cookie: challengeCookies1, 'X-CSRF-Token': login1Data.csrfToken }
    });
    assert.equal(resendRes.status, 200);
    const resendData = await resendRes.json();
    const secondOtp = sentEmails[1].otp;
    const challengeCookies2 = extractCookies(resendRes);

    // Old OTP must no longer work
    const oldOtpRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies2,
        'X-CSRF-Token': resendData.csrfToken
      },
      body: JSON.stringify({ otp: firstOtp === secondOtp ? '000000' : firstOtp })
    });
    assert.equal(oldOtpRes.status, 400);

    // 5. Remaining 4 wrong attempts -> locks OTP on 5th attempt (429)
    for (let i = 0; i < 3; i += 1) {
      const failRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: challengeCookies2,
          'X-CSRF-Token': resendData.csrfToken
        },
        body: JSON.stringify({ otp: '999999' })
      });
      assert.equal(failRes.status, 400);
    }
    const fifthFail = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies2,
        'X-CSRF-Token': resendData.csrfToken
      },
      body: JSON.stringify({ otp: '999999' })
    });
    assert.equal(fifthFail.status, 429);

    // 6. Expired OTP -> rejected
    const login2 = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com', password: 'StrongPassword123!' })
    });
    const login2Data = await login2.json();
    const challengeCookies3 = extractCookies(login2);
    const thirdOtp = sentEmails[2].otp;
    otpsStore[otpsStore.length - 1].expires_at = new Date(Date.now() - 1000).toISOString();

    const expiredRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies3,
        'X-CSRF-Token': login2Data.csrfToken
      },
      body: JSON.stringify({ otp: thirdOtp })
    });
    assert.equal(expiredRes.status, 400);

    // 7. Valid OTP succeeds even if login alert email fails; reused OTP fails
    failLoginAlert = true;
    const login3 = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com', password: 'StrongPassword123!' })
    });
    const login3Data = await login3.json();
    const challengeCookies4 = extractCookies(login3);
    const fourthOtp = sentEmails[3].otp;

    const okVerify = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies4,
        'X-CSRF-Token': login3Data.csrfToken
      },
      body: JSON.stringify({ otp: fourthOtp })
    });
    assert.equal(okVerify.status, 200);
    const sessionCookies = extractCookies(okVerify);
    assert.match(sessionCookies, /chembros_admin_jwt=ey/);

    // Reusing the same OTP must fail
    const reuseRes = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: challengeCookies4,
        'X-CSRF-Token': login3Data.csrfToken
      },
      body: JSON.stringify({ otp: fourthOtp })
    });
    assert.equal(reuseRes.status, 400);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    Object.assign(adminRepository, orig);
    Object.assign(authSecurityRepository, orig);
    Object.assign(emailService, orig);
    process.env = snapshot;
    if (process.env.JWT_SECRET && process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      validateEnv({ forceReload: true });
    }
  }
});

test('Forgot password, reset password, token expiry/reuse, and session invalidation', async () => {
  const snapshot = { ...process.env };
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'reset-auth-test-jwt-secret-key-at-least-32-chars!';
  process.env.CLIENT_URL = 'https://chembrospharma.com';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test_key';
  process.env.RESEND_API_KEY = 're_test_key_123';
  process.env.EMAIL_FROM = 'Chembros Pharma <security@chembrospharma.com>';
  process.env.ADMIN_EMAIL = 'admin@chembrospharma.com';
  validateEnv({ forceReload: true });

  const adminDoc = {
    id: 1,
    _id: 1,
    name: 'Chembros Admin',
    email: 'admin@chembrospharma.com',
    password: await bcrypt.hash('OldStrongPass123!', 10),
    role: 'super_admin',
    isActive: true,
    tokenVersion: 0
  };

  const resetsStore = [];
  let lastResetUrl = '';
  let passwordChangedAlertSent = false;

  const orig = {
    findByEmail: adminRepository.findByEmail,
    findById: adminRepository.findById,
    updateById: adminRepository.updateById,
    createPasswordReset: authSecurityRepository.createPasswordReset,
    findValidPasswordResetByHash: authSecurityRepository.findValidPasswordResetByHash,
    invalidateActiveResetsForAdmin: authSecurityRepository.invalidateActiveResetsForAdmin,
    markPasswordResetUsed: authSecurityRepository.markPasswordResetUsed,
    cleanupExpiredResets: authSecurityRepository.cleanupExpiredResets,
    invalidateActiveOtpsForAdmin: authSecurityRepository.invalidateActiveOtpsForAdmin,
    sendPasswordResetEmail: emailService.sendPasswordResetEmail,
    sendPasswordChangedEmail: emailService.sendPasswordChangedEmail
  };

  adminRepository.findByEmail = async (email, { includePassword = false } = {}) => {
    if (email !== adminDoc.email) return null;
    const copy = { ...adminDoc };
    if (!includePassword) delete copy.password;
    return copy;
  };
  adminRepository.findById = async (id, { includePassword = false } = {}) => {
    if (Number(id) !== adminDoc.id) return null;
    const copy = { ...adminDoc };
    if (!includePassword) delete copy.password;
    return copy;
  };
  adminRepository.updateById = async (id, updates) => {
    if (Number(id) !== adminDoc.id) return null;
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }
    Object.assign(adminDoc, updates);
    const copy = { ...adminDoc };
    delete copy.password;
    return copy;
  };

  authSecurityRepository.createPasswordReset = async ({ adminId, tokenHash, expiresAt }) => {
    const rec = {
      id: crypto.randomUUID(),
      admin_id: adminId,
      token_hash: tokenHash,
      expires_at: expiresAt,
      used_at: null,
      created_at: new Date().toISOString()
    };
    resetsStore.push(rec);
    return rec;
  };
  authSecurityRepository.findValidPasswordResetByHash = async (tokenHash) =>
    resetsStore.find(
      (r) => r.token_hash === tokenHash && !r.used_at && new Date(r.expires_at).getTime() > Date.now()
    ) || null;
  authSecurityRepository.invalidateActiveResetsForAdmin = async (adminId) => {
    for (const r of resetsStore) {
      if (r.admin_id === adminId && !r.used_at) r.used_at = new Date().toISOString();
    }
  };
  authSecurityRepository.markPasswordResetUsed = async (resetId) => {
    const rec = resetsStore.find((r) => r.id === resetId);
    if (rec) rec.used_at = new Date().toISOString();
  };
  authSecurityRepository.cleanupExpiredResets = async () => {};
  authSecurityRepository.invalidateActiveOtpsForAdmin = async () => {};

  emailService.sendPasswordResetEmail = async ({ resetUrl }) => {
    lastResetUrl = resetUrl;
    return { success: true, id: 'reset-email-1' };
  };
  emailService.sendPasswordChangedEmail = async () => {
    passwordChangedAlertSent = true;
    return { success: true, id: 'changed-email-1' };
  };

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Unknown email returns generic 200 and sends no reset email
    const unknownRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com' })
    });
    assert.equal(unknownRes.status, 200);
    assert.equal(lastResetUrl, '');

    // 2. Valid email generates reset link using CLIENT_URL and stores only hash
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com' })
    });
    assert.equal(forgotRes.status, 200);
    assert.ok(lastResetUrl.startsWith('https://chembrospharma.com/admin/reset-password?token='));
    const rawToken = new URL(lastResetUrl).searchParams.get('token');
    assert.ok(rawToken);
    assert.notEqual(resetsStore[0].token_hash, rawToken);

    // 3. Mismatched confirmPassword -> 400
    const mismatchRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: rawToken,
        newPassword: 'NewStrongPassword123!',
        confirmPassword: 'DifferentPassword123!'
      })
    });
    assert.equal(mismatchRes.status, 400);

    // 4. Successful password reset increments tokenVersion and sends confirmation
    const resetOk = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: rawToken,
        newPassword: 'NewStrongPassword123!',
        confirmPassword: 'NewStrongPassword123!'
      })
    });
    assert.equal(resetOk.status, 200);
    assert.equal(adminDoc.tokenVersion, 1);
    assert.equal(await bcrypt.compare('NewStrongPassword123!', adminDoc.password), true);
    assert.equal(passwordChangedAlertSent, true);

    // 5. Reusing reset token -> 400
    const reuseRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: rawToken,
        newPassword: 'AnotherStrongPassword123!',
        confirmPassword: 'AnotherStrongPassword123!'
      })
    });
    assert.equal(reuseRes.status, 400);

    // 6. Expired reset token -> 400
    lastResetUrl = '';
    await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com' })
    });
    const expiredToken = new URL(lastResetUrl).searchParams.get('token');
    resetsStore[resetsStore.length - 1].expires_at = new Date(Date.now() - 1000).toISOString();

    const expiredRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: expiredToken,
        newPassword: 'AnotherStrongPassword123!',
        confirmPassword: 'AnotherStrongPassword123!'
      })
    });
    assert.equal(expiredRes.status, 400);

    // 7. When ADMIN_URL is configured, forgot-password generates reset link targeting ADMIN_URL/reset-password
    process.env.ADMIN_URL = 'https://admin.chembrospharma.com';
    validateEnv({ forceReload: true });
    lastResetUrl = '';
    const adminUrlForgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@chembrospharma.com' })
    });
    assert.equal(adminUrlForgotRes.status, 200);
    assert.ok(lastResetUrl.startsWith('https://admin.chembrospharma.com/reset-password?token='));
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    Object.assign(adminRepository, orig);
    Object.assign(authSecurityRepository, orig);
    Object.assign(emailService, orig);
    process.env = snapshot;
    if (process.env.JWT_SECRET && process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      validateEnv({ forceReload: true });
    }
  }
});
