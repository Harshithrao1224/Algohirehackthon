import { Counter, Registry, collectDefaultMetrics } from 'prom-client';

export const registry = new Registry();
collectDefaultMetrics({ register: registry });

export const eventsIngestedCounter = new Counter({ name: 'events_ingested_total', help: 'Total events ingested' });
export const deliveriesAttemptedCounter = new Counter({ name: 'deliveries_attempted_total', help: 'Total delivery attempts' });
export const deliveriesSuccessCounter = new Counter({ name: 'deliveries_success_total', help: 'Successful deliveries' });
export const deliveriesFailedCounter = new Counter({ name: 'deliveries_failed_total', help: 'Failed deliveries' });

registry.registerMetric(eventsIngestedCounter);
registry.registerMetric(deliveriesAttemptedCounter);
registry.registerMetric(deliveriesSuccessCounter);
registry.registerMetric(deliveriesFailedCounter);
