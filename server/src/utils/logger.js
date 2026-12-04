import crypto from 'node:crypto';
import { query } from '../db.js';

export function makeId(prefix, length = 10) {
  return `${prefix}-${crypto.randomBytes(length).toString('hex').toUpperCase()}`;
}

export function transactionId(date = new Date()) {
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `TRX-${stamp}-${crypto.randomInt(1000, 9999)}`;
}

/** Audit logging should never break the business operation. */
export async function logSystem(level, source, message) {
  try {
    await query('INSERT INTO system_logs (level, source, message) VALUES (?, ?, ?)', [level, source, message]);
  } catch (error) {
    console.warn('[parkix] could not write system log:', error.message);
  }
}
