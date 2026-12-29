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
  const parsed = new URL(trimmed);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`Invalid ${label} protocol: ${trimmed}`);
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

  const rawClientUrls = String(
    process.env.CLIENT_URL ||
      process.env.FRONTEND_URL ||
      (isProd ? 'https://chembros-2.onrender.com' : 'http://localhost:5173')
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

  if (isProd && allowedOrigins.length === 0) {
    throw new Error('Environment error: CLIENT_URL is required in production.');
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
  if (!['http:', 'https:'].includes(parsedSupabaseUrl.protocol)) {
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

  cachedConfig = {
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
