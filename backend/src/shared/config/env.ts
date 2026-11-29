import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default('postgresql://postgres:postgres@localhost:5432/praana?schema=public'),
  JWT_SECRET: z.string().min(16).default('dev-secret-change-me-now'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  GOOGLE_MAPS_API_KEY: z.string().optional(),
}).superRefine((val, ctx) => {
  if (val.NODE_ENV === 'production') {
    if (val.JWT_SECRET === 'dev-secret-change-me-now' || val.JWT_SECRET.length < 32) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_SECRET'], message: 'JWT_SECRET must be set to a strong random value (>=32 chars) in production' });
    }
    if (val.DATABASE_URL.includes('localhost') || val.DATABASE_URL.includes('postgres:postgres@')) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['DATABASE_URL'], message: 'DATABASE_URL must be set to a production database in production' });
    }
  }
});

export const env = envSchema.parse(process.env);
