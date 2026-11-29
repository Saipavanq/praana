import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { verifyToken, type AuthClaims } from '../security/jwt.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthClaims;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  try {
    req.user = verifyToken(header.slice(7));
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED'));
  }
}

export function requireRole(...roles: AuthClaims['role'][]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'Insufficient permissions', 'FORBIDDEN'));
    next();
  };
}
