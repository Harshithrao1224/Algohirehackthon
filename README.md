# AlgoHire Webhook Event Relay System

## Overview
This project implements a secure, scalable webhook event relay for AlgoHire style recruitment platform modules (Jobs, Candidates, Interviews, Assessments). Internal events are ingested, queued, and delivered to subscribed external webhook endpoints with reliability, idempotency, and observability.

## Components
- Backend (`backend/`): Node.js + Express + Prisma (PostgreSQL) + Redis + BullMQ
- Frontend (`frontend/`): Next.js React dashboard for admin management
- PostgreSQL (developer must run locally) for persistence
- Redis (developer must run locally) for caching + queue backing

## Core Features
- Event ingestion with idempotency (optional sourceKey) and queuing
- Subscription CRUD with per-subscription HMAC secret
- Asynchronous delivery worker with retries & exponential backoff
- HMAC SHA256 signing (`X-AlgoHire-Signature`) + metadata headers
- Delivery logs with attempts, status, latency, response snapshot
- Redis caching of active subscriptions per event type
- Metrics endpoint (`/api/metrics`) & health endpoint (`/api/health`)
- Manual retry of failed deliveries & enable/disable subscriptions

## Data Flow
1. Internal service POSTs event -> `/api/events` (type + data [+ sourceKey])
2. API persists event, resolves active subscriptions (cached), enqueues jobs
3. Worker consumes queue, loads event/subscription, signs payload, POSTs
4. Response recorded in `DeliveryLog`; success increments counters; failures re-queued (up to attempts)
5. Dashboard shows metrics, delivery logs, subscriptions; admins retry or disable

## Database Schema (Prisma Models)
Event(id, type, data JSONB, createdAt, processedAt?, status, sourceKey?)
Subscription(id, name, endpointUrl, secret, eventTypes[], isActive, createdAt)
DeliveryLog(id, eventId, subscriptionId, attempt, status, responseStatus?, responseBody?, errorMessage?, latencyMs?, createdAt)

## Idempotency Strategy
- Upstream systems may supply `sourceKey` per logical event.
- On ingestion we look up existing `Event.sourceKey`; if found we return existing event and avoid new deliveries.
- Dedup prevents duplicate downstream webhook floods.

## Security
- Each delivery signed: `signature = HMAC_SHA256(secret, raw_body)`
- Headers: `X-AlgoHire-Event-Id`, `X-AlgoHire-Signature`, `X-AlgoHire-Timestamp`
- Receiving partner validates signature with stored secret.
- Admin endpoints should be protected (minimal auth placeholder; extend with JWT/session).

## Reliability & Retry
- BullMQ queue with up to 5 attempts, exponential backoff starting at 2s.
- Failure logs persisted each attempt for audit.
- Manual retry endpoint `/api/delivery-logs/:id/retry`.
- Future: dead-letter queue (DLQ) + circuit breaker on persistent failures.

## Observability
- Metrics via Prometheus format at `/api/metrics` (counters for events & deliveries).
- Structured logging via Pino (JSON logs in production, pretty in dev).
- Health endpoint aggregates minimal environment info.

## Running Locally (No Docker)
Prerequisites: Node.js 18+, PostgreSQL running, Redis running.

### Environment
Copy `.env.example` in backend & frontend to `.env` and adjust:
```
DATABASE_URL=postgresql://user:pass@localhost:5432/algohire?schema=public
REDIS_URL=redis://localhost:6379
HMAC_GLOBAL_SECRET=replace-this
```

### Setup
In `backend/`:
```
npm install
npx prisma migrate dev --name init
npm run dev
npm run seed  # populate sample subscriptions + events

# (Optional) Start mock webhook receivers (jobs/candidates/assessments)
npm run receivers

### Admin Authentication
Set `ADMIN_TOKEN` in backend `.env` and `NEXT_PUBLIC_ADMIN_TOKEN` in frontend `.env.local`. Protected endpoints (create/update subscription, delivery retry) require `Authorization: Bearer <ADMIN_TOKEN>`.

### Tests (after adding)
### Auto Seeding
Set `AUTO_SEED=1` in backend environment to automatically seed sample subscriptions and events on first startup (only runs if no subscriptions exist). Use for quick demo setup.
Run `npm test` in backend for unit tests (HMAC signing, idempotent ingestion logic).
```
In another terminal for worker (or same process can be split later):
```
npm run worker
```
In `frontend/`:
```
npm install
npm run dev
```
Open http://localhost:3000

## API Summary
- POST `/api/events` { type, data, sourceKey? } -> { id, queuedDeliveries }
- POST `/api/subscriptions` { name, endpointUrl, eventTypes[], secret? } -> { id, secret }
- GET `/api/subscriptions` -> list (secret omitted)
- PATCH `/api/subscriptions/:id` { isActive?, name?, eventTypes? }
- GET `/api/delivery-logs` (query: status, subscriptionId, eventType, since)
- POST `/api/delivery-logs/:id/retry`
- GET `/api/metrics`
- GET `/api/health`

## Testing (Planned)
- Unit: HMAC signature correctness, idempotent event ingestion.
- Integration: Event ingestion triggers queue, worker processes success path.
- Future: Load tests & failure injection.

## Extensibility
- Add authentication middleware (JWT/OAuth) on admin endpoints.
- Multi-tenant support via tenantId columns & secret scoping.
- Rate limiting per subscription using Redis tokens.
- DLQ for exhausted retries, with reprocessing UI.
- Circuit breaker to temporarily pause failing endpoints.
- Encrypt subscription secrets at rest (KMS). 

## Future Improvements
- Batch delivery mode for high-volume events.
- Webhook verification handshake prior activation.
- Replay utility to resend historical events.
- Partitioned tables or time-based retention for DeliveryLog.

## Contributing
1. Fork & clone
2. Create feature branch
3. Add tests & docs
4. PR with clear description

## License
MIT (Adjust as needed)

## Objective Coverage & System Mapping

| Requirement / Objective | Implementation Details |
| ----------------------- | ---------------------- |
| 1. Receive & store internal events | `POST /api/events` validates via Zod, persists to `Event` (Prisma/PostgreSQL). Optional `sourceKey` enables idempotency. |
| 2. External clients register webhook endpoints | `POST /api/subscriptions` creates `Subscription` with eventTypes array and generated secret. |
| 3. Push payloads reliably & securely | BullMQ queue (`event-delivery`) with retry (5 attempts, exponential backoff). Each POST includes HMAC SHA256 signature header `X-AlgoHire-Signature`. |
| 4. Delivery integrity (retry, caching, idempotency) | Caching active subscriptions per event type in Redis (`subs:type:<eventType>`). Idempotent create via `sourceKey`. Retry logic in worker with failure logging. Manual retry endpoint. |
| 5. Internal dashboard management & monitoring | Next.js pages: Subscriptions (CRUD create), Events (manual ingest), Delivery Logs (status & retry), Index (metrics & health). |
| 6. Proper DB + cache for scalability | PostgreSQL via Prisma for normalized models; Redis for subscription caching; optional in-memory fallback for dev. |
| 7. Authentication, validation, HMAC security | Validation with Zod. HMAC signing per subscription secret. Admin auth token (optional enhancement—if re-added, secure protected routes). |
| Inputs: Internal event requests | Ingest form + API endpoint. |
| Inputs: External webhook registration | Subscription API & dashboard form. |
| Inputs: Administrative actions | Delivery log retry endpoint; dashboard interface. |
| Processing: Validation & storage | Zod schemas + Prisma persistence. |
| Processing: Retrieve subscribers & queue | Lookup cached subs; queue jobs via BullMQ. |
| Processing: Cached data usage | Redis caching of subscription lists (TTL 60s). |
| Processing: Background workers & retries | Worker in `src/worker/dispatcher.ts` handles async delivery & retries. |
| Outputs: Structured event payloads | JSON body `{id,type,occurredAt,data}` + metadata headers. |
| Outputs: Delivery logs & audit | `DeliveryLog` persisted per attempt; dashboard table. |
| Outputs: Metrics & performance insights | Prometheus counters at `/api/metrics` + health endpoint summarizing DB/queue status. |

### High-Level Flow
1. Internal module emits event -> POST `/api/events`.
2. Service stores event, loads active subscriptions (cached) and enqueues delivery jobs.
3. Worker processes each job, signs payload, performs HTTP POST, records outcome.
4. Dashboard surfaces subscriptions, events (manual), delivery history, system health & metrics.

### Security Notes
Each subscription maintains a unique secret used for HMAC signing; receivers verify integrity. Extend with admin auth token to protect mutation endpoints in production.

### Idempotency Strategy
Events include optional `sourceKey`; duplicates return existing event without new deliveries (preventing downstream duplication).

### Reliability Enhancements
- Exponential backoff retries reduce load on transient failures.
- Manual retry allows operator intervention.
- Metrics provide visibility into success/failure ratios for alerting.

