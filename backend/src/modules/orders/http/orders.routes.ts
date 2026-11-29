import { Router } from 'express';
import { prisma } from '../../../shared/db/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { paramId } from '../../../shared/http/params.js';
import { audit } from '../../../shared/logging/audit.js';
import { requireAuth, requireRole } from '../../../shared/http/auth-middleware.js';
import { validateBody } from '../../../shared/http/validate.js';
import { createOrderSchema } from './orders.schemas.js';

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

ordersRouter.post('/', validateBody(createOrderSchema), async (req, res, next) => {
  try {
    const { patientName, facilityId, deliveryMode, items } = req.body;
    const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!facility || facility.category !== 'PHARMACY') throw new AppError(400, 'Invalid pharmacy facility', 'BAD_REQUEST');
    if (deliveryMode === 'HOME_DELIVERY' && !facility.hasDelivery) throw new AppError(400, 'Selected pharmacy does not support delivery', 'BAD_REQUEST');

    const meds = await prisma.medicine.findMany({ where: { id: { in: items.map((i: any) => i.medicineId) } } });
    if (meds.length !== items.length) throw new AppError(400, 'One or more medicines not found', 'BAD_REQUEST');

    const orderItems = items.map((i: any) => {
      const med = meds.find((m: any) => m.id === i.medicineId)!;
      if (!med.inStock) throw new AppError(400, `${med.name} is out of stock`, 'OUT_OF_STOCK');
      return { medicineId: med.id, medicineName: med.name, quantity: i.quantity, priceInr: med.priceInr };
    });
    const totalInr = orderItems.reduce((s: number, i: any) => s + i.priceInr * i.quantity, 0);
    const etaMin = deliveryMode === 'HOME_DELIVERY' ? 30 : 10;

    const order = await prisma.medicineOrder.create({
      data: {
        patientId: req.user!.sub,
        patientName,
        facilityId,
        deliveryMode,
        etaMin,
        totalInr,
        status: deliveryMode === 'HOME_DELIVERY' ? 'CONFIRMED' : 'READY_FOR_PICKUP',
        items: { create: orderItems },
      },
      include: { items: true, facility: { select: { id: true, name: true } } },
    });
    await audit(req, 'ORDER_CREATED', 'MedicineOrder', order.id, { totalInr: order.totalInr });
    res.status(201).json({ order });
  } catch (err) { next(err); }
});

ordersRouter.get('/', async (req, res, next) => {
  try {
    const where = req.user!.role === 'PATIENT' ? { patientId: req.user!.sub } : {};
    const orders = await prisma.medicineOrder.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100, include: { items: true, facility: { select: { id: true, name: true } } } });
    res.json({ orders });
  } catch (err) { next(err); }
});

ordersRouter.patch('/:id/status', requireRole('CLINICIAN', 'ADMIN'), async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!['REQUESTED', 'CONFIRMED', 'OUT_FOR_DELIVERY', 'READY_FOR_PICKUP'].includes(status)) throw new AppError(400, 'Invalid status', 'BAD_REQUEST');
    const existing = await prisma.medicineOrder.findUnique({ where: { id: paramId(req) } });
    if (!existing) throw new AppError(404, 'Order not found', 'NOT_FOUND');
    const order = await prisma.medicineOrder.update({ where: { id: paramId(req) }, data: { status }, include: { items: true } });
    await audit(req, 'ORDER_STATUS_UPDATED', 'MedicineOrder', order.id, { status });
    res.json({ order });
  } catch (err) { next(err); }
});
