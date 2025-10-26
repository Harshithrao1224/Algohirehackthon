import { logger } from '../logging/logger';
import { Queue, Worker, JobsOptions, Job } from 'bullmq';
import { config } from '../config/env';
import IORedis from 'ioredis';
import { PrismaClient } from '@prisma/client';
import { signPayload } from '../utils/hmac';
import { deliveriesAttemptedCounter, deliveriesFailedCounter, deliveriesSuccessCounter } from '../observability/metrics';
import { usingMemory } from '../lib/redis';

export let deliveryQueue: Queue | null = null;
let connection: IORedis | null = null;
if (!usingMemory) {
  connection = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
  deliveryQueue = new Queue('event-delivery', { connection });
} else {
  logger.warn('[Worker] Using memory redis fallback; queue jobs will be processed inline.');
}
const prisma = new PrismaClient();

export async function processJob(job: Job) {
  const { eventId, subscriptionId } = job.data as { eventId: string; subscriptionId: string };
  deliveriesAttemptedCounter.inc();
  try {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    const sub = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!event || !sub || !sub.isActive) {
      logger.warn({ msg: 'Skipping delivery - missing or inactive', eventId, subscriptionId });
      return;
    }
    const payload = { id: event.id, type: event.type, occurredAt: event.createdAt, data: event.data };
    const bodyStr = JSON.stringify(payload);
    const signature = signPayload(sub.secret, bodyStr);
    const started = Date.now();
    const response = await fetch(sub.endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AlgoHire-Event-Id': event.id,
        'X-AlgoHire-Signature': signature,
        'X-AlgoHire-Timestamp': new Date().toISOString()
      },
      body: bodyStr
    });
    const latencyMs = Date.now() - started;
    const text = await response.text();
    const status = response.status >= 200 && response.status < 300 ? 'success' : 'failed';
    await prisma.deliveryLog.create({
      data: {
        eventId: event.id,
        subscriptionId: sub.id,
        attempt: job.attemptsMade + 1,
        status,
        responseStatus: response.status,
        responseBody: text?.slice(0, 4000),
        latencyMs
      }
    });
    if (status === 'success') {
      deliveriesSuccessCounter.inc();
      logger.info({ msg: 'Delivered event', eventId, subscriptionId, latencyMs });
    } else {
      deliveriesFailedCounter.inc();
      throw new Error(`Non-2xx response ${response.status}`);
    }
  } catch (err: any) {
    deliveriesFailedCounter.inc();
    logger.error({ msg: 'Delivery failed', eventId, subscriptionId, error: err.message });
    await prisma.deliveryLog.create({
      data: {
        eventId,
        subscriptionId,
        attempt: job.attemptsMade + 1,
        status: 'failed',
        errorMessage: err.message?.slice(0, 1000)
      }
    });
    throw err; // allow BullMQ retry logic
  }
}

if (deliveryQueue && connection) {
  new Worker('event-delivery', processJob, { connection });
  logger.info('Worker started for queue event-delivery');
} else {
  logger.info('Worker running in inline mode (no Redis queue).');
}

export async function enqueueDelivery(eventId: string, subscriptionId: string) {
  if (!deliveryQueue) {
    // inline processing when memory fallback active
    try {
      await processJob({ data: { eventId, subscriptionId }, attemptsMade: 0 } as any as Job);
    } catch (err) {
      logger.error({ msg: 'Inline delivery failed', eventId, subscriptionId, error: (err as any)?.message });
    }
    return;
  }
  const opts: JobsOptions = {
    attempts: 5,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: true,
    removeOnFail: false
  };
  await deliveryQueue.add('deliver', { eventId, subscriptionId }, opts);
}
