// ─────────────────────────────────────────────────────────────
// In-browser simulation of the notification service's email path.
//
// It mirrors the real code's behaviour, not its infrastructure:
//  - API: idempotency check → write PENDING → publish → QUEUED
//    (if Kafka is down the row stays PENDING; nothing republishes it yet)
//  - One worker consumes messages in order (one partition)
//  - Token bucket: a TypeScript port of src/rate-limit/token-bucket.ts,
//    failing open when Redis is down
//  - Up to 3 delivery attempts with ≈1 s / ≈2 s backoff (±20 % jitter),
//    then the dead-letter topic
//
// Rate-limit refill is sped up for the demo (1 token / 2 s);
// production is 5 per hour.
// ─────────────────────────────────────────────────────────────

export const CAPACITY = 5;
export const REFILL_PER_SEC = 0.5;
const REFILL_PER_MS = REFILL_PER_SEC / 1000;
const EPSILON = 1e-9;
const MAX_ATTEMPTS = 3;
const RATE_CHECK_MS = 180;
const DELIVER_MS = 420;

export type Stage = "pending" | "queued" | "processing" | "sent" | "dlq" | "limited";

export interface Msg {
  id: number;
  key: string;
  stage: Stage;
  attempt: number;
  failOpen?: boolean;
}

export type Tone = "ok" | "fail" | "info" | "warn";
export interface LogLine {
  id: number;
  text: string;
  tone: Tone;
}

type WorkerPhase =
  | { kind: "idle" }
  | { kind: "rate-check"; msg: number; until: number }
  | { kind: "delivering"; msg: number; until: number }
  | { kind: "backoff"; msg: number; until: number; total: number };

export interface Snapshot {
  messages: Msg[];
  tokens: number;
  kafkaUp: boolean;
  redisUp: boolean;
  failRate: number;
  worker: WorkerPhase;
  now: number;
  log: LogLine[];
  stats: {
    accepted: number;
    deduplicated: number;
    sent: number;
    retries: number;
    dlq: number;
    limited: number;
    pending: number;
    failOpen: number;
  };
  lastKey: string | null;
}

/** Port of the Lua token bucket (same refill, epsilon and clamping). */
class TokenBucket {
  private tokens = CAPACITY;
  private ts: number | null = null;

  private refill(now: number) {
    if (this.ts === null) this.ts = now;
    const elapsed = Math.max(0, now - this.ts);
    this.tokens = Math.min(CAPACITY, this.tokens + elapsed * REFILL_PER_MS);
    this.ts = now;
  }

  consume(now: number) {
    this.refill(now);
    if (this.tokens + EPSILON >= 1) {
      this.tokens = Math.max(0, this.tokens - 1);
      return { allowed: true, retryAfterMs: 0 };
    }
    return { allowed: false, retryAfterMs: Math.ceil((1 - this.tokens) / REFILL_PER_MS) };
  }

  peek(now: number) {
    const elapsed = this.ts === null ? 0 : Math.max(0, now - this.ts);
    return Math.min(CAPACITY, this.tokens + elapsed * REFILL_PER_MS);
  }
}

function backoffMs(attempt: number) {
  const base = Math.pow(2, attempt - 1) * 1000;
  return Math.floor(base + base * 0.2 * (Math.random() * 2 - 1));
}

export class Simulator {
  private messages: Msg[] = [];
  private queue: number[] = [];
  private keys = new Map<string, number>();
  private bucket = new TokenBucket();
  private worker: WorkerPhase = { kind: "idle" };
  private log: LogLine[] = [];
  private nextId = 1;
  private nextLog = 1;
  private lastKey: string | null = null;
  kafkaUp = true;
  redisUp = true;
  failRate = 0;
  private stats = { accepted: 0, deduplicated: 0, sent: 0, retries: 0, dlq: 0, limited: 0, failOpen: 0 };

  private emit(text: string, tone: Tone = "info") {
    this.log.unshift({ id: this.nextLog++, text, tone });
    if (this.log.length > 7) this.log.pop();
  }

  private msg(id: number) {
    return this.messages.find((m) => m.id === id)!;
  }

  send(now: number, key?: string) {
    const k = key ?? `req-${this.nextId}`;
    // Idempotency check (per channel; this demo only uses email)
    const existing = this.keys.get(k);
    if (existing !== undefined) {
      this.stats.deduplicated++;
      this.emit(`Duplicate key “${k}” → returned #${existing}, nothing re-published`, "ok");
      return;
    }
    const id = this.nextId++;
    const m: Msg = { id, key: k, stage: "pending", attempt: 0 };
    this.messages.push(m);
    this.keys.set(k, id);
    this.lastKey = k;
    this.stats.accepted++;

    if (!this.kafkaUp) {
      this.emit(`#${id} 202 Accepted — Kafka down, row stays PENDING`, "warn");
      return;
    }
    m.stage = "queued";
    this.queue.push(id);
    this.emit(`#${id} 202 Accepted — published, QUEUED`);
    void now;
  }

  sendDuplicate(now: number) {
    if (this.lastKey) this.send(now, this.lastKey);
  }

  tick(now: number) {
    const w = this.worker;

    if (w.kind === "idle") {
      // The consumer can't read while the broker is down
      if (!this.kafkaUp || this.queue.length === 0) return;
      const id = this.queue.shift()!;
      this.msg(id).stage = "processing";
      this.worker = { kind: "rate-check", msg: id, until: now + RATE_CHECK_MS };
      return;
    }

    if (now < w.until) return;
    const m = this.msg(w.msg);

    if (w.kind === "rate-check") {
      if (!this.redisUp) {
        this.stats.failOpen++;
        m.failOpen = true;
        this.emit(`#${m.id} Redis unreachable → FAIL-OPEN, delivering anyway`, "warn");
      } else {
        const r = this.bucket.consume(now);
        if (!r.allowed) {
          m.stage = "limited";
          this.stats.limited++;
          this.emit(`#${m.id} Bucket empty → RATE_LIMITED (next token in ${(r.retryAfterMs / 1000).toFixed(1)} s)`, "fail");
          this.worker = { kind: "idle" };
          return;
        }
      }
      m.attempt = 1;
      this.worker = { kind: "delivering", msg: m.id, until: now + DELIVER_MS };
      return;
    }

    if (w.kind === "delivering") {
      const failed = Math.random() < this.failRate;
      if (!failed) {
        m.stage = "sent";
        this.stats.sent++;
        this.emit(`#${m.id} SES accepted on attempt ${m.attempt} → SENT`, "ok");
        this.worker = { kind: "idle" };
        return;
      }
      if (m.attempt >= MAX_ATTEMPTS) {
        m.stage = "dlq";
        this.stats.dlq++;
        this.emit(`#${m.id} attempt ${m.attempt} failed → dead-letter topic, FAILED`, "fail");
        this.worker = { kind: "idle" };
        return;
      }
      const wait = backoffMs(m.attempt);
      this.stats.retries++;
      this.emit(`#${m.id} attempt ${m.attempt} failed → retry in ${(wait / 1000).toFixed(1)} s`, "fail");
      this.worker = { kind: "backoff", msg: m.id, until: now + wait, total: wait };
      return;
    }

    if (w.kind === "backoff") {
      m.attempt++;
      this.worker = { kind: "delivering", msg: m.id, until: now + DELIVER_MS };
    }
  }

  setKafka(up: boolean) {
    this.kafkaUp = up;
    this.emit(up ? "Kafka back up — consumer resumes; PENDING rows are not republished (planned)" : "Kafka down — publishes fail, consumer stalls", up ? "ok" : "warn");
  }

  setRedis(up: boolean) {
    this.redisUp = up;
    this.emit(up ? "Redis back up — rate limiting resumes" : "Redis down — limiter will fail open", up ? "ok" : "warn");
  }

  snapshot(now: number): Snapshot {
    return {
      messages: this.messages.map((m) => ({ ...m })),
      tokens: this.redisUp ? this.bucket.peek(now) : 0,
      kafkaUp: this.kafkaUp,
      redisUp: this.redisUp,
      failRate: this.failRate,
      worker: { ...this.worker },
      now,
      log: [...this.log],
      stats: { ...this.stats, pending: this.messages.filter((m) => m.stage === "pending").length },
      lastKey: this.lastKey,
    };
  }
}
