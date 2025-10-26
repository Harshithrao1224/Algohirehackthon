import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

export async function runSeed() {
  console.log('Seeding database...');

  // Sample subscriptions
  const subsData = [
    { name: 'Jobs CRM Sink', endpointUrl: 'http://localhost:5001/webhooks/jobs', eventTypes: ['job.created','job.updated'] },
    { name: 'Candidates ATS', endpointUrl: 'http://localhost:5002/webhooks/candidates', eventTypes: ['candidate.created','candidate.stage.changed'] },
    { name: 'Assessments Analytics', endpointUrl: 'http://localhost:5003/webhooks/assessments', eventTypes: ['assessment.assigned','assessment.completed'] }
  ];

  for (const s of subsData) {
    const existing = await prisma.subscription.findFirst({ where: { name: s.name } });
    if (existing) {
      console.log(`Subscription exists: ${existing.name}`);
      continue;
    }
    const secret = crypto.randomBytes(32).toString('hex');
    const created = await prisma.subscription.create({ data: { ...s, secret } });
    console.log(`Created subscription ${created.name} id=${created.id}`);
  }

  // Sample events (idempotent sourceKey usage)
  const eventsData = [
    { type: 'job.created', data: { jobId: 'J100', title: 'Senior Backend Engineer' }, sourceKey: 'job-created-J100' },
    { type: 'job.updated', data: { jobId: 'J100', status: 'open' }, sourceKey: 'job-updated-J100-1' },
    { type: 'candidate.created', data: { candidateId: 'C55', name: 'Alice Candidate' }, sourceKey: 'candidate-created-C55' },
    { type: 'candidate.stage.changed', data: { candidateId: 'C55', from: 'applied', to: 'screen' }, sourceKey: 'candidate-stage-C55-1' },
    { type: 'assessment.assigned', data: { assessmentId: 'A77', candidateId: 'C55' }, sourceKey: 'assessment-assigned-A77-C55' },
    { type: 'assessment.completed', data: { assessmentId: 'A77', candidateId: 'C55', score: 86 }, sourceKey: 'assessment-completed-A77-C55' }
  ];

  for (const e of eventsData) {
    const existing = await prisma.event.findUnique({ where: { sourceKey: e.sourceKey } });
    if (existing) {
      console.log(`Event exists: ${e.sourceKey}`);
      continue;
    }
    const created = await prisma.event.create({ data: e });
    console.log(`Created event ${created.type} id=${created.id}`);
  }

  console.log('Seed complete.');
  console.log('Seed complete.');
}

if (require.main === module) {
  runSeed().catch(err => {
    console.error('Seed failed', err);
    process.exit(1);
  }).finally(() => prisma.$disconnect());
}
