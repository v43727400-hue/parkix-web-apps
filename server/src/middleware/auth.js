import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from './errors.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
}

export const cookieOptions = {
  httpOnly: true,
  secure: config.cookieSecure,
  sameSite: 'lax',
  maxAge: 8 * 60 * 60 * 1000,
  path: '/',
};

export function authenticate(req, _res, next) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;
  const token = req.cookies?.parkix_token || bearer;

  if (!token) {
    return next(new HttpError(401, 'Administrator authentication is required.', 'AUTH_REQUIRED'));
  }
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    return next();
  } catch {
    return next(new HttpError(401, 'Your session has expired. Please sign in again.', 'SESSION_EXPIRED'));
  }
}

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Authentication is required.'));
  if (!roles.includes(req.user.role)) {
    return next(new HttpError(403, 'Your administrator role cannot perform this action.', 'FORBIDDEN'));
  }
  return next();
};
