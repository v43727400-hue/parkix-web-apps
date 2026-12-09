/**
 * Indonesian license plate validation.
 *
 * New primary format: XX XXXX XX
 *   - Prefix: any two-letter Indonesian registration region (BK, AA, BP, ...)
 *   - Middle: 1 to 4 numeric digits
 *   - Suffix: exactly two alphabetic characters
 *
 * Spaces are optional during validation, and the display value is normalized
 * to uppercase with single spaces.
 */

export const PLATE_FORMAT_LABEL = 'XX XXXX XX';
export const PLATE_FORMAT_HELP = '2-letter region · 1–4 digits · 2-letter suffix';
export const PLATE_REGION_NAME = 'Indonesia';
export const PLATE_REGEX_SOURCE = '^[A-Z]{2}\\s?\\d{1,4}\\s?[A-Z]{2}$';
export const PLATE_REGEX = /^[A-Z]{2}\s?\d{1,4}\s?[A-Z]{2}$/;

/** Strip separators and force uppercase. */
export function compactPlate(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Normalize a complete plate into `XX 1234 XX`.
 * Invalid/incomplete values keep their typed spacing so error feedback stays clear.
 */
export function normalizePlate(value = '') {
  const raw = compactPlate(value);
  const match = raw.match(/^([A-Z]{2})(\d{1,4})([A-Z]{2})$/);
  if (match) return `${match[1]} ${match[2]} ${match[3]}`;
  return String(value).toUpperCase().trim().replace(/\s+/g, ' ');
}

/**
 * Formats a plate for progressive typing without truncating meaningful characters.
 * Accepts region letters first, then 1–4 digits, then the two-letter suffix.
 */
export function formatPlateInput(value = '') {
  const raw = compactPlate(value).slice(0, 8);
  if (!raw) return '';
  if (raw.length <= 2) return raw;

  const prefix = raw.slice(0, 2);
  const rest = raw.slice(2);
  const firstLetter = rest.search(/[A-Z]/);
  const digitPart = (firstLetter === -1 ? rest : rest.slice(0, firstLetter))
    .replace(/\D/g, '')
    .slice(0, 4);
  const suffixPart = (firstLetter === -1 ? '' : rest.slice(firstLetter))
    .replace(/[^A-Z]/g, '')
    .slice(0, 2);

  return [prefix, digitPart, suffixPart].filter(Boolean).join(' ');
}

/**
 * Validate a plate against the flexible Indonesian prototype format.
 * @returns {{valid: boolean, normalized: string, error: string|null, code: string|null}}
 */
export function validatePlate(value = '') {
  const normalized = normalizePlate(value);
  const raw = compactPlate(value);

  if (!raw) {
    return {
      valid: false,
      normalized,
      error: 'License plate is required.',
      code: 'REQUIRED',
    };
  }

  if (raw.length < 5 || raw.length > 8) {
    return {
      valid: false,
      normalized,
      error: 'Use a 2-letter region, 1–4 digits and a 2-letter suffix (XX XXXX XX).',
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
      error: 'The middle group must contain 1–4 numeric digits.',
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
    return {
      valid: false,
      normalized,
      error: 'Plate does not match the XX XXXX XX format.',
      code: 'INVALID_FORMAT',
    };
  }

  return { valid: true, normalized, error: null, code: null };
}

export function isValidPlate(value) {
  return validatePlate(value).valid;
}

/** Confidence threshold helper shared by ALPR UI and settings. */
export function confidenceTier(confidence = 0, threshold = 85) {
  if (confidence >= 95) return { label: 'Excellent', tone: 'green' };
  if (confidence >= threshold) return { label: 'Good', tone: 'green' };
  if (confidence >= 70) return { label: 'Low confidence', tone: 'amber' };
  return { label: 'Very low', tone: 'red' };
}
