import express from 'express';
import { body } from 'express-validator';
import {
  login,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  logout,
  getMe,
  updateProfile,
  changePassword
} from '../controllers/authController.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import {
  authLimiter,
  otpVerifyLimiter,
  otpRequestLimiter,
  passwordResetLimiter
} from '../middleware/rateLimitMiddleware.js';
import { verifyCsrfProtection } from '../middleware/securityMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

const strongPasswordRule = (fieldName = 'password') =>
  body(fieldName)
    .isString()
    .isLength({ min: 10, max: 72 })
    .withMessage('Password must be between 10 and 72 characters long.')
    .bail().custom((value) => Buffer.byteLength(value) <= 72).withMessage('Password must not exceed 72 bytes.')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter.')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter.')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one digit.')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must contain at least one special character.');

router.post(
  '/login',
  authLimiter,
  [
    body('email').isString().trim().isEmail().withMessage('Valid email is required.'),
    body('password').isString().notEmpty().isLength({ max: 72 }).withMessage('Password is required.')
  ],
  validateRequest,
  login
);

router.post(
  '/verify-otp',
  otpVerifyLimiter,
  verifyCsrfProtection,
  [
    body('otp')
      .isString()
      .trim()
      .matches(/^\d{6}$/)
      .withMessage('A valid 6-digit verification code is required.')
  ],
  validateRequest,
  verifyOtp
);

router.post(
  '/resend-otp',
  otpRequestLimiter,
  verifyCsrfProtection,
  resendOtp
);

router.post(
  '/forgot-password',
  passwordResetLimiter,
  [body('email').isString().trim().isEmail().withMessage('Valid email address is required.')],
  validateRequest,
  forgotPassword
);

router.post(
  '/reset-password',
  passwordResetLimiter,
  [
    body('token').isString().trim().notEmpty().isLength({ max: 256 }).withMessage('Reset token is required.'),
    strongPasswordRule('newPassword'),
    body('confirmPassword').isString().notEmpty().withMessage('Password confirmation is required.')
  ],
  validateRequest,
  resetPassword
);

router.post('/logout', protectAdmin, logout);
router.get('/me', protectAdmin, getMe);

router.put(
  '/profile',
  protectAdmin,
  [
    body('name').optional().isString().trim().isLength({ min: 1, max: 120 }).withMessage('Name must be between 1 and 120 characters.'),
    body('email').optional().isString().trim().isEmail().withMessage('Valid email is required.')
  ],
  validateRequest,
  updateProfile
);

router.put(
  '/change-password',
  protectAdmin,
  [
    body('currentPassword').isString().notEmpty().isLength({ max: 72 }).withMessage('Current password is required.'),
    strongPasswordRule('newPassword')
  ],
  validateRequest,
  changePassword
);

export default router;
