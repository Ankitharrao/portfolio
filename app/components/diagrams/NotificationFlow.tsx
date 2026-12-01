import { FlowDiagram, type FlowEdge, type FlowNode, type FlowScenario, type FlowStep } from "./FlowDiagram";

const REPO = "https://github.com/Ankitharrao/notification-service/blob/main/";

// Layout on a 1000 × 480 canvas. Centre line y = 245.
const nodes: FlowNode[] = [
  { id: "client", x: 80, y: 245, w: 120, h: 56, label: "Client", sub: "your app" },
  { id: "api", x: 270, y: 245, w: 140, h: 64, label: "Fastify API", sub: "notify.ts", href: REPO + "src/api/routes/notify.ts" },
  { id: "kafka", x: 490, y: 245, w: 130, h: 230, label: "Kafka", sub: "topic per channel", href: REPO + "src/kafka/producer.ts" },
  { id: "redis", x: 710, y: 58, w: 140, h: 48, label: "Redis", sub: "token bucket", href: REPO + "src/rate-limit/token-bucket.ts" },
  { id: "email", x: 710, y: 155, w: 140, h: 56, label: "Email worker", sub: "email.worker.ts", href: REPO + "src/workers/email.worker.ts" },
  { id: "sms", x: 710, y: 245, w: 140, h: 56, label: "SMS worker", sub: "sms.worker.ts", href: REPO + "src/workers/sms.worker.ts" },
  { id: "push", x: 710, y: 335, w: 140, h: 56, label: "Push worker", sub: "push.worker.ts", href: REPO + "src/workers/push.worker.ts" },
  { id: "ses", x: 915, y: 155, w: 120, h: 48, label: "AWS SES", sub: "real delivery" },
  { id: "twilio", x: 915, y: 245, w: 120, h: 48, label: "Twilio", sub: "simulated", variant: "simulated" },
  { id: "fcm", x: 915, y: 335, w: 120, h: 48, label: "FCM", sub: "simulated", variant: "simulated" },
  { id: "pg", x: 410, y: 432, w: 420, h: 46, label: "PostgreSQL", sub: "notifications · delivery_logs", href: REPO + "prisma/schema.prisma" },
  { id: "dlq", x: 915, y: 432, w: 120, h: 46, label: "Dead letters", sub: "*.dlq topic" },
];

const edges: FlowEdge[] = [
  { id: "client-api", points: [[140, 245], [200, 245]] },
  { id: "api-pg", points: [[270, 277], [270, 409]] },
  { id: "api-kafka", points: [[340, 245], [425, 245]] },
  { id: "kafka-email", points: [[555, 155], [640, 155]] },
  { id: "kafka-sms", points: [[555, 245], [640, 245]] },
  { id: "kafka-push", points: [[555, 335], [640, 335]] },
  { id: "email-redis", points: [[710, 127], [710, 82]] },
  { id: "email-ses", points: [[780, 155], [855, 155]] },
  { id: "sms-twilio", points: [[780, 245], [855, 245]] },
  { id: "push-fcm", points: [[780, 335], [855, 335]] },
  { id: "email-pg", points: [[640, 170], [600, 170], [600, 409]] },
  { id: "email-dlq", points: [[780, 172], [808, 172], [808, 432], [855, 432]] },
  {
    id: "republish",
    points: [[490, 409], [490, 360]],
    variant: "planned",
    label: { text: "republish · planned", at: [500, 392], anchor: "start" },
  },
];

const accept: FlowStep[] = [
  { edge: "client-api", label: "POST /api/v1/notify — body validated with Zod" },
  { edge: "api-pg", label: "Idempotency check (when a key is sent), then INSERT the row as PENDING" },
  { edge: "api-kafka", label: "Publish to notifications.email, keyed by user" },
  { edge: "api-pg", label: "Publish succeeded — row updated to QUEUED" },
  { edge: "client-api", reverse: true, label: "202 Accepted — delivery happens asynchronously" },
  { edge: "kafka-email", label: "Email worker consumes the message" },
];

const scenarios: FlowScenario[] = [
  {
    id: "happy",
    label: "Send",
    description: "A normal email notification, end to end.",
    steps: [
      ...accept,
      { edge: "email-redis", label: "Token bucket: one token taken — allowed" },
      { edge: "email-ses", label: "SendEmail through AWS SES v2 — accepted" },
      { edge: "email-pg", label: "Log attempt 1 as SUCCESS, status → SENT" },
    ],
  },
  {
    id: "duplicate",
    label: "Duplicate request",
    description: "The client retries with the same idempotency key.",
    steps: [
      { edge: "client-api", label: "POST again with idempotencyKey “order-42”" },
      { edge: "api-pg", label: "Key “order-42:EMAIL” already exists" },
      { edge: "client-api", reverse: true, label: "202 with the existing notification — nothing re-published" },
    ],
  },
  {
    id: "ses-down",
    label: "SES outage",
    description: "The provider fails on every attempt.",
    steps: [
      ...accept,
      { edge: "email-redis", label: "Token bucket: allowed" },
      { edge: "email-ses", tone: "fail", label: "Attempt 1 fails" },
      { edge: "email-pg", label: "Log attempt 1 as FAILED, wait ≈1 s (±20% jitter)" },
      { edge: "email-ses", tone: "fail", label: "Attempt 2 fails" },
      { edge: "email-pg", label: "Log attempt 2 as FAILED, wait ≈2 s (±20% jitter)" },
      { edge: "email-ses", tone: "fail", label: "Attempt 3 fails — retries exhausted" },
      { edge: "email-dlq", label: "Publish to notifications.email.dlq for inspection" },
      { edge: "email-pg", label: "Status → FAILED" },
    ],
  },
  {
    id: "kafka-down",
    label: "Kafka down",
    description: "The broker is unreachable when the request arrives.",
    steps: [
      { edge: "client-api", label: "POST /api/v1/notify" },
      { edge: "api-pg", label: "INSERT the row as PENDING — written first, so it's durable" },
      { edge: "api-kafka", tone: "fail", down: ["kafka"], label: "Publish fails — broker unavailable" },
      { edge: "client-api", reverse: true, label: "202 — accepted; row stays PENDING" },
      {
        edge: "republish",
        tone: "planned",
        label: "A job republishes stuck PENDING rows when Kafka recovers",
      },
    ],
  },
  {
    id: "rate-limited",
    label: "Rate limited",
    description: "The user has used up their burst of five; tokens refill one every 12 minutes.",
    steps: [
      ...accept,
      { edge: "email-redis", tone: "fail", label: "Bucket empty — denied; next token in ≈12 min" },
      { edge: "email-pg", label: "Log RATE_LIMITED, status → FAILED" },
    ],
  },
];

export function NotificationFlow({ preview = false }: { preview?: boolean }) {
  return (
    <FlowDiagram
      title="Notification service architecture: client, Fastify API, Kafka, channel workers, Redis rate limiter, providers, PostgreSQL and dead-letter topics."
      width={1000}
      height={480}
      nodes={nodes}
      edges={edges}
      scenarios={scenarios}
      preview={preview}
      previewViewBox="190 20 640 380"
      minWidth={760}
    />
  );
}
