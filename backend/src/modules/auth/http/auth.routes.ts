import { Router } from 'express';
import { prisma } from '../../../shared/db/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { validateBody } from '../../../shared/http/validate.js';
import { hashPassword, verifyPassword } from '../../../shared/security/password.js';
import { signToken } from '../../../shared/security/jwt.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { requireAuth } from '../../../shared/http/auth-middleware.js';

export const authRouter = Router();

authRouter.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { email, name, password, role } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError(409, 'Email already registered', 'CONFLICT');
    const user = await prisma.user.create({
      data: { email, name, passwordHash: await hashPassword(password), role: role ?? 'PATIENT' },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.status(201).json({ user, token });
  } catch (err) { next(err); }
});

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new AppError(401, 'Invalid email or password', 'UNAUTHORIZED');
    }
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
  } catch (err) { next(err); }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.sub }, select: { id: true, email: true, name: true, role: true, createdAt: true } });
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
    res.json({ user });
  } catch (err) { next(err); }
});
