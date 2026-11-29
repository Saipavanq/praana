import { Router } from 'express';
import { prisma } from '../../../shared/db/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { requireAuth, requireRole } from '../../../shared/http/auth-middleware.js';
import { paramId } from '../../../shared/http/params.js';
import { validateBody } from '../../../shared/http/validate.js';
import { audit } from '../../../shared/logging/audit.js';
import { runTriage } from '../application/triage-engine.js';
import { createTriageSchema, updateStatusSchema } from './triage.schemas.js';

export const triageRouter = Router();
triageRouter.use(requireAuth);

triageRouter.post('/', validateBody(createTriageSchema), async (req, res, next) => {
  try {
    const input = req.body;
    const computed = runTriage({ ...input, englishTranslation: input.englishTranslation });
    const report = await prisma.triageReport.create({
      data: {
        patientId: req.user!.sub,
        patientName: input.patientName,
        age: input.age,
        dialect: input.dialect,
        contextMode: input.contextMode,
        rawTranscript: input.rawTranscript,
        englishTranslation: computed.englishTranslation,
        symptoms: computed.symptoms as any,
        acousticMetrics: input.acousticMetrics as any,
        triageLevel: computed.triageLevel,
        riskScore: computed.riskScore,
        triageRationale: computed.triageRationale,
        routingTarget: computed.routingTarget,
        etaMinutes: computed.etaMinutes,
        smsMessage: computed.smsMessage,
        gpsLocation: input.gpsLocation as any,
        spokenGuidanceNative: computed.spokenGuidanceNative,
        spokenGuidanceEnglish: computed.spokenGuidanceEnglish,
        guidanceSteps: computed.guidanceSteps,
        followUp: computed.followUp as any,
        status: computed.status,
      },
    });
    await audit(req, 'TRIAGE_CREATED', 'TriageReport', report.id, { triageLevel: report.triageLevel });
    res.status(201).json({ report });
  } catch (err) { next(err); }
});

triageRouter.get('/', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where = role === 'PATIENT' ? { patientId: req.user!.sub } : {};
    const reports = await prisma.triageReport.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100 });
    res.json({ reports });
  } catch (err) { next(err); }
});

triageRouter.get('/:id', async (req, res, next) => {
  try {
    const report = await prisma.triageReport.findUnique({ where: { id: paramId(req) } });
    if (!report) throw new AppError(404, 'Report not found', 'NOT_FOUND');
    if (req.user!.role === 'PATIENT' && report.patientId !== req.user!.sub) throw new AppError(403, 'Forbidden', 'FORBIDDEN');
    res.json({ report });
  } catch (err) { next(err); }
});

triageRouter.patch('/:id/status', requireRole('CLINICIAN', 'ADMIN'), validateBody(updateStatusSchema), async (req, res, next) => {
  try {
    const existing = await prisma.triageReport.findUnique({ where: { id: paramId(req) } });
    if (!existing) throw new AppError(404, 'Report not found', 'NOT_FOUND');
    const report = await prisma.triageReport.update({ where: { id: paramId(req) }, data: { status: req.body.status, responderNote: req.body.responderNote } });
    await audit(req, 'TRIAGE_STATUS_UPDATED', 'TriageReport', report.id, { status: report.status });
    res.json({ report });
  } catch (err) { next(err); }
});
