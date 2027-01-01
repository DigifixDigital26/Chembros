import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';

import { getEnvConfig } from './config/env.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { attachCookies, sanitizeInputs } from './middleware/securityMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import AppError from './utils/AppError.js';

import { publicationRoutes } from './routes/publicationRoutes.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import adminProductRoutes from './routes/adminProductRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import adminCategoryRoutes from './routes/adminCategoryRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import inquiryRoutes from './routes/inquiryRoutes.js';
import adminInquiryRoutes from './routes/adminInquiryRoutes.js';
import { storagePaths } from './services/storageService.js';
import { sitemapHandler } from './services/sitemapService.js';
import productRepository from './repositories/productRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '..', 'client', 'dist');

export const createApp = () => {
  const env = getEnvConfig();
  const app = express();

  app.set('trust proxy', 1);

  const { uploadsRoot: uploadsDir, privateUploadsRoot: privateUploadsDir } = storagePaths();
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(privateUploadsDir, { recursive: true });

  app.disable('x-powered-by');

  const connectSrc = ["'self'", ...env.allowedOrigins];

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc,
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"]
        }
      }
    })
  );

  app.use('/api', (req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Only the admin site may make credentialed requests to privileged endpoints.
  app.use(['/api/admin', '/api/auth'], (req, res, next) => {
    const { origin, referer } = req.headers;
    const source = origin || (referer && URL.canParse(referer) && new URL(referer).origin);
    if ((source && !env.adminOrigins.includes(source)) ||
        (env.isProd && !source && !['GET', 'HEAD', 'OPTIONS'].includes(req.method))) {
      return next(new AppError('Forbidden origin.', 403));
    }
    return next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError('CORS policy: origin not allowed.', 403));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token']
    })
  );

  app.use('/api', (req, res, next) => req.path === '/health' ? next() : apiLimiter(req, res, next));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb', parameterLimit: 100 }));
  app.use(attachCookies);
  app.use(sanitizeInputs);

  // Public product/category uploads only (inquiry attachments live in privateUploadsDir).
  app.use(
    '/uploads',
    async (req, res, next) => {
      // Static serving must not bypass document approval or expose legacy attachments.
      const image = /^\/(categories|products\/images)\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(req.path);
      const document = /^\/products\/documents\/[\w.-]+\.pdf$/.test(req.path);
      if (!image && !document) return next(new AppError('Access denied.', 403));
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      if (document) {
        res.setHeader('Cache-Control', 'private, no-store');
        try {
          if (!await productRepository.isPublicDocument('/uploads' + req.path)) {
            return next(new AppError('Document unavailable.', 404));
          }
        } catch (err) { return next(err); }
        res.attachment(path.basename(req.path));
      }
      return next();
    },
    express.static(uploadsDir, { dotfiles: 'deny', index: false, maxAge: '7d', redirect: false })
  );

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      status: 'ok',
      service: 'chembros-pharma-api',
      timestamp: new Date().toISOString()
    });
  });

  app.get('/sitemap.xml', apiLimiter, sitemapHandler(env.publicSiteUrl));

  app.use('/api/publications', publicationRoutes());
  app.use('/api/admin/publications', publicationRoutes(true));
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/admin/products', adminProductRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/admin/categories', adminCategoryRoutes);
  app.use('/api/admin/inventory', inventoryRoutes);
  app.use('/api/inquiries', inquiryRoutes);
  app.use('/api/admin/inquiries', adminInquiryRoutes);

  // Optional legacy SPA serving when explicitly requested via SERVE_CLIENT_DIST=true
  const indexHtmlPath = path.join(clientDistDir, 'spa.html');
  if (process.env.SERVE_CLIENT_DIST === 'true' && fs.existsSync(indexHtmlPath)) {
    app.use(
      express.static(clientDistDir, {
        index: 'index.html',
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        }
      })
    );
    app.get('*', (req, res, next) => {
      if (/^\/(api|uploads)(\/|$)/i.test(req.path)) {
        return next();
      }
      if (req.path.startsWith('/admin')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      return res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
