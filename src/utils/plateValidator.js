/**
 * Indonesian license plate validation — prototype rules.
 * Primary format: BP XXXX XX (Kepulauan Riau)
 *   - Prefix: BP (region code)
 *   - 4 numeric digits
 *   - 2 alphabetic characters
 * Spaces are optional during validation, and the display value is normalized.
 */

export const PLATE_FORMAT_LABEL = 'BP XXXX XX';
export const PLATE_REGION = 'BP';
export const PLATE_REGION_NAME = 'Kepulauan Riau';
export const PLATE_REGEX_SOURCE = '^BP\\s?\\d{4}\\s?[A-Z]{2}$';
export const PLATE_REGEX = /^BP\s?\d{4}\s?[A-Z]{2}$/;

/** Strip separators and force uppercase. */
export function compactPlate(value = '') {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Normalize any plate input into the canonical `BP 1234 AB` display format when possible. */
export function normalizePlate(value = '') {
  const raw = compactPlate(value);
  if (!raw) return '';
  // Only reshape plates that claim the BP region; leave other inputs intact for clear errors.
  if (!raw.startsWith('BP')) {
    return String(value).toUpperCase().trim().replace(/\s+/g, ' ');
  }
  if (raw.length <= 2) return raw;
  if (raw.length <= 6) return `${raw.slice(0, 2)} ${raw.slice(2)}`;
  return `${raw.slice(0, 2)} ${raw.slice(2, 6)} ${raw.slice(6, 8)}`;
}

/** Formats a plate for progressive typing without chopping a character the user just typed. */
export function formatPlateInput(value = '') {
  const raw = compactPlate(value).slice(0, 8);
  if (raw.length <= 2) return raw;
  if (raw.length <= 6) return `${raw.slice(0, 2)} ${raw.slice(2)}`;
  return `${raw.slice(0, 2)} ${raw.slice(2, 6)} ${raw.slice(6, 8)}`;
}

/**
 * Validate a plate against the Indonesian BP prototype format.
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

  if (!raw.startsWith('BP')) {
    return {
      valid: false,
      normalized,
      error: 'Regional prefix must be BP (Kepulauan Riau).',
      code: 'INVALID_REGION',
    };
  }

  if (raw.length !== 8) {
    return {
      valid: false,
      normalized,
      error: 'Plate must contain 4 digits and 2 letters after BP.',
      code: 'INVALID_LENGTH',
    };
  }

  if (!/^\d{4}$/.test(raw.slice(2, 6))) {
    return {
      valid: false,
      normalized,
      error: 'Characters 3–6 must be exactly four numeric digits.',
      code: 'INVALID_NUMBER',
    };
  }

  if (!/^[A-Z]{2}$/.test(raw.slice(6, 8))) {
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
      error: 'Plate does not match the BP XXXX XX format.',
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
