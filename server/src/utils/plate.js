/** Indonesian plate validation — must stay aligned with src/utils/plateValidator.js */
export const PLATE_REGEX = /^[A-Z]{2}\s?\d{1,4}\s?[A-Z]{2}$/;

export function compactPlate(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizePlate(value = '') {
  const raw = compactPlate(value);
  const match = raw.match(/^([A-Z]{2})(\d{1,4})([A-Z]{2})$/);
  if (match) return `${match[1]} ${match[2]} ${match[3]}`;
  return String(value).toUpperCase().trim().replace(/\s+/g, ' ');
}

export function validatePlate(value = '') {
  const normalized = normalizePlate(value);
  const raw = compactPlate(value);

  if (!raw) {
    return { valid: false, normalized, error: 'License plate is required.', code: 'REQUIRED' };
  }
  if (raw.length < 5 || raw.length > 8) {
    return {
      valid: false,
      normalized,
      error: 'Use a 2-letter region, 1-4 digits and a 2-letter suffix (XX XXXX XX).',
      code: 'INVALID_LENGTH',
    };
  }

  const region = raw.slice(0, 2);
  const number = raw.slice(2, -2);
  const suffix = raw.slice(-2);

  if (!/^[A-Z]{2}$/.test(region)) {
    return {
      valid: false,
      normalized,
      error: 'The region code must be exactly two letters (e.g. BK, AA, BP).',
      code: 'INVALID_REGION',
    };
  }
  if (!/^\d{1,4}$/.test(number)) {
    return {
      valid: false,
      normalized,
      error: 'The middle group must contain 1-4 numeric digits.',
      code: 'INVALID_NUMBER',
    };
  }
  if (!/^[A-Z]{2}$/.test(suffix)) {
    return {
      valid: false,
      normalized,
      error: 'The final two characters must be alphabetic.',
      code: 'INVALID_SUFFIX',
    };
  }
  if (!PLATE_REGEX.test(normalized)) {
    return { valid: false, normalized, error: 'Plate must match XX XXXX XX.', code: 'INVALID_FORMAT' };
  }

  return { valid: true, normalized, error: null, code: null };
}
