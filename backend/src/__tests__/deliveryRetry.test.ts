import { PrismaClient } from '@prisma/client';
import { processJob } from '../worker/dispatcher';

const prisma = new PrismaClient();

describe('Delivery retry logic (processJob)', () => {
  let eventId: string; let subId: string;
  beforeAll(async () => {
    await prisma.deliveryLog.deleteMany({});
    await prisma.event.deleteMany({ where: { type: 'retry.test' } });
    const event = await prisma.event.create({ data: { type: 'retry.test', data: { value: 1 } } });
    eventId = event.id;
    const sub = await prisma.subscription.create({ data: { name: 'RetrySub', endpointUrl: 'http://localhost:5999/mock', eventTypes: ['retry.test'], secret: 's' } });
    subId = sub.id;
  });

  it('logs failed attempt when fetch returns non-2xx', async () => {
    // Mock global fetch to fail first then succeed
    let call = 0;
    // @ts-ignore
    global.fetch = async () => {
      call++;
      if (call === 1) {
        return { status: 500, text: async () => 'fail' } as any;
      }
      return { status: 200, text: async () => 'ok' } as any;
    };
    // First attempt should throw
    await expect(processJob({ data: { eventId, subscriptionId: subId }, attemptsMade: 0 } as any)).rejects.toBeTruthy();
    // Second attempt (simulate retry) should pass
    await expect(processJob({ data: { eventId, subscriptionId: subId }, attemptsMade: 1 } as any)).resolves.toBeUndefined();
    const logs = await prisma.deliveryLog.findMany({ where: { eventId, subscriptionId: subId }, orderBy: { attempt: 'asc' } });
    expect(logs.length).toBe(2);
    expect(logs[0].status).toBe('failed');
    expect(logs[1].status).toBe('success');
  });
});
