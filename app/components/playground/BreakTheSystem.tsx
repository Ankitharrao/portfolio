import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Copy, RotateCcw, Send, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { CAPACITY, REFILL_PER_SEC, Simulator, type Msg, type Snapshot, type Stage } from "./sim";

const VISIBLE = 12;

const chipStyle: Record<Stage, string> = {
  pending: "border border-dashed border-signal/70 text-signal",
  queued: "border border-line-strong text-ivory",
  processing: "bg-accent text-ink",
  sent: "border border-accent/60 text-accent",
  dlq: "bg-signal/90 text-ink",
  limited: "border border-line-strong text-mist line-through",
};

function Chip({ m }: { m: Msg }) {
  return (
    <motion.li
      layout
      layoutId={`msg-${m.id}`}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.6 }}
      className={`grid h-7 min-w-11 place-items-center rounded-md px-2 font-mono text-xs tabular-nums ${chipStyle[m.stage]}`}
      title={m.failOpen ? "Delivered without a rate-limit check (fail-open)" : undefined}
    >
      #{m.id}
      {m.failOpen && <span className="sr-only"> (fail-open)</span>}
    </motion.li>
  );
}

function Column({
  title,
  hint,
  items,
  down,
  emphasis,
}: {
  title: string;
  hint: string;
  items: Msg[];
  down?: boolean;
  emphasis?: "accent" | "signal";
}) {
  const shown = items.slice(-VISIBLE);
  const hidden = items.length - shown.length;
  return (
    <div
      className={`flex min-h-44 min-w-0 flex-col rounded-xl border p-4 transition-colors duration-300 ${
        down ? "border-signal/50 bg-signal/[0.04]" : "border-line bg-ink/60"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className={`label ${emphasis === "accent" ? "text-accent" : emphasis === "signal" ? "text-signal" : ""}`}>{title}</p>
        <span className="font-mono text-xs tabular-nums text-mist">{items.length}</span>
      </div>
      <p className="mt-1 text-xs text-mist/80">{down ? "unavailable" : hint}</p>
      <ul className="mt-3 flex flex-wrap content-start gap-1.5">
        <AnimatePresence initial={false}>
          {shown.map((m) => (
            <Chip key={m.id} m={m} />
          ))}
        </AnimatePresence>
        {hidden > 0 && <li className="grid h-7 place-items-center px-1 font-mono text-xs text-mist">+{hidden}</li>}
      </ul>
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="press flex min-h-11 items-center justify-between gap-4 rounded-full border border-line-strong py-1.5 pl-4 pr-1.5 text-sm transition-colors hover:border-accent"
    >
      {label}
      <span
        className={`flex h-8 w-16 items-center rounded-full px-1 font-mono text-[0.625rem] uppercase tracking-wider transition-colors duration-200 ${
          on ? "bg-accent text-ink" : "bg-signal/90 text-ink"
        }`}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 34 }}
          className={`grid h-6 w-7 place-items-center rounded-full bg-ink text-ivory ${on ? "ml-auto" : ""}`}
        >
          {on ? "up" : "off"}
        </motion.span>
      </span>
    </button>
  );
}

function Bucket({ tokens, redisUp }: { tokens: number; redisUp: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-ink/60 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="label">Token bucket · Redis</p>
        <p className="font-mono text-xs tabular-nums text-mist">
          {redisUp ? `${tokens.toFixed(2)} / ${CAPACITY}` : "fail-open"}
        </p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {Array.from({ length: CAPACITY }, (_, i) => {
          const fill = redisUp ? Math.max(0, Math.min(1, tokens - i)) : 0;
          return (
            <div key={i} className="relative h-9 flex-1 overflow-hidden rounded-md border border-line-strong">
              <div
                className="absolute inset-y-0 left-0 bg-accent"
                style={{ width: `${fill * 100}%`, opacity: fill >= 1 ? 1 : 0.55 }}
              />
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-mist/80">
        {redisUp
          ? `Refills ${REFILL_PER_SEC} token/s here (sped up — production is 5 per hour).`
          : "Redis is down: every message skips the check and is logged as FAIL-OPEN."}
      </p>
    </div>
  );
}

export function BreakTheSystem() {
  const sim = useRef<Simulator | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [inView, setInView] = useState(false);

  if (!sim.current && typeof window !== "undefined") sim.current = new Simulator();

  const refresh = useCallback(() => {
    if (sim.current) setSnap(sim.current.snapshot(performance.now()));
  }, []);

  useEffect(() => {
    refresh();
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [refresh]);

  // Run the simulation only while it's on screen
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    let lastPaint = 0;
    const loop = (now: number) => {
      sim.current?.tick(now);
      if (now - lastPaint > 50) {
        lastPaint = now;
        refresh();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [inView, refresh]);

  const act = (fn: (s: Simulator, now: number) => void) => () => {
    if (!sim.current) return;
    fn(sim.current, performance.now());
    refresh();
  };

  const burst = () => {
    for (let i = 0; i < 10; i++) {
      window.setTimeout(act((s, now) => s.send(now)), i * 70);
    }
  };

  const reset = () => {
    sim.current = new Simulator();
    refresh();
  };

  const s = snap;
  const by = (stage: Stage) => (s ? s.messages.filter((m) => m.stage === stage) : []);
  const w = s?.worker;
  const workerMsg = w && w.kind !== "idle" ? s?.messages.find((m) => m.id === w.msg) : undefined;
  const backoffLeft = w?.kind === "backoff" && s ? Math.max(0, w.until - s.now) : 0;

  const statusText = !s
    ? "Starting…"
    : !s.kafkaUp && w?.kind === "idle"
      ? "Waiting — can't consume while Kafka is down"
      : w?.kind === "rate-check"
        ? `#${w.msg} checking the token bucket`
        : w?.kind === "delivering"
          ? `#${w.msg} calling SES · attempt ${workerMsg?.attempt ?? 1} of 3`
          : w?.kind === "backoff"
            ? `#${w.msg} backing off · ${(backoffLeft / 1000).toFixed(1)} s — messages behind it wait`
            : "Idle — send something";

  const stats = s?.stats;

  return (
    <div ref={root} className="rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:p-8">
      {/* Controls */}
      <div className="grid gap-6 xl:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={act((sim, now) => sim.send(now))}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-ink hover:brightness-110"
          >
            <Send className="size-4" aria-hidden />
            Send notification
          </button>
          <button
            type="button"
            onClick={burst}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-5 text-sm hover:border-accent"
          >
            <Zap className="size-4" aria-hidden />
            Burst ×10
          </button>
          <button
            type="button"
            onClick={act((sim, now) => sim.sendDuplicate(now))}
            disabled={!s?.lastKey}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-5 text-sm hover:border-accent disabled:opacity-40"
          >
            <Copy className="size-4" aria-hidden />
            Resend same key
          </button>
          <button
            type="button"
            onClick={reset}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-mist hover:text-ivory"
          >
            <RotateCcw className="size-4" aria-hidden />
            Reset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Toggle label="Kafka" on={s?.kafkaUp ?? true} onChange={(v) => act((sim) => sim.setKafka(v))()} />
          <Toggle label="Redis" on={s?.redisUp ?? true} onChange={(v) => act((sim) => sim.setRedis(v))()} />
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Bucket tokens={s?.tokens ?? CAPACITY} redisUp={s?.redisUp ?? true} />
        <div className="rounded-xl border border-line bg-ink/60 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="ses-fail" className="label">
              SES failure rate
            </label>
            <span className="font-mono text-xs tabular-nums text-mist">{Math.round((s?.failRate ?? 0) * 100)}%</span>
          </div>
          <input
            id="ses-fail"
            type="range"
            min={0}
            max={100}
            step={10}
            value={Math.round((s?.failRate ?? 0) * 100)}
            onChange={(e) => {
              if (sim.current) sim.current.failRate = Number(e.target.value) / 100;
              refresh();
            }}
            className="mt-4 h-9 w-full cursor-pointer accent-[var(--color-accent)]"
          />
          <p className="mt-1 text-xs text-mist/80">Each delivery attempt fails with this probability.</p>
        </div>
      </div>

      {/* Pipeline */}
      <LayoutGroup>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Column title="Postgres" hint="stuck PENDING" items={by("pending")} emphasis={by("pending").length ? "signal" : undefined} />
          <Column title="Kafka" hint="notifications.email" items={by("queued")} down={s ? !s.kafkaUp : false} />
          <Column title="Email worker" hint="one at a time" items={by("processing")} />
          <Column title="Sent" hint="via SES" items={by("sent")} emphasis="accent" />
          <Column title="Dead letters" hint="after 3 attempts" items={by("dlq")} emphasis={by("dlq").length ? "signal" : undefined} />
          <Column title="Rate limited" hint="bucket empty" items={by("limited")} />
        </div>
      </LayoutGroup>

      <p className="mt-4 flex items-center gap-2 font-mono text-xs text-mist" aria-live="polite">
        <span
          className={`inline-block size-2 rounded-full ${w?.kind === "idle" ? "bg-line-strong" : w?.kind === "backoff" ? "bg-signal" : "bg-accent"}`}
        />
        {statusText}
      </p>

      {/* Counters + log */}
      <div className="mt-6 grid gap-6 border-t border-line pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {[
            ["Accepted", stats?.accepted],
            ["Sent", stats?.sent],
            ["Retries", stats?.retries],
            ["Dead letters", stats?.dlq],
            ["Rate limited", stats?.limited],
            ["Deduplicated", stats?.deduplicated],
            ["Stuck pending", stats?.pending],
            ["Fail-open", stats?.failOpen],
          ].map(([k, v]) => (
            <div key={k as string}>
              <dt className="label">{k}</dt>
              <dd className="mt-1 font-display text-3xl tabular-nums leading-none">{v ?? 0}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="label">Event log</p>
          <ol className="mt-3 space-y-1.5 font-mono text-xs leading-relaxed">
            {(s?.log ?? []).map((l, i) => (
              <li
                key={l.id}
                className={`${i === 0 ? "" : "opacity-70"} ${
                  l.tone === "ok" ? "text-accent" : l.tone === "fail" ? "text-signal" : l.tone === "warn" ? "text-signal/80" : "text-mist"
                }`}
              >
                {l.text}
              </li>
            ))}
            {s && s.log.length === 0 && <li className="text-mist">Nothing yet. Press “Send notification”.</li>}
          </ol>
        </div>
      </div>
    </div>
  );
}
