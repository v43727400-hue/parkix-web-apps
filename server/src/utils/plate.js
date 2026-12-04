/** Indonesian plate validation — must stay aligned with src/utils/plateValidator.js */
export const PLATE_REGEX = /^BP\s?\d{4}\s?[A-Z]{2}$/;

export function compactPlate(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizePlate(value = '') {
  const raw = compactPlate(value);
  if (!raw) return '';
  if (!raw.startsWith('BP')) return String(value).toUpperCase().trim().replace(/\s+/g, ' ');
  if (raw.length <= 2) return raw;
  if (raw.length <= 6) return `${raw.slice(0, 2)} ${raw.slice(2)}`;
  return `${raw.slice(0, 2)} ${raw.slice(2, 6)} ${raw.slice(6, 8)}`;
}

export function validatePlate(value = '') {
  const normalized = normalizePlate(value);
  if (!compactPlate(value)) {
    return { valid: false, normalized, error: 'License plate is required.', code: 'REQUIRED' };
  }
  if (!compactPlate(value).startsWith('BP')) {
    return { valid: false, normalized, error: 'Regional prefix must be BP (Kepulauan Riau).', code: 'INVALID_REGION' };
  }
  if (!PLATE_REGEX.test(normalized)) {
    return { valid: false, normalized, error: 'Plate must match BP XXXX XX.', code: 'INVALID_FORMAT' };
  }
  return { valid: true, normalized, error: null, code: null };
}
