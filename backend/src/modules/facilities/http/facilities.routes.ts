import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../../shared/db/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { paramId } from '../../../shared/http/params.js';
import { requireAuth, requireRole } from '../../../shared/http/auth-middleware.js';
import { validateBody, validateQuery } from '../../../shared/http/validate.js';

export const facilitiesRouter = Router();

const querySchema = z.object({
  context: z.enum(['RURAL', 'URBAN']).optional(),
  category: z.enum(['HOSPITAL', 'CLINIC', 'PHARMACY', 'EMS']).optional(),
  q: z.string().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const createFacilitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
  category: z.enum(['HOSPITAL', 'CLINIC', 'PHARMACY', 'EMS']),
  context: z.enum(['RURAL', 'URBAN']),
  lat: z.number(),
  lng: z.number(),
  address: z.string().min(1),
  phone: z.string().min(1),
  beds: z.number().int().min(0).default(0),
  icuBeds: z.number().int().min(0).default(0),
  open24x7: z.boolean().default(false),
  capability: z.number().int().min(1).max(5).default(1),
  services: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
  hasDelivery: z.boolean().default(false),
});

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371; const dLat = ((b.lat - a.lat) * Math.PI) / 180; const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180; const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

facilitiesRouter.get('/', requireAuth, validateQuery(querySchema), async (req, res, next) => {
  try {
    const { context, category, q, lat, lng, limit } = req.query as any;
    const facilities = await prisma.facility.findMany({
      where: {
        ...(context ? { context } : {}),
        ...(category ? { category } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { address: { contains: q, mode: 'insensitive' } }, { type: { contains: q, mode: 'insensitive' } }] } : {}),
      },
      take: limit,
    });
    const withDistance = facilities.map((f: any) => {
      const distanceKm = lat != null && lng != null ? haversineKm({ lat, lng }, { lat: f.lat, lng: f.lng }) : null;
      const etaMin = distanceKm != null ? Math.max(3, Math.round((distanceKm / (f.category === 'EMS' ? 32 : 24)) * 60 + 3)) : null;
      return { ...f, distanceKm, etaMin };
    }).sort((a: any, b: any) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    res.json({ facilities: withDistance });
  } catch (err) { next(err); }
});

facilitiesRouter.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const facility = await prisma.facility.findUnique({ where: { id: paramId(req) } });
    if (!facility) throw new AppError(404, 'Facility not found', 'NOT_FOUND');
    res.json({ facility });
  } catch (err) { next(err); }
});

facilitiesRouter.post('/', requireAuth, requireRole('ADMIN'), validateBody(createFacilitySchema), async (req, res, next) => {
  try {
    const facility = await prisma.facility.create({ data: req.body });
    res.status(201).json({ facility });
  } catch (err) { next(err); }
});
