import express from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { authenticate, signToken, cookieOptions } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { logSystem } from '../utils/logger.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please wait 15 minutes.' },
});

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required.', 'VALIDATION_ERROR');
    }

    const rows = await query(
      `SELECT id, name, email, password_hash, role, is_active
         FROM users WHERE email = ? LIMIT 1`,
      [email],
    );
    const user = rows[0];
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;

    if (!user || !valid || !user.is_active) {
      await logSystem('warning', 'Auth', `Failed login attempt for ${email}.`);
      throw new HttpError(401, 'Incorrect email or password.', 'INVALID_CREDENTIALS');
    }

    const token = signToken(user);
    res.cookie('parkix_token', token, cookieOptions);
    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
    await logSystem('info', 'Auth', `${user.name} signed in.`);

    res.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      expiresIn: 8 * 60 * 60,
    });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const rows = await query(
      'SELECT id, name, email, role, last_login_at AS lastLoginAt FROM users WHERE id = ? AND is_active = 1 LIMIT 1',
      [req.user.sub],
    );
    if (!rows[0]) throw new HttpError(401, 'Account no longer active.', 'ACCOUNT_DISABLED');
    res.json({ user: rows[0] });
  }),
);

router.post('/logout', authenticate, asyncHandler(async (req, res) => {
  res.clearCookie('parkix_token', { ...cookieOptions, maxAge: undefined });
  await logSystem('info', 'Auth', `${req.user.name || req.user.email} signed out.`);
  res.json({ ok: true });
}));

export default router;
