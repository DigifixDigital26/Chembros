import AppError from './AppError.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const POSITIVE_INT_REGEX = /^[1-9]\d{0,18}$/;

export const isValidUuid = (val) => typeof val === 'string' && UUID_REGEX.test(val.trim());

/**
 * Validates CAS Registry Number format (2-7 digits - 2 digits - 1 check digit)
 * and verifies the official CAS checksum algorithm.
 */
export const validateCasNumber = (raw) => {
  const value = String(raw ?? '').trim();
  if (!value) {
    return { valid: true, value: '' };
  }
  const match = /^(\d{2,7})-(\d{2})-(\d)$/.exec(value);
  if (!match) {
    return {
      valid: false,
      value,
      message: 'CAS number must follow the format XXXXXXX-XX-X (e.g., 366789-02-8).'
    };
  }
  const digits = `${match[1]}${match[2]}`;
  const checkDigit = Number(match[3]);
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    const digit = Number(digits[digits.length - 1 - i]);
    sum += digit * (i + 1);
  }
  if (sum % 10 !== checkDigit) {
    return {
      valid: false,
      value,
      message: 'Invalid CAS number checksum. Please verify the check digit.'
    };
  }
  return { valid: true, value };
};

/**
 * Validates chemical molecular formula syntax (e.g., C19H18ClN3O5S, C6H12O6·H2O).
 */
export const validateMolecularFormula = (raw) => {
  const value = String(raw ?? '').trim();
  if (!value) {
    return { valid: true, value: '' };
  }
  if (value.length > 120) {
    return {
      valid: false,
      value,
      message: 'Molecular formula cannot exceed 120 characters.'
    };
  }
  // Allow standard chemical element tokens, counts, parentheses/brackets, hydrate dots, and charge +/-
  const parts = value.split(/[·.]/);
  const partRegex = /^(\d*)([A-Z][a-z]?\d*|\([A-Za-z0-9]+\)\d*|\[[A-Za-z0-9+\-]+\]\d*)+([+\-]\d*)?$/;
  const hasElement = /[A-Z][a-z]?/.test(value);
  const allValid = parts.every((part) => part.length > 0 && partRegex.test(part));
  if (!hasElement || !allValid) {
    return {
      valid: false,
      value,
      message: 'Molecular formula must use valid chemical notation (e.g., C19H18ClN3O5S).'
    };
  }
  return { valid: true, value };
};

export const isValidRecordId = (val) => {
  if (typeof val === 'number') {
    return Number.isSafeInteger(val) && val > 0;
  }
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return POSITIVE_INT_REGEX.test(trimmed) || UUID_REGEX.test(trimmed);
};

export const normalizeRecordId = (val) => {
  if (typeof val === 'number') return val;
  const trimmed = String(val || '').trim();
  if (POSITIVE_INT_REGEX.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed;
};

/**
 * Escapes characters that are special in PostgreSQL ILIKE and PostgREST .or() filter strings.
 */
export const sanitizeSearchTerm = (raw) => {
  const trimmed = String(raw || '').trim().slice(0, 120);
  if (!trimmed) return '';
  return trimmed
    .replace(/[%_\\]/g, (ch) => `\\${ch}`)
    .replace(/[(),]/g, ' ')
    .trim();
};

export const mapSupabaseError = (error, fallbackMessage = 'Database operation failed.') => {
  if (!error) return null;
  if (error.code === '23505') {
    const details = String(error.details || error.message || '').toLowerCase();
    if (details.includes('sku')) {
      return new AppError('A product with this SKU already exists.', 409);
    }
    if (details.includes('slug')) {
      return new AppError('A record with this slug already exists.', 409);
    }
    if (details.includes('email')) {
      return new AppError('Email address is already in use.', 409);
    }
    return new AppError('A record with this unique value already exists.', 409);
  }
  if (error.code === '23503') {
    return new AppError('Referenced record does not exist or cannot be removed while referenced.', 400);
  }
  if (error.code === '22P02') {
    return new AppError('Invalid identifier supplied.', 400);
  }
  if (process.env.NODE_ENV !== 'test') {
    console.error('Supabase error:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint
    });
  }
  return new AppError(fallbackMessage, 500);
};
