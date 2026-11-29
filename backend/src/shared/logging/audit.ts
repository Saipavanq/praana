import type { Request } from 'express';
import { prisma } from '../db/prisma.js';

export async function audit(req: Request, action: string, entity: string, entityId?: string, metadata?: unknown) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: req.user?.sub,
        action,
        entity,
        entityId,
        metadata: metadata as any,
        ip: req.ip,
      },
    });
  } catch {
    // audit failures should not break primary flow
  }
}