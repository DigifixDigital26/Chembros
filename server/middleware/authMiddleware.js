import jwt from 'jsonwebtoken';
import adminRepository from '../repositories/adminRepository.js';
import AppError from '../utils/AppError.js';
import { getEnvConfig } from '../config/env.js';
import { verifyCsrfProtection } from './securityMiddleware.js';

export const ADMIN_COOKIE_NAME = 'chembros_admin_jwt';
export const CSRF_COOKIE_NAME = 'chembros_csrf_token';
export const JWT_ISSUER = 'chembros-pharma-api';
export const JWT_AUDIENCE = 'chembros-pharma-admin';

export const protectAdmin = async (req, res, next) => {
  try {
    const token = req.cookies?.[ADMIN_COOKIE_NAME] || '';
    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }

    const { jwtSecret } = getEnvConfig();
    const decoded = jwt.verify(token, jwtSecret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });

    const admin = await adminRepository.findById(decoded.id);
    if (!admin || !admin.isActive) {
      return next(new AppError('Account no longer active or not found.', 401));
    }

    if (decoded.tokenVersion !== admin.tokenVersion) {
      return next(new AppError('Session has expired. Please sign in again.', 401));
    }

    if (!['admin', 'super_admin'].includes(admin.role)) {
      return next(new AppError('Administrator privileges required.', 403));
    }

    req.admin = admin;
    return verifyCsrfProtection(req, res, next);
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return next(new AppError('Invalid or expired authentication token.', 401));
    }
    return next(err);
  }
};
