import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from '../errors/app-error.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return next(new AppError(400, 'Invalid request body', 'VALIDATION_ERROR', result.error.flatten()));
    req.body = result.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) return next(new AppError(400, 'Invalid query parameters', 'VALIDATION_ERROR', result.error.flatten()));
    req.query = result.data as any;
    next();
  };
}
