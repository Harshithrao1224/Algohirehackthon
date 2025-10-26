import { Router, Request, Response } from 'express';
import { adminAuth } from '../middleware/adminAuth';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { enqueueDelivery } from '../worker/dispatcher';
import { logger } from '../logging/logger';

const prisma = new PrismaClient();
const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    status: z.string().optional(),
    subscriptionId: z.string().optional(),
    eventType: z.string().optional(),
    since: z.string().datetime().optional()
  });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten() });
  const { status, subscriptionId, eventType, since } = parsed.data;
  const where: any = {};
  if (status) where.status = status;
  if (subscriptionId) where.subscriptionId = subscriptionId;
  if (since) where.createdAt = { gte: new Date(since) };
  if (eventType) where.event = { type: eventType };
  const logs = await prisma.deliveryLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 });
  res.json(logs);
});

router.post('/:id/retry', adminAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const log = await prisma.deliveryLog.findUnique({ where: { id } });
  if (!log) return res.status(404).json({ error: 'Not found' });
  await enqueueDelivery(log.eventId, log.subscriptionId);
  logger.info({ msg: 'Manual retry enqueued', deliveryLogId: id });
  res.json({ retried: true });
});

export default router;
