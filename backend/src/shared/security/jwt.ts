import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthClaims {
  sub: string;
  role: 'PATIENT' | 'CLINICIAN' | 'ADMIN';
  email: string;
}

export function signToken(claims: AuthClaims) {
  return jwt.sign(claims, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] });
}

export function verifyToken(token: string) {
  return jwt.verify(token, env.JWT_SECRET) as AuthClaims & jwt.JwtPayload;
}
