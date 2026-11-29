import { z } from 'zod';

export const acousticSchema = z.object({
  breathlessnessScore: z.number().min(0).max(100),
  coughBurstCount: z.number().int().min(0).max(50),
  vocalStrain: z.number().min(0).max(100),
  cadenceWpm: z.number().min(0).max(300),
  distressDetected: z.boolean(),
  cues: z.array(z.string()).default([]),
});

export const createTriageSchema = z.object({
  patientName: z.string().min(1).max(120),
  age: z.number().int().min(0).max(120),
  dialect: z.string().min(2).max(16),
  contextMode: z.enum(['RURAL', 'URBAN']),
  rawTranscript: z.string().min(1).max(5000),
  englishTranslation: z.string().max(5000).optional(),
  acousticMetrics: acousticSchema,
  gpsLocation: z.object({ lat: z.number(), lng: z.number(), address: z.string(), landmark: z.string().optional() }).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['INCOMING', 'ACKNOWLEDGED', 'DISPATCHED', 'RESOLVED']),
  responderNote: z.string().max(1000).optional(),
});
