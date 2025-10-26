import { Router } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { logger } from '../logging/logger';
import crypto from 'crypto';
import { adminAuth } from '../middleware/adminAuth';

const prisma = new PrismaClient();
const router = Router();

const subscriptionSchema = z.object({
  name: z.string().min(1),
  endpointUrl: z.string().url(),
  eventTypes: z.array(z.string().min(1)).min(1),
  secret: z.string().optional()
});

router.post('/', adminAuth, async (req, res) => {
  const parsed = subscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid subscription payload', details: parsed.error.flatten() });
  }
  let { name, endpointUrl, eventTypes, secret } = parsed.data;
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
  }
  const sub = await prisma.subscription.create({ data: { name, endpointUrl, eventTypes, secret } });
  logger.info({ msg: 'Subscription created', subscriptionId: sub.id, eventTypes: sub.eventTypes });
  res.status(201).json({ id: sub.id, secret });
});

router.get('/', async (_req, res) => {
  const subs = await prisma.subscription.findMany({});
  res.json(subs.map(s => ({ ...s, secret: undefined })));
});

router.patch('/:id', adminAuth, async (req, res) => {
  const { id } = req.params;
  const schema = z.object({ isActive: z.boolean().optional(), name: z.string().optional(), eventTypes: z.array(z.string()).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
  const updated = await prisma.subscription.update({ where: { id }, data: parsed.data });
  res.json({ id: updated.id, isActive: updated.isActive });
});

export default router;
