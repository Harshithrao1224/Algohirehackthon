import { ingestEvent } from '../services/events';
import { PrismaClient } from '@prisma/client';

// Use a separate Prisma instance pointing to same DB; assumes test DB already migrated.
const prisma = new PrismaClient();

describe('ingestEvent idempotency', () => {
  const sourceKey = 'test-source-key-123';
  beforeAll(async () => {
    // Clean any previous event with this sourceKey
    await prisma.deliveryLog.deleteMany({});
    await prisma.event.deleteMany({ where: { sourceKey } });
  });
  it('creates event first time and reuses on duplicate', async () => {
    const first = await ingestEvent({ type: 'test.event', data: { x: 1 }, sourceKey });
    expect(first.idempotent).toBe(false);
    const second = await ingestEvent({ type: 'test.event', data: { x: 1 }, sourceKey });
    expect(second.idempotent).toBe(true);
    expect(second.event.id).toEqual(first.event.id);
  });
});
