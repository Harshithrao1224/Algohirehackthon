import { PrismaClient, Event } from '@prisma/client';
import { redis } from '../lib/redis';
import { enqueueDelivery } from '../worker/dispatcher';
import { eventsIngestedCounter } from '../observability/metrics';
import { logger } from '../logging/logger';

const prisma = new PrismaClient();

export async function ingestEvent(params: { type: string; data: any; sourceKey?: string }) {
  const { type, data, sourceKey } = params;
  // Idempotency check
  if (sourceKey) {
    const existing = await prisma.event.findUnique({ where: { sourceKey } });
    if (existing) {
      return { event: existing, idempotent: true, deliveriesQueued: 0 };
    }
  }
  const event = await prisma.event.create({ data: { type, data, sourceKey } });
  eventsIngestedCounter.inc();
  const cacheKey = `subs:type:${type}`;
  let subs: any[] = [];
  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      subs = JSON.parse(cached);
    } else {
      subs = await prisma.subscription.findMany({ where: { isActive: true, eventTypes: { has: type } } });
      await redis.set(cacheKey, JSON.stringify(subs), 'EX', 60).catch(() => {});
    }
  } catch (e: any) {
    subs = await prisma.subscription.findMany({ where: { isActive: true, eventTypes: { has: type } } });
  }
  if (subs.length) await Promise.all(subs.map(s => enqueueDelivery(event.id, s.id)));
  logger.info({ msg: 'Event ingested', eventId: event.id, type, subscriptionCount: subs.length });
  return { event, idempotent: false, deliveriesQueued: subs.length };
}
