import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { ingestEvent } from '../services/events';

const prisma = new PrismaClient();
const router = Router();

const eventSchema = z.object({ type: z.string().min(1), data: z.record(z.any()), sourceKey: z.string().optional() });

router.post('/', async (req, res) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid event payload', details: parsed.error.flatten() });
  const result = await ingestEvent(parsed.data);
  res.status(result.idempotent ? 200 : 201).json({ id: result.event.id, type: result.event.type, queuedDeliveries: result.deliveriesQueued, idempotent: result.idempotent });
});

// List events
router.get('/', async (req, res) => {
  const schema = z.object({ type: z.string().optional(), limit: z.coerce.number().min(1).max(200).default(50) });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten() });
  const { type, limit } = parsed.data;
  const where: any = {};
  if (type) where.type = type;
  const events = await prisma.event.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit });
  res.json(events);
});

// Event summary
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const event = await prisma.event.findUnique({ where: { id }, include: { deliveries: true } });
  if (!event) return res.status(404).json({ error: 'Not found' });
  const success = event.deliveries.filter(d => d.status === 'success').length;
  const failed = event.deliveries.filter(d => d.status === 'failed').length;
  res.json({ id: event.id, type: event.type, createdAt: event.createdAt, deliveryStats: { total: event.deliveries.length, success, failed }, deliveries: event.deliveries });
});

export default router;
