import { z } from 'zod';

export const createOrderSchema = z.object({
  patientName: z.string().min(1).max(120),
  facilityId: z.string().min(1),
  deliveryMode: z.enum(['PICKUP', 'HOME_DELIVERY']),
  items: z.array(z.object({ medicineId: z.string().min(1), quantity: z.number().int().min(1).max(20) })).min(1),
});
