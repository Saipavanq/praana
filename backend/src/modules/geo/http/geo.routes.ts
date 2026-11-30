import { Router } from 'express';
import { z } from 'zod';
import { validateQuery } from '../../../shared/http/validate.js';
import { fetchNearbyMedical, fetchRoute, validLatLng } from '../application/geo.service.js';

export const geoRouter = Router();

const nearbySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  radiusM: z.coerce.number().int().min(500).max(15000).default(3000),
});

const routeSchema = z.object({
  fromLat: z.coerce.number(),
  fromLng: z.coerce.number(),
  toLat: z.coerce.number(),
  toLng: z.coerce.number(),
});

geoRouter.get('/nearby', validateQuery(nearbySchema), async (req, res, next) => {
  try {
    const { lat, lng, radiusM } = req.query as any;
    if (!validLatLng(lat, lng)) return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid lat/lng' } });
    const data = await fetchNearbyMedical(lat, lng, radiusM);
    return res.json(data);
  } catch (err) { next(err); }
});

geoRouter.get('/route', validateQuery(routeSchema), async (req, res, next) => {
  try {
    const { fromLat, fromLng, toLat, toLng } = req.query as any;
    const data = await fetchRoute(fromLat, fromLng, toLat, toLng);
    return res.json(data);
  } catch (err) { next(err); }
});