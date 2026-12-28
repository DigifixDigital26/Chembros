import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';

import { getEnvConfig } from './config/env.js';
import { checkDatabaseHealth } from './config/db.js';
import { uploadsRoot, privateUploadsRoot } from './services/storageService.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { attachCookies, sanitizeInputs } from './middleware/securityMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import AppError from './utils/AppError.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import adminProductRoutes from './routes/adminProductRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import adminCategoryRoutes from './routes/adminCategoryRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import inquiryRoutes from './routes/inquiryRoutes.js';
import adminInquiryRoutes from './routes/adminInquiryRoutes.js';
import productRepository from './repositories/productRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = uploadsRoot;
const privateUploadsDir = privateUploadsRoot;
const clientDistDir = path.resolve(__dirname, '..', 'client', 'dist');

export const createApp = () => {
  const env = getEnvConfig();
  const app = express();

  app.set('trust proxy', 1);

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
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Authorization', 'Accept'],
      optionsSuccessStatus: 204
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(attachCookies);
  app.use(sanitizeInputs);

  // Public product/category uploads only (inquiry attachments live in privateUploadsDir).
  app.use(
    '/uploads',
    (req, res, next) => {
      if (req.path.startsWith('/inquiries')) {
        return next(new AppError('Access denied.', 403));
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      if (req.path.toLowerCase().endsWith('.pdf')) {
        const filename = path.basename(req.path).replace(/[^a-zA-Z0-9._-]/g, '_');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      }
      return next();
    },
    express.static(uploadsDir, { dotfiles: 'deny', index: false, maxAge: '7d' })
  );

  app.use('/api', (req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', async (req, res) => {
    const database = await checkDatabaseHealth();
    res.json({
      success: true,
      status: 'ok',
      service: 'chembros-pharma-api',
      database,
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/health/db', async (req, res) => {
    const database = await checkDatabaseHealth();
    res.status(database.connected ? 200 : 503).json({
      success: database.connected,
      status: database.connected ? 'ok' : 'error',
      service: 'chembros-pharma-api',
      database,
      timestamp: new Date().toISOString()
    });
  });

  app.get('/sitemap.xml', async (req, res) => {
    const siteBase = String(process.env.PUBLIC_SITE_URL || env.allowedOrigins[0] || 'https://chembrospharma.com')
      .trim()
      .replace(/\/+$/, '');
    const staticPaths = [
      { path: '/', priority: '1.0' },
      { path: '/products', priority: '0.9' },
      { path: '/about', priority: '0.8' },
      { path: '/services', priority: '0.8' },
      { path: '/divisions/api-intermediates', priority: '0.8' },
      { path: '/divisions/custom-synthesis', priority: '0.8' },
      { path: '/divisions/impurity-synthesis', priority: '0.8' },
      { path: '/divisions/fluorescent-dyes', priority: '0.8' },
      { path: '/divisions/specialty-fine-chemicals', priority: '0.8' },
      { path: '/quality', priority: '0.8' },
      { path: '/research-development', priority: '0.7' },
      { path: '/request-quote', priority: '0.9' },
      { path: '/contact', priority: '0.7' },
      { path: '/privacy-policy', priority: '0.6' },
      { path: '/terms', priority: '0.5' }
    ];

    let publishedProducts = [];
    try {
      publishedProducts = await productRepository.findPublishedForSitemap();
    } catch {
      publishedProducts = [];
    }

    const xmlEscape = (str) =>
      String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const urls = staticPaths.map(
      (item) => `  <url><loc>${xmlEscape(`${siteBase}${item.path}`)}</loc><priority>${item.priority}</priority></url>`
    );

    for (const prod of publishedProducts) {
      if (!prod.slug) continue;
      const lastmod = prod.updatedAt ? `<lastmod>${new Date(prod.updatedAt).toISOString().split('T')[0]}</lastmod>` : '';
      urls.push(
        `  <url><loc>${xmlEscape(`${siteBase}/products/${encodeURIComponent(prod.slug)}`)}</loc>${lastmod}<priority>0.8</priority></url>`
      );
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(xml);
  });

  app.use('/api', apiLimiter);

  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/admin/products', adminProductRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/admin/categories', adminCategoryRoutes);
  app.use('/api/admin/inventory', inventoryRoutes);
  app.use('/api/inquiries', inquiryRoutes);
  app.use('/api/admin/inquiries', adminInquiryRoutes);

  // Serve compiled SPA in production
  const indexHtmlPath = path.join(clientDistDir, 'index.html');
  if (fs.existsSync(indexHtmlPath) && (env.isProd || process.env.SERVE_CLIENT_DIST === 'true')) {
    app.use(
      express.static(clientDistDir, {
        index: false,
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
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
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
