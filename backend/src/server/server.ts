import express, { Request, Response } from 'express';
import cors from 'cors';
import { config } from '../config/env';
import { logger } from '../logging/logger';
import eventsRouter from '../routes/events';
import subsRouter from '../routes/subscriptions';
import deliveryLogsRouter from '../routes/deliveryLogs';
import { registry } from '../observability/metrics';
import { redis, usingMemory } from '../lib/redis';
import { deliveryQueue } from '../worker/dispatcher';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req: Request, res: Response) => {
  const result: any = { status: 'ok', env: config.nodeEnv };
  // Redis check (non-fatal)
  try {
    const pong = await redis.get('health:pong-test').catch(() => null);
    result.redis = pong !== undefined ? 'up' : 'degraded';
  } catch {
    result.redis = 'down';
  }
  // Queue status (non-fatal)
  try {
    if (usingMemory) {
      result.queue = { mode: 'inline', connected: false };
    } else if (deliveryQueue) {
      const counts = await deliveryQueue.getJobCounts();
      result.queue = { mode: 'redis', connected: true, counts };
    } else {
      result.queue = { mode: 'unknown', connected: false };
    }
  } catch (qErr: any) {
    result.queue = { mode: usingMemory ? 'inline' : 'redis', connected: false, error: qErr.message?.slice(0, 120) };
  }
  // DB check
  try {
    await prisma.$queryRaw`SELECT 1`;
    result.database = 'up';
  } catch (e: any) {
    result.database = 'down';
    result.dbError = e?.message?.slice(0, 200);
  }
  res.json(result);
});

app.use('/api/events', eventsRouter);
app.use('/api/subscriptions', subsRouter);
app.use('/api/delivery-logs', deliveryLogsRouter);

app.get('/api/metrics', async (_req: Request, res: Response) => {
  res.setHeader('Content-Type', registry.contentType);
  res.send(await registry.metrics());
});

app.get('/api/stats', async (_req: Request, res: Response) => {
  try {
    const [events, subs, deliveries, success, failed] = await Promise.all([
      prisma.event.count(),
      prisma.subscription.count(),
      prisma.deliveryLog.count(),
      prisma.deliveryLog.count({ where: { status: 'success' } }),
      prisma.deliveryLog.count({ where: { status: 'failed' } })
    ]);
    res.json({ events, subscriptions: subs, deliveries, deliveriesSuccess: success, deliveriesFailed: failed });
  } catch (e:any) {
    res.status(500).json({ error: 'Stats fetch failed', message: e.message });
  }
});

function startServer(basePort: number, attempts = 0) {
  const port = basePort + attempts;
  const server = app.listen(port, () => {
    logger.info({ msg: 'Server started', port });
  });
  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE' && attempts < 5) {
      logger.warn({ msg: 'Port in use, retrying', failedPort: port, nextPort: basePort + attempts + 1 });
      startServer(basePort, attempts + 1);
    } else {
      logger.error({ msg: 'Failed to start server', error: err.message, port });
      process.exit(1);
    }
  });
}

startServer(config.port);

// Optional auto seed on startup when db empty and AUTO_SEED=1
(async () => {
  if (process.env.AUTO_SEED === '1') {
    try {
      const subCount = await prisma.subscription.count();
      if (subCount === 0) {
        const { runSeed } = await import('../scripts/seed');
        await runSeed();
      }
    } catch (e:any) {
      logger.warn({ msg: 'AUTO_SEED failed', error: e.message });
    }
  }
})();
