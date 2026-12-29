export const validateCasNumber = (raw) => {
  const value = String(raw ?? '').trim();
  if (!value) return { valid: true, value: '' };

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

export const validateMolecularFormula = (raw) => {
  const value = String(raw ?? '').trim();
  if (!value) return { valid: true, value: '' };

  if (value.length > 120) {
    return {
      valid: false,
      value,
      message: 'Molecular formula cannot exceed 120 characters.'
    };
  }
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
