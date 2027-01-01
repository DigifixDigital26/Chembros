const PLACEHOLDER_SECRETS = new Set([
  'replace-with-a-strong-random-secret-at-least-32-chars',
  'replace-with-a-strong-random-64-char-secret',
  'chembros-local-dev-jwt-secret-change-in-production-9f8e7d6c',
  'test-jwt-secret-key',
  'changeme',
  'secret'
]);

const normalizeOrigin = (rawUrl, label = 'URL') => {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!URL.canParse(trimmed)) throw new Error('Invalid origin for ' + label);
  const parsed = new URL(trimmed);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password ||
      parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.hostname.includes('*')) {
    throw new Error('Expected an HTTP(S) origin for ' + label);
  }
  return parsed.origin;
};

const parseOriginList = (rawValue, label = 'URL') =>
  String(rawValue || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean)
    .map((u) => normalizeOrigin(u, label));

let cachedConfig = null;

export const validateEnv = ({ forceReload = false } = {}) => {
  if (cachedConfig && !forceReload) {
    return cachedConfig;
  }

  const isRender = process.env.RENDER === 'true';
  if (isRender && process.env.NODE_ENV && process.env.NODE_ENV !== 'production') {
    throw new Error('Environment error: Render requires NODE_ENV=production.');
  }
  const nodeEnv = ['development', 'production', 'test'].includes(process.env.NODE_ENV)
    ? process.env.NODE_ENV
    : (isRender ? 'production' : 'development');
  const isProd = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';

  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Environment error: PORT must be an integer between 1 and 65535.');
  }

  const jwtSecret = String(process.env.JWT_SECRET || '').trim();
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('Environment error: JWT_SECRET must be at least 32 characters long.');
  }
  if (isProd && PLACEHOLDER_SECRETS.has(jwtSecret)) {
    throw new Error('Environment error: Production JWT_SECRET must not use a placeholder secret.');
  }

  const jwtExpiresIn = String(process.env.JWT_EXPIRES_IN || '1d').trim();

  if (!/^[1-9]\d*\s*(s|m|h|d|w|seconds?|minutes?|hours?|days?|weeks?)$/i.test(jwtExpiresIn)) {
    throw new Error('Environment error: JWT_EXPIRES_IN must be a positive duration with units, such as 1d.');
  }

  const rawClientUrls = String(
    process.env.CLIENT_URL ||
      process.env.FRONTEND_URL ||
      (isProd ? '' : 'http://localhost:5173')
  ).trim();
  const parsedClientOrigins = parseOriginList(rawClientUrls, 'CLIENT_URL');

  const rawAdminUrls = String(process.env.ADMIN_URL || '').trim();
  const parsedAdminOrigins = parseOriginList(rawAdminUrls, 'ADMIN_URL');

  const rawCorsOrigins = String(process.env.CORS_ORIGINS || '').trim();
  const parsedCorsOrigins = parseOriginList(rawCorsOrigins, 'CORS_ORIGINS');

  const parsedOrigins = [...parsedClientOrigins, ...parsedAdminOrigins, ...parsedCorsOrigins];

  if (!isProd && !isTest) {
    for (const devOrigin of [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174'
    ]) {
      if (!parsedOrigins.includes(devOrigin)) {
        parsedOrigins.push(devOrigin);
      }
    }
  }

  const allowedOrigins = Array.from(new Set(parsedOrigins));

  if (isProd && !parsedClientOrigins.length) {
    throw new Error('Environment error: CLIENT_URL is required in production.');
  }

  const defaultSite = 'https://www.chembrospharma.com';
  const configuredSite = normalizeOrigin(process.env.PUBLIC_SITE_URL || defaultSite, 'PUBLIC_SITE_URL');
  // Local sitemap previews must never advertise the Vite development origin.
  const publicSiteUrl = !isProd && /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/i.test(new URL(configuredSite).hostname)
    ? defaultSite : configuredSite;
  if (isProd) {
    if (!parsedAdminOrigins.length) throw new Error('Environment error: ADMIN_URL is required in production.');
    for (const origin of [...allowedOrigins, publicSiteUrl]) {
      const url = new URL(origin);
      if (url.protocol !== 'https:' || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/i.test(url.hostname)) {
        throw new Error('Environment error: use public HTTPS origins in production.');
      }
    }
    if (!parsedClientOrigins.includes(publicSiteUrl)) {
      throw new Error('Environment error: CLIENT_URL must include PUBLIC_SITE_URL.');
    }
  }

  const lowStockThreshold = Number(process.env.LOW_STOCK_THRESHOLD ?? 5);
  if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
    throw new Error('Environment error: LOW_STOCK_THRESHOLD must be a non-negative integer.');
  }

  const supabaseUrl = String(process.env.SUPABASE_URL || '').trim();
  if (!supabaseUrl) {
    throw new Error('Environment error: SUPABASE_URL is required.');
  }
  let parsedSupabaseUrl;
  try {
    parsedSupabaseUrl = new URL(supabaseUrl);
  } catch {
    throw new Error('Environment error: SUPABASE_URL must be a valid URL.');
  }
  if (!['http:', 'https:'].includes(parsedSupabaseUrl.protocol) || (isProd && parsedSupabaseUrl.protocol !== 'https:')) {
    throw new Error('Environment error: SUPABASE_URL must use http or https.');
  }

  const supabaseSecretKey = String(process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!supabaseSecretKey) {
    throw new Error('Environment error: SUPABASE_SECRET_KEY is required.');
  }

  const adminEmail = String(process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const resendApiKey = String(process.env.RESEND_API_KEY || '').trim();
  const emailFrom = String(process.env.EMAIL_FROM || '').trim();
  const clientUrl = parsedClientOrigins[0] || allowedOrigins[0] || 'http://localhost:5173';
  const adminUrl = parsedAdminOrigins[0] || '';
  const cookieDomain = String(process.env.COOKIE_DOMAIN || '').trim();

  if (isProd && (!adminEmail || !resendApiKey || !emailFrom)) {
    throw new Error('Environment error: ADMIN_EMAIL, RESEND_API_KEY and EMAIL_FROM are required for OTP delivery.');
  }
  if (isProd && cookieDomain && (!/^[a-z0-9.-]+$/i.test(cookieDomain) || /^\.?onrender\.com$/i.test(cookieDomain))) {
    throw new Error('Environment error: invalid COOKIE_DOMAIN. Leave blank for host-only cookies.');
  }

  cachedConfig = {
    publicSiteUrl,
    adminOrigins: parsedAdminOrigins.length ? parsedAdminOrigins : allowedOrigins,
    nodeEnv,
    isProd,
    isTest,
    port,
    jwtSecret,
    jwtExpiresIn,
    allowedOrigins,
    clientUrl,
    adminUrl,
    cookieDomain,
    lowStockThreshold,
    supabaseUrl,
    supabaseSecretKey,
    adminEmail,
    resendApiKey,
    emailFrom
  };

  return cachedConfig;
};

export const getEnvConfig = () => validateEnv();
