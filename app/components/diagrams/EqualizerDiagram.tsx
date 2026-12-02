import { useCallback, useEffect, useId, useRef, useState } from "react";

// Mirrors lib/audio/equalizer_controller.dart in Ankitharrao/bose-eq-player.
// Hardware bands are the test phone's (Samsung, Android 14): five bands,
// −15…+15 dB. Sliders own hardware bands by centre frequency, not index.
type Slider = "low" | "mid" | "high";
type Mode = "release" | "200" | "100" | "every";

const HW = [
  { hz: 60, range: "30–120 Hz" },
  { hz: 230, range: "120–460 Hz" },
  { hz: 910, range: "460–1800 Hz" },
  { hz: 3600, range: "1.8–7 kHz" },
  { hz: 14000, range: "7–20 kHz" },
] as const;

const sliderFor = (hz: number): Slider => (hz < 500 ? "low" : hz < 2000 ? "mid" : "high");
const SLIDERS: { key: Slider; label: string; rule: string }[] = [
  { key: "low", label: "Low", rule: "< 500 Hz" },
  { key: "mid", label: "Mid", rule: "500–2000 Hz" },
  { key: "high", label: "High", rule: "> 2000 Hz" },
];

// Results recorded by ear on the device (README, "Challenges").
const MODES: { key: Mode; label: string; interval: number | null; result: string; clean: boolean }[] = [
  { key: "release", label: "On release", interval: null, result: "Clean — shipped", clean: true },
  { key: "200", label: "Every 200 ms", interval: 200, result: "Slight crackle", clean: false },
  { key: "100", label: "Every 100 ms", interval: 100, result: "Crackle, worse than 200 ms", clean: false },
  { key: "every", label: "Every movement", interval: 0, result: "Crackle — the original bug", clean: false },
];

const PRESETS: { name: string; gains: Record<Slider, number> }[] = [
  { name: "Flat", gains: { low: 0, mid: 0, high: 0 } },
  { name: "Bass", gains: { low: 6, mid: 0, high: -1 } },
  { name: "Vocal", gains: { low: -2, mid: 4, high: 1 } },
  { name: "Treble", gains: { low: -1, mid: 0, high: 6 } },
  { name: "Warm", gains: { low: 3, mid: 1, high: -2 } },
];

const MAX_DB = 15;
/** Home-page card only: a decorative shape, not a preset. */
const PREVIEW_GAINS: Record<Slider, number> = { low: 10, mid: -6, high: 8 };

// ── Geometry ────────────────────────────────────────────────
const W = 880;
const H = 300;
const X0 = 50;
const X1 = 850;
const Y0 = 150; // 0 dB
const PX_PER_DB = 7;
const logX = (hz: number) => X0 + ((Math.log10(hz) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20))) * (X1 - X0);
const dbY = (db: number) => Y0 - db * PX_PER_DB;

/** Illustrative curve: one bump per hardware band, in log-frequency space. */
function curvePath(gains: number[]) {
  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const lg = Math.log10(20) + (i / 120) * (Math.log10(20000) - Math.log10(20));
    let db = 0;
    HW.forEach((b, j) => {
      const d = (lg - Math.log10(b.hz)) / 0.28;
      db += gains[j] * Math.exp(-d * d);
    });
    db = Math.max(-MAX_DB, Math.min(MAX_DB, db));
    pts.push(`${i === 0 ? "M" : "L"}${logX(10 ** lg).toFixed(1)} ${dbY(db).toFixed(1)}`);
  }
  return pts.join(" ");
}

function Graph({
  target,
  applied,
  crackle,
  uid,
}: {
  target: Record<Slider, number>;
  applied: number[];
  crackle: boolean;
  uid: string;
}) {
  const groups: { s: Slider; from: number; to: number }[] = [
    { s: "low", from: 20, to: 500 },
    { s: "mid", from: 500, to: 2000 },
    { s: "high", from: 2000, to: 20000 },
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${uid}-t`} className="block h-auto w-full" style={{ minWidth: 560 }}>
      <title id={`${uid}-t`}>
        Five hardware equalizer bands grouped under three sliders. Solid bars are what the hardware has; outlines are where the
        sliders are.
      </title>

      {groups.map((g, i) => (
        <g key={g.s}>
          <rect
            x={logX(g.from)}
            y={30}
            width={logX(g.to) - logX(g.from)}
            height={240}
            fill={i === 1 ? "rgb(243 240 234 / 0.03)" : "transparent"}
          />
          <text x={(logX(g.from) + logX(g.to)) / 2} y={22} textAnchor="middle" className="fill-mist font-mono" fontSize={11} letterSpacing="0.12em">
            {g.s.toUpperCase()}
          </text>
        </g>
      ))}

      {[MAX_DB, 0, -MAX_DB].map((db) => (
        <g key={db}>
          <line x1={X0} x2={X1} y1={dbY(db)} y2={dbY(db)} stroke={db === 0 ? "rgb(243 240 234 / 0.25)" : "rgb(243 240 234 / 0.08)"} strokeDasharray={db === 0 ? undefined : "3 5"} />
          <text x={X0 - 8} y={dbY(db) + 4} textAnchor="end" className="fill-mist font-mono" fontSize={10}>
            {db > 0 ? `+${db}` : db}
          </text>
        </g>
      ))}

      <path d={curvePath(applied)} fill="none" stroke="var(--color-accent)" strokeOpacity={0.55} strokeWidth={1.5} />

      {HW.map((b, i) => {
        const x = logX(b.hz);
        const t = target[sliderFor(b.hz)];
        const a = applied[i];
        const pending = Math.abs(t - a) > 0.01;
        return (
          <g key={b.hz}>
            <rect
              x={x - 13}
              y={Math.min(dbY(a), Y0)}
              width={26}
              height={Math.max(Math.abs(a) * PX_PER_DB, 1.5)}
              rx={3}
              fill={crackle ? "var(--color-signal)" : "var(--color-accent)"}
              style={{ transition: "y 120ms var(--ease-out-strong), height 120ms var(--ease-out-strong), fill 150ms" }}
            />
            {pending && (
              <rect
                x={x - 16}
                y={Math.min(dbY(t), Y0)}
                width={32}
                height={Math.max(Math.abs(t) * PX_PER_DB, 1.5)}
                rx={4}
                fill="none"
                stroke="var(--color-ivory)"
                strokeOpacity={0.7}
                strokeDasharray="4 3"
              />
            )}
            <text x={x} y={290} textAnchor="middle" className="fill-mist font-mono" fontSize={10}>
              {b.hz >= 1000 ? `${b.hz / 1000}k` : b.hz} Hz
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function EqualizerDiagram({ preview = false }: { preview?: boolean }) {
  const uid = useId();
  const [target, setTarget] = useState<Record<Slider, number>>(
    preview ? PREVIEW_GAINS : { low: 0, mid: 0, high: 0 },
  );
  const [applied, setApplied] = useState<number[]>(() => HW.map((b) => (preview ? PREVIEW_GAINS[sliderFor(b.hz)] : 0)));
  const [mode, setMode] = useState<Mode>("release");
  const [writes, setWrites] = useState(0);
  const [crackleUntil, setCrackleUntil] = useState(0);
  const [, force] = useState(0);

  const targetRef = useRef(target);
  targetRef.current = target;
  const appliedRef = useRef(applied);
  appliedRef.current = applied;
  const dragging = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const crackleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (crackleTimer.current) clearTimeout(crackleTimer.current);
    },
    [],
  );

  /** commit(): one setGain per hardware band whose slider moved. */
  const commit = useCallback(() => {
    const next = [...appliedRef.current];
    let n = 0;
    HW.forEach((b, i) => {
      const t = targetRef.current[sliderFor(b.hz)];
      if (next[i] !== t) {
        next[i] = t;
        n++;
      }
    });
    if (n === 0) return;
    appliedRef.current = next;
    setApplied(next);
    setWrites((w) => w + n);
    if (dragging.current) {
      // A hardware write while the finger is still moving: what crackled.
      setCrackleUntil(Date.now() + 260);
      if (crackleTimer.current) clearTimeout(crackleTimer.current);
      crackleTimer.current = setTimeout(() => force((x) => x + 1), 280);
    }
  }, []);

  const interval = MODES.find((m) => m.key === mode)!.interval;

  const onSlide = (s: Slider, db: number) => {
    const next = { ...targetRef.current, [s]: db };
    targetRef.current = next;
    setTarget(next);
    if (interval === null) return;
    if (interval === 0) commit();
    else if (!timer.current) {
      commit();
      timer.current = setTimeout(() => {
        timer.current = null;
        commit();
      }, interval);
    }
  };

  const endDrag = () => {
    dragging.current = false;
    commit();
  };

  const applyGains = (g: Record<Slider, number>) => {
    targetRef.current = g;
    setTarget(g);
    commit();
  };

  /** reset(): 0 dB on every hardware band — the phone didn't start flat. */
  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const flat = { low: 0, mid: 0, high: 0 };
    targetRef.current = flat;
    setTarget(flat);
    const zeros = HW.map(() => 0);
    appliedRef.current = zeros;
    setApplied(zeros);
    setWrites((w) => w + HW.length);
  };

  const crackle = Date.now() < crackleUntil;
  const current = MODES.find((m) => m.key === mode)!;

  if (preview) {
    return (
      <div aria-hidden>
        <Graph target={target} applied={applied} crackle={false} uid={uid} />
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <div className="grid-paper min-w-0 overflow-x-auto rounded-lg border border-line p-4 sm:p-6">
        <Graph target={target} applied={applied} crackle={crackle} uid={uid} />
        <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-wider text-mist">
          Solid: hardware gain · Dashed: slider, not yet written · Curve is an illustration
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="label">Sliders → hardware bands</p>
          <div className="mt-4 space-y-5">
            {SLIDERS.map(({ key, label, rule }) => {
              const owned = HW.filter((b) => sliderFor(b.hz) === key).length;
              return (
                <div key={key}>
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <label htmlFor={`${uid}-${key}`} className="font-medium">
                      {label} <span className="font-mono text-xs text-mist">{rule} · {owned} band{owned > 1 ? "s" : ""}</span>
                    </label>
                    <span className="font-mono tabular-nums text-ivory">
                      {target[key] > 0 ? "+" : ""}
                      {target[key].toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    id={`${uid}-${key}`}
                    type="range"
                    min={-MAX_DB}
                    max={MAX_DB}
                    step={0.5}
                    value={target[key]}
                    onPointerDown={() => (dragging.current = true)}
                    onKeyDown={() => (dragging.current = true)}
                    onChange={(e) => onSlide(key, Number(e.target.value))}
                    onPointerUp={endDrag}
                    onKeyUp={endDrag}
                    onBlur={endDrag}
                    className="mt-2 w-full accent-[var(--color-accent)]"
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => applyGains(p.gains)}
                className="press min-h-10 rounded-full border border-line-strong px-4 text-sm transition-colors duration-200 hover:border-accent hover:text-accent"
              >
                {p.name}
              </button>
            ))}
            <button
              type="button"
              onClick={reset}
              className="press min-h-10 rounded-full bg-ivory px-4 text-sm font-medium text-ink transition-[filter] duration-200 hover:brightness-90"
            >
              Reset
            </button>
          </div>
        </div>

        <div>
          <fieldset>
            <legend className="label">When to write the gain</legend>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {MODES.map((m) => (
                <label
                  key={m.key}
                  className={`press flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-center text-sm transition-colors duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                    mode === m.key ? "border-accent bg-accent/10 text-ivory" : "border-line-strong text-mist hover:text-ivory"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${uid}-mode`}
                    value={m.key}
                    checked={mode === m.key}
                    onChange={() => setMode(m.key)}
                    className="sr-only"
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>

          <dl className="mt-8 grid grid-cols-2 gap-6" aria-live="polite">
            <div>
              <dt className="label">Hardware writes</dt>
              <dd className={`mt-1 font-display text-4xl tabular-nums leading-none ${crackle ? "text-signal" : "text-ivory"}`}>{writes}</dd>
            </div>
            <div>
              <dt className="label">Heard on the device</dt>
              <dd className={`mt-2 text-sm ${current.clean ? "text-accent" : "text-signal"}`}>{current.result}</dd>
            </div>
          </dl>
          <p className="mt-6 border-t border-line pt-4 text-sm text-mist">
            {current.clean
              ? "The slider follows your finger, but nothing reaches the hardware until you let go — one write per band it owns. Low and High each own two bands; Mid owns one."
              : "Writes now happen mid-drag; each one flashes orange. On the phone, every one of these modes crackled, and faster rates crackled more."}{" "}
            Reset writes all five bands: this phone started at +3 dB on two of them.
          </p>
        </div>
      </div>
    </div>
  );
}
