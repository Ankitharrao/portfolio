import type { Project } from "../schema";

const REPO = "https://github.com/Ankitharrao/notification-service";
const file = (path: string) => `${REPO}/blob/main/${path}`;

// NOTE: the rate-limiter, test, CI and ADR claims below depend on the
// `portfolio-readiness` branch being merged into main before launch.

export const notificationService: Project = {
  slug: "notification-service",
  title: "Distributed Notification Service",
  kicker: "Backend · Distributed systems",
  year: "2026 — ongoing",
  role: "Solo — design, implementation, documentation",
  status: "Active development",
  stack: ["TypeScript", "Fastify", "Kafka", "Redis", "PostgreSQL", "Prisma", "AWS SES", "Docker", "Vitest"],
  summary:
    "One API call fans a notification out to email, SMS and push — through Kafka, with per-user rate limiting, retries and dead-letter queues.",
  facts: [
    {
      value: "5 of 50",
      label: "concurrent requests let through by the Redis token bucket — exactly its capacity, checked in CI",
      source: "code",
    },
    {
      value: "5 ADRs",
      label: "plus a design doc covering capacity, six failure scenarios and trade-offs",
      source: "code",
    },
    {
      value: "Real SES",
      label: "email delivery; SMS and push run the full pipeline with the provider call simulated",
      source: "code",
    },
  ],
  featured: true,
  diagram: "notification",
  problem: [
    "An application that notifies users on several channels has three ways to go wrong: sending twice, letting one slow provider hold up the others, and losing a notification when a worker or provider goes down.",
    "This service separates accepting a notification from delivering it. The API records the request and answers 202 straight away; independent workers per channel deliver from Kafka at their own pace, so an SMS outage can't hold up email.",
  ],
  architecture:
    "Pick a scenario and watch the request move through the system. Every component links to its source file. Dashed components are simulated or not built yet.",
  decisions: [
    {
      title: "Kafka over SQS",
      choice: "One topic per channel, keyed by user, with a dead-letter topic each.",
      why: "Replay. If a worker is down for two hours, its messages wait at the last committed offset instead of being lost. Per-channel topics keep one provider's outage from backing up the others.",
      cost: "Much more infrastructure to run. At the ~60 msg/s peak target, the case rests on replay and isolation, not throughput.",
      href: file("docs/adr/001-kafka-vs-sqs.md"),
    },
    {
      title: "A token bucket, in one Lua script",
      choice: "Per-user, per-channel bucket in a Redis hash; read, refill, consume and write happen in a single atomic script.",
      why: "The first version was INCR then EXPIRE — two round trips. A crash between them left a counter with no TTL and rate-limited that user forever. It also allowed double bursts at the window edge.",
      cost: "Logic in Lua is harder to debug, so it is covered by integration tests against a real Redis in CI.",
      href: file("docs/adr/003-redis-token-bucket.md"),
    },
    {
      title: "Fail open when Redis is down",
      choice: "If the limiter errors or takes more than 250 ms, deliver anyway and log the event.",
      why: "The service exists to deliver. Blocking every notification because the limiter is unavailable is worse than briefly exceeding a per-user limit. PostgreSQL is the opposite: without it idempotency can't be enforced, so it fails closed.",
      cost: "During a Redis outage the anti-spam guarantee is suspended.",
      href: file("docs/adr/005-fail-open-rate-limiting.md"),
    },
    {
      title: "At-least-once, with idempotency",
      choice: "Idempotency keys scoped per channel; the row is written as PENDING before the Kafka publish.",
      why: "Exactly-once is impossible end-to-end once an external provider is involved. Writing first means an accepted notification is never lost from the database, even if Kafka is down.",
      cost: "Occasional duplicates are possible until consumer-side idempotency is added.",
      href: file("docs/adr/004-at-least-once-delivery.md"),
    },
  ],
  capabilities: [
    { label: "POST /api/v1/notify — validation, per-channel fan-out, 202", status: "implemented", href: file("src/api/routes/notify.ts") },
    { label: "Idempotency keys, scoped per channel", status: "implemented", href: file("src/api/routes/notify.ts") },
    { label: "PENDING row written before the Kafka publish", status: "implemented", href: file("src/api/routes/notify.ts") },
    { label: "Email delivery through AWS SES v2, with templates", status: "implemented", href: file("src/workers/email.worker.ts") },
    { label: "Atomic token-bucket rate limiting, fails open", status: "implemented", href: file("src/rate-limit/token-bucket.ts") },
    { label: "Exponential backoff with jitter → dead-letter topic", status: "implemented", href: file("src/utils/backoff.ts") },
    { label: "Per-attempt delivery log in PostgreSQL", status: "implemented", href: file("prisma/schema.prisma") },
    { label: "Unit + Redis integration tests in CI", status: "implemented", href: `${REPO}/tree/main/tests` },
    { label: "SMS worker — Twilio call", status: "simulated", href: file("src/workers/sms.worker.ts") },
    { label: "Push worker — FCM call", status: "simulated", href: file("src/workers/push.worker.ts") },
    { label: "Republishing rows stuck in PENDING", status: "planned" },
    { label: "Consumer-side idempotency (skip if already SENT)", status: "planned" },
    { label: "User preferences and quiet hours", status: "planned", detail: "Schema exists; not enforced." },
    { label: "In-app channel over WebSockets", status: "planned" },
    { label: "Load test against the capacity target", status: "planned" },
  ],
  limitations: [
    "1M notifications/day is the design target in the HLD (≈12/s average, ≈60/s peak). It has not been load-tested.",
    "Retries sleep inside the Kafka consumer, so a failing message holds up the messages behind it on the same partition. A delay topic would remove that.",
    "If the Kafka publish fails, the row is kept as PENDING — but nothing republishes it yet.",
    "A worker that crashes right after a successful send can deliver a duplicate when Kafka redelivers the message.",
  ],
  lessons: [
    "INCR followed by EXPIRE looks atomic and isn't. Anything that must happen together in Redis belongs in one script.",
    "Writing the refill test exposed a floating-point bug: 720 000 ms × (5 ÷ 3 600 000) is 0.9999…, not 1, so a token that should have refilled didn't. Fixed with an epsilon and full-precision storage.",
  ],
  evidence: [
    { label: "Repository", href: REPO },
    { label: "High-level design", href: file("docs/HLD.md"), note: "Requirements, capacity, failure scenarios" },
    { label: "Architecture decision records", href: `${REPO}/tree/main/docs/adr` },
    { label: "Token bucket (Lua)", href: file("src/rate-limit/token-bucket.ts") },
    { label: "CI runs", href: `${REPO}/actions/workflows/ci.yml` },
  ],
  repo: REPO,
};
