import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../../shared/db/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { paramId } from '../../../shared/http/params.js';
import { requireAuth, requireRole } from '../../../shared/http/auth-middleware.js';
import { validateBody, validateQuery } from '../../../shared/http/validate.js';

export const medicinesRouter = Router();
const querySchema = z.object({ q: z.string().optional(), category: z.string().optional(), inStock: z.coerce.boolean().optional(), limit: z.coerce.number().int().min(1).max(100).default(50) });
const createMedicineSchema = z.object({
  id: z.string().min(1), name: z.string().min(1), genericName: z.string().min(1), category: z.string().min(1), form: z.string().min(1), strength: z.string().min(1),
  requiresPrescription: z.boolean().default(false), inStock: z.boolean().default(true), priceInr: z.number().int().min(0), description: z.string().min(1), usage: z.string().min(1),
});

medicinesRouter.get('/', requireAuth, validateQuery(querySchema), async (req, res, next) => {
  try {
    const { q, category, inStock, limit } = req.query as any;
    const medicines = await prisma.medicine.findMany({
      where: {
        ...(category ? { category } : {}),
        ...(inStock !== undefined ? { inStock } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { genericName: { contains: q, mode: 'insensitive' } }] } : {}),
      },
      take: limit,
      orderBy: { name: 'asc' },
    });
    res.json({ medicines });
  } catch (err) { next(err); }
});

medicinesRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const medicine = await prisma.medicine.findUnique({ where: { id: paramId(req) } });
    if (!medicine) throw new AppError(404, 'Medicine not found', 'NOT_FOUND');
    res.json({ medicine });
  } catch (err) { next(err); }
});

medicinesRouter.post('/', requireAuth, requireRole('ADMIN'), validateBody(createMedicineSchema), async (req, res, next) => {
  try { res.status(201).json({ medicine: await prisma.medicine.create({ data: req.body }) }); } catch (err) { next(err); }
});
