import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import adminRepository, { verifyAdminCredentials, verifyAdminPassword } from '../repositories/adminRepository.js';
import authSecurityRepository from '../repositories/authSecurityRepository.js';
import emailService from '../services/emailService.js';
import AppError from '../utils/AppError.js';
import { getEnvConfig } from '../config/env.js';
import {
  ADMIN_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  JWT_AUDIENCE,
  JWT_ISSUER
} from '../middleware/authMiddleware.js';

const COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const OTP_EXPIRY_MINUTES = 5;
const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;
const RESET_EXPIRY_MINUTES = 15;
const RESET_EXPIRY_MS = RESET_EXPIRY_MINUTES * 60 * 1000;

const OTP_CHALLENGE_COOKIE_NAME = 'chembros_otp_challenge';
const JWT_OTP_AUDIENCE = 'chembros-pharma-admin-otp';

const getCookieBaseOptions = (req) => {
  const { isProd, cookieDomain } = getEnvConfig();
  const isHttps = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
  const secure = process.env.COOKIE_SECURE === 'true' || isProd || isHttps;
  const isCrossSite = Boolean(
    req.headers.origin &&
      req.headers.host &&
      (() => {
        try {
          return new URL(req.headers.origin).host !== req.headers.host;
        } catch {
          return false;
        }
      })()
  );
  const sameSite = (isProd || isCrossSite) && secure ? 'none' : 'strict';
  const options = {
    path: '/',
    sameSite,
    secure
  };
  if (cookieDomain) {
    options.domain = cookieDomain;
  }
  return options;
};

const issueSessionCookies = (req, res, admin) => {
  const { jwtSecret, jwtExpiresIn } = getEnvConfig();
  const token = jwt.sign(
    {
      id: admin.id,
      role: admin.role,
      tokenVersion: admin.tokenVersion
    },
    jwtSecret,
    {
      expiresIn: jwtExpiresIn,
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    }
  );

  const sessionMaxAge = Math.min(COOKIE_MAX_AGE_MS, jwt.decode(token).exp * 1000 - Date.now());
  const csrfToken = crypto.randomBytes(32).toString('hex');
  const baseOpts = getCookieBaseOptions(req);

  res.cookie(ADMIN_COOKIE_NAME, token, {
    ...baseOpts,
    httpOnly: true,
    maxAge: sessionMaxAge
  });

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...baseOpts,
    httpOnly: false,
    maxAge: sessionMaxAge
  });

  return csrfToken;
};

const issueOtpChallengeCookies = (req, res, admin) => {
  const { jwtSecret } = getEnvConfig();
  const challengeToken = jwt.sign(
    {
      id: admin.id,
      tokenVersion: admin.tokenVersion,
      purpose: 'admin_otp_verification'
    },
    jwtSecret,
    {
      expiresIn: '5m',
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_OTP_AUDIENCE
    }
  );

  const csrfToken = crypto.randomBytes(32).toString('hex');
  const baseOpts = getCookieBaseOptions(req);

  res.clearCookie(ADMIN_COOKIE_NAME, { ...baseOpts, httpOnly: true });
  res.cookie(OTP_CHALLENGE_COOKIE_NAME, challengeToken, {
    ...baseOpts,
    httpOnly: true,
    maxAge: OTP_EXPIRY_MS
  });
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...baseOpts,
    httpOnly: false,
    maxAge: OTP_EXPIRY_MS
  });

  return csrfToken;
};

const clearOtpChallengeCookie = (req, res) => {
  const baseOpts = getCookieBaseOptions(req);
  res.clearCookie(OTP_CHALLENGE_COOKIE_NAME, { ...baseOpts, httpOnly: true });
};

const clearSessionCookies = (req, res) => {
  const baseOpts = getCookieBaseOptions(req);
  res.clearCookie(ADMIN_COOKIE_NAME, { ...baseOpts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...baseOpts, httpOnly: false });
  res.clearCookie(OTP_CHALLENGE_COOKIE_NAME, { ...baseOpts, httpOnly: true });
};

const generateSecureOtp = () => crypto.randomInt(100000, 1000000).toString();

const hashOtp = (adminId, otp) => {
  const { jwtSecret } = getEnvConfig();
  return crypto
    .createHmac('sha256', jwtSecret)
    .update(`otp:${String(adminId)}:${String(otp)}`)
    .digest('hex');
};

const hashResetToken = (rawToken) => {
  const { jwtSecret } = getEnvConfig();
  return crypto
    .createHmac('sha256', jwtSecret)
    .update(`reset:${String(rawToken)}`)
    .digest('hex');
};

const timingSafeHexEqual = (hexA, hexB) => {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, 'utf8'), Buffer.from(hexB, 'utf8'));
};

const verifyOtpChallengeAdmin = async (req) => {
  const challengeToken = req.cookies?.[OTP_CHALLENGE_COOKIE_NAME] || '';
  if (!challengeToken) {
    throw new AppError('Verification session expired. Please sign in again.', 401);
  }

  const { jwtSecret } = getEnvConfig();
  let decoded;
  try {
    decoded = jwt.verify(challengeToken, jwtSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_OTP_AUDIENCE
    });
  } catch {
    throw new AppError('Verification session expired. Please sign in again.', 401);
  }

  if (decoded?.purpose !== 'admin_otp_verification' || !decoded?.id) {
    throw new AppError('Invalid verification session. Please sign in again.', 401);
  }

  const admin = await adminRepository.findById(decoded.id);
  if (!admin || !admin.isActive || decoded.tokenVersion !== admin.tokenVersion) {
    throw new AppError('Verification session is no longer valid. Please sign in again.', 401);
  }

  return admin;
};

const getClientMetadata = (req) => {
  const rawIp = typeof req.ip === 'string' && req.ip.trim()
    ? req.ip.trim()
    : req.socket?.remoteAddress || '';
  const ipAddress = rawIp ? rawIp.replace(/^::ffff:/, '').slice(0, 64) : 'Unavailable';

  const rawUa = typeof req.headers?.['user-agent'] === 'string'
    ? req.headers['user-agent'].trim()
    : '';
  const browser = rawUa ? rawUa.slice(0, 200) : 'Unavailable';

  const now = new Date();
  const loginDate = now.toISOString().slice(0, 10);
  const loginTime = `${now.toISOString().slice(11, 19)} UTC`;

  return { ipAddress, browser, loginDate, loginTime };
};

const formatAdminResponse = (admin) => ({
  id: admin.id,
  _id: admin.id,
  name: admin.name,
  email: admin.email,
  role: admin.role,
  lastLoginAt: admin.lastLoginAt
});

export const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const admin = await adminRepository.findByEmail(email, { includePassword: true });

    if (!admin || !admin.isActive || !['admin', 'super_admin'].includes(admin.role)) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const isMatch = await verifyAdminCredentials(admin, password);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);
    authSecurityRepository.cleanupExpiredOtps().catch(() => {});

    const otp = generateSecureOtp();
    const otpHash = hashOtp(admin.id, otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

    await authSecurityRepository.createOtp({
      adminId: admin.id,
      otpHash,
      expiresAt
    });

    const emailResult = await emailService.sendAdminOtpEmail({
      otp,
      expiryMinutes: OTP_EXPIRY_MINUTES,
      adminName: admin.name
    });

    if (!emailResult.success) {
      await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);
      return next(new AppError('Unable to send verification code email. Please try again later.', 503));
    }

    const csrfToken = issueOtpChallengeCookies(req, res, admin);

    return res.json({
      success: true,
      requiresOtp: true,
      csrfToken,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      message: 'A 6-digit verification code has been sent to the configured administrator email.'
    });
  } catch (err) {
    return next(err);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const admin = await verifyOtpChallengeAdmin(req);
    const otp = String(req.body.otp || '').trim();

    const otpRecord = await authSecurityRepository.findLatestActiveOtp(admin.id);
    if (!otpRecord) {
      return next(new AppError('Verification code has expired or is invalid. Please request a new code.', 400));
    }

    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      await authSecurityRepository.markOtpUsed(otpRecord.id);
      return next(new AppError('Maximum verification attempts exceeded. Please request a new code.', 429));
    }

    const candidateHash = hashOtp(admin.id, otp);
    const isMatch = timingSafeHexEqual(candidateHash, otpRecord.otp_hash);

    if (!isMatch) {
      const nextAttempts = Number(otpRecord.attempts || 0) + 1;
      const exceeded = nextAttempts >= OTP_MAX_ATTEMPTS;
      await authSecurityRepository.incrementOtpAttempts(otpRecord.id, nextAttempts, { invalidate: exceeded });

      if (exceeded) {
        return next(new AppError('Maximum verification attempts exceeded. Please request a new code.', 429));
      }

      const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
      return next(
        new AppError(`Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`, 400)
      );
    }

    await authSecurityRepository.markOtpUsed(otpRecord.id);
    clearOtpChallengeCookie(req, res);

    const updatedAdmin = await adminRepository.updateById(admin.id, {
      lastLoginAt: new Date().toISOString()
    });

    if (!updatedAdmin?.isActive || updatedAdmin.tokenVersion !== admin.tokenVersion) {
      throw new AppError('Session expired. Please sign in again.', 401);
    }
    const csrfToken = issueSessionCookies(req, res, updatedAdmin);

    const meta = getClientMetadata(req);
    emailService
      .sendLoginAlertEmail({
        adminName: (updatedAdmin || admin).name,
        loginDate: meta.loginDate,
        loginTime: meta.loginTime,
        browser: meta.browser,
        ipAddress: meta.ipAddress
      })
      .catch(() => {});

    return res.json({
      success: true,
      csrfToken,
      admin: formatAdminResponse(updatedAdmin || admin)
    });
  } catch (err) {
    return next(err);
  }
};

export const resendOtp = async (req, res, next) => {
  try {
    const admin = await verifyOtpChallengeAdmin(req);

    const latest = await authSecurityRepository.findLatestOtpForCooldown(admin.id);
    if (latest?.created_at) {
      const elapsedSeconds = Math.floor((Date.now() - new Date(latest.created_at).getTime()) / 1000);
      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        const retryAfter = OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds;
        return res.status(429).json({
          success: false,
          retryAfter,
          message: `Please wait ${retryAfter} seconds before requesting a new verification code.`
        });
      }
    }

    await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);

    const otp = generateSecureOtp();
    const otpHash = hashOtp(admin.id, otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

    await authSecurityRepository.createOtp({
      adminId: admin.id,
      otpHash,
      expiresAt
    });

    const emailResult = await emailService.sendAdminOtpEmail({
      otp,
      expiryMinutes: OTP_EXPIRY_MINUTES,
      adminName: admin.name
    });

    if (!emailResult.success) {
      await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);
      return next(new AppError('Unable to resend verification code email. Please try again later.', 503));
    }

    const csrfToken = issueOtpChallengeCookies(req, res, admin);

    return res.json({
      success: true,
      csrfToken,
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
      message: 'A new 6-digit verification code has been sent.'
    });
  } catch (err) {
    return next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const genericMessage = 'If an administrator account with that email exists, a password reset link has been sent.';

    const admin = await adminRepository.findByEmail(email);
    if (!admin || !admin.isActive || !['admin', 'super_admin'].includes(admin.role)) {
      return res.json({
        success: true,
        message: genericMessage
      });
    }

    await authSecurityRepository.invalidateActiveResetsForAdmin(admin.id);
    authSecurityRepository.cleanupExpiredResets().catch(() => {});

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_EXPIRY_MS).toISOString();

    await authSecurityRepository.createPasswordReset({
      adminId: admin.id,
      tokenHash,
      expiresAt
    });

    const { adminUrl, clientUrl } = getEnvConfig();
    const resetBase = adminUrl ? `${adminUrl}/reset-password` : `${clientUrl}/admin/reset-password`;
    const resetUrl = `${resetBase}?token=${encodeURIComponent(rawToken)}`;

    const emailResult = await emailService.sendPasswordResetEmail({
      resetUrl,
      expiryMinutes: RESET_EXPIRY_MINUTES,
      adminName: admin.name
    });

    if (!emailResult.success) {
      await authSecurityRepository.invalidateActiveResetsForAdmin(admin.id);
      // Keep the response identical for known and unknown accounts.
      return res.json({ success: true, message: genericMessage });
    }

    return res.json({
      success: true,
      message: genericMessage
    });
  } catch (err) {
    return next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const rawToken = String(req.body.token || '').trim();
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (newPassword !== confirmPassword) {
      return next(new AppError('Passwords do not match.', 400));
    }

    const tokenHash = hashResetToken(rawToken);
    const resetRecord = await authSecurityRepository.findValidPasswordResetByHash(tokenHash);

    if (!resetRecord) {
      return next(new AppError('Invalid or expired password reset link. Please request a new one.', 400));
    }

    const admin = await adminRepository.findById(resetRecord.admin_id, { includePassword: true });
    if (!admin || !admin.isActive) {
      return next(new AppError('Invalid or expired password reset link.', 400));
    }

    await authSecurityRepository.markPasswordResetUsed(resetRecord.id);
    await adminRepository.updateById(admin.id, {
      password: newPassword,
      tokenVersion: admin.tokenVersion + 1
    });

    await authSecurityRepository.invalidateActiveResetsForAdmin(admin.id);
    await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);

    clearSessionCookies(req, res);

    emailService
      .sendPasswordChangedEmail({
        adminName: admin.name,
        changedAt: new Date()
      })
      .catch(() => {});

    return res.json({
      success: true,
      message: 'Password has been reset successfully. Please sign in with your new password.'
    });
  } catch (err) {
    return next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    if (req.admin) {
      await adminRepository.incrementTokenVersion(req.admin.id);
    }
    clearSessionCookies(req, res);
    return res.json({
      success: true,
      message: 'Signed out successfully.'
    });
  } catch (err) {
    return next(err);
  }
};

export const getMe = async (req, res) => {
  let csrfToken = req.cookies?.[CSRF_COOKIE_NAME];
  if (!csrfToken) {
    csrfToken = crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      ...getCookieBaseOptions(req),
      httpOnly: false,
      maxAge: COOKIE_MAX_AGE_MS
    });
  }

  return res.json({
    success: true,
    csrfToken,
    admin: formatAdminResponse(req.admin)
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const admin = await adminRepository.findById(req.admin.id);
    if (!admin) {
      return next(new AppError('Admin account not found.', 404));
    }

    const updates = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      updates.name = req.body.name.trim().slice(0, 120);
    }
    if (typeof req.body.email === 'string' && req.body.email.trim()) {
      const nextEmail = req.body.email.toLowerCase().trim();
      if (nextEmail !== admin.email) {
        const taken = await adminRepository.isEmailTaken(nextEmail, admin.id);
        if (taken) {
          return next(new AppError('Email address is already in use.', 409));
        }
        updates.email = nextEmail;
      }
    }

    const updated = Object.keys(updates).length > 0
      ? await adminRepository.updateById(admin.id, updates)
      : admin;

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      admin: formatAdminResponse(updated)
    });
  } catch (err) {
    return next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    const admin = await adminRepository.findById(req.admin.id, { includePassword: true });
    if (!admin) {
      return next(new AppError('Admin account not found.', 404));
    }

    const isMatch = await verifyAdminPassword(currentPassword, admin.password);
    if (!isMatch) {
      return next(new AppError('Current password is incorrect.', 400));
    }

    const updated = await adminRepository.updateById(admin.id, {
      password: newPassword,
      tokenVersion: admin.tokenVersion + 1
    });

    await authSecurityRepository.invalidateActiveResetsForAdmin(admin.id);
    await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);
    const csrfToken = issueSessionCookies(req, res, updated);

    emailService
      .sendPasswordChangedEmail({
        adminName: admin.name,
        changedAt: new Date()
      })
      .catch(() => {});

    return res.json({
      success: true,
      message: 'Password updated successfully.',
      csrfToken
    });
  } catch (err) {
    return next(err);
  }
};
