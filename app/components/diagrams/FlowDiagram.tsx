import { motion } from "motion/react";

import { useReducedMotionSafe } from "~/lib/use-reduced-motion";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────
// FlowDiagram — an SVG system diagram that can replay scenarios.
//
// A scenario is a list of steps; each step moves a single accent
// pulse along one edge (or marks a node). The step log beside the
// diagram is the accessible version: it lists every step in words,
// and under reduced motion the diagram simply shows the end state.
// ─────────────────────────────────────────────────────────────

type Pt = readonly [number, number];

export type NodeVariant = "default" | "simulated" | "planned" | "down" | "group";

export interface FlowNode {
  id: string;
  x: number; // centre
  y: number; // centre
  w: number;
  h: number;
  label: string;
  sub?: string;
  href?: string;
  variant?: NodeVariant;
}

export interface FlowEdge {
  id: string;
  points: readonly Pt[];
  variant?: "default" | "planned";
  label?: { text: string; at: Pt; anchor?: "start" | "middle" | "end" };
}

export type StepTone = "ok" | "fail" | "planned";

export interface FlowStep {
  edge?: string;
  reverse?: boolean;
  /** Mark a node instead of (or as well as) moving along an edge. */
  node?: string;
  label: string;
  tone?: StepTone;
  /** Nodes that become unavailable from this step on. */
  down?: string[];
}

export interface FlowScenario {
  id: string;
  label: string;
  description?: string;
  steps: FlowStep[];
  nodeVariants?: Record<string, NodeVariant>;
}

interface Props {
  title: string;
  width: number;
  height: number;
  nodes: FlowNode[];
  edges: FlowEdge[];
  scenarios: FlowScenario[];
  /** Static preview: no controls, full first scenario drawn. */
  preview?: boolean;
  minWidth?: number;
  stepMs?: number;
  /** Crop used for the static preview, e.g. "180 20 640 360". */
  previewViewBox?: string;
}

const PULSE_MS = 620;

function pathD(points: readonly Pt[]) {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
}

function keyframes(points: readonly Pt[]) {
  const seg = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  const total = seg.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const times = [0, ...seg.map((s) => (acc += s) / total)];
  return { xs: points.map((p) => p[0]), ys: points.map((p) => p[1]), times };
}

export function FlowDiagram({
  title,
  width,
  height,
  nodes,
  edges,
  scenarios,
  preview = false,
  minWidth = 720,
  stepMs = 1150,
  previewViewBox,
}: Props) {
  const reduce = useReducedMotionSafe();
  const uid = useId();
  const [scenarioId, setScenarioId] = useState(scenarios[0].id);
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];
  const steps = scenario.steps;

  // -1 = not started. Preview and reduced motion show the end state.
  const [cursor, setCursor] = useState(preview ? steps.length - 1 : -1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const edgeById = useMemo(() => new Map(edges.map((e) => [e.id, e])), [edges]);

  const select = (id: string) => {
    const next = scenarios.find((s) => s.id === id) ?? scenarios[0];
    setScenarioId(id);
    setCursor(reduce ? next.steps.length - 1 : 0);
    setPlaying(!reduce);
  };

  const step = useCallback(() => {
    setCursor((c) => {
      if (c >= steps.length - 1) {
        setPlaying(false);
        return c;
      }
      return c + 1;
    });
  }, [steps.length]);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setTimeout(step, cursor < 0 ? 0 : stepMs);
    return () => window.clearTimeout(timer.current);
  }, [playing, cursor, step, stepMs]);

  useEffect(() => {
    if (cursor >= steps.length - 1) setPlaying(false);
  }, [cursor, steps.length]);

  const done = steps.slice(0, Math.max(cursor, 0));
  const current = cursor >= 0 ? steps[cursor] : undefined;

  const downNodes = new Set(steps.slice(0, cursor + 1).flatMap((s) => s.down ?? []));
  const visitedEdges = new Map<string, StepTone>();
  for (const s of done) if (s.edge) visitedEdges.set(s.edge, s.tone ?? "ok");

  const variantOf = (n: FlowNode): NodeVariant =>
    downNodes.has(n.id) ? "down" : (scenario.nodeVariants?.[n.id] ?? n.variant ?? "default");

  const finished = cursor >= steps.length - 1;
  const titleId = `${uid}-title`;

  const svg = (
    <svg
      viewBox={preview && previewViewBox ? previewViewBox : `0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={titleId}
      className="block h-auto w-full"
      style={{ minWidth: preview ? undefined : minWidth }}
    >
      <title id={titleId}>{title}</title>

      {/* Edges */}
      {edges.map((e) => {
        const tone = visitedEdges.get(e.id);
        const isCurrent = current?.edge === e.id;
        const planned = e.variant === "planned";
        return (
          <g key={e.id}>
            <path
              d={pathD(e.points)}
              fill="none"
              stroke={
                isCurrent
                  ? "var(--color-accent)"
                  : tone === "fail"
                    ? "rgb(255 90 31 / 0.6)"
                    : tone
                      ? "rgb(200 255 61 / 0.42)"
                    : planned
                      ? "rgb(232 227 234 / 0.22)"
                      : "rgb(232 227 234 / 0.16)"
              }
              strokeWidth={isCurrent || tone ? 1.75 : 1.25}
              strokeDasharray={planned ? "5 5" : undefined}
              strokeLinejoin="round"
              style={{ transition: "stroke 300ms var(--ease-out-strong)" }}
            />
            {e.label && (
              <text
                x={e.label.at[0]}
                y={e.label.at[1]}
                textAnchor={e.label.anchor ?? "middle"}
                className="fill-mist font-mono"
                fontSize={11}
              >
                {e.label.text}
              </text>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {nodes.map((n) => {
        const v = variantOf(n);
        const active = current?.node === n.id;
        const rect = (
          <g
            className="diagram-node"
            opacity={v === "down" ? 0.38 : v === "planned" ? 0.7 : 1}
            style={{ transition: "opacity 300ms var(--ease-out-strong)" }}
          >
            <rect
              x={n.x - n.w / 2}
              y={n.y - n.h / 2}
              width={n.w}
              height={n.h}
              rx={6}
              fill={v === "group" ? "transparent" : "var(--color-ink)"}
              stroke={active ? "var(--color-accent)" : "rgb(232 227 234 / 0.22)"}
              strokeWidth={active ? 1.75 : 1}
              strokeDasharray={v === "simulated" || v === "planned" || v === "group" ? "4 4" : undefined}
              style={{ transition: "stroke 300ms var(--ease-out-strong)" }}
            />
            <text
              x={n.x}
              y={n.sub ? n.y - 3 : n.y + 5}
              textAnchor="middle"
              className="fill-ivory font-sans"
              fontSize={15}
              fontWeight={500}
            >
              {n.label}
            </text>
            {(n.sub || v === "down") && (
              <text x={n.x} y={n.y + 15} textAnchor="middle" className="fill-mist font-mono" fontSize={11}>
                {v === "down" ? "unavailable" : n.sub}
              </text>
            )}
          </g>
        );
        return n.href && !preview ? (
          <a key={n.id} href={n.href} target="_blank" rel="noreferrer" className="diagram-link">
            <title>{`${n.label} — view source`}</title>
            {rect}
          </a>
        ) : (
          <g key={n.id}>{rect}</g>
        );
      })}

      {/* Failure marks on visited edges */}
      {steps.slice(0, cursor + 1).map((s, i) => {
        if (s.tone !== "fail" || !s.edge) return null;
        const e = edgeById.get(s.edge);
        if (!e) return null;
        const end = s.reverse ? e.points[0] : e.points[e.points.length - 1];
        const prev = s.reverse ? e.points[1] : e.points[e.points.length - 2];
        // place the × a little before the target
        const t = 0.72;
        const x = prev[0] + (end[0] - prev[0]) * t;
        const y = prev[1] + (end[1] - prev[1]) * t;
        return (
          <g key={`fail-${i}`} transform={`translate(${x} ${y})`}>
            <circle r={8} fill="var(--color-ink)" stroke="var(--color-signal)" />
            <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="var(--color-signal)" strokeWidth={1.75} />
          </g>
        );
      })}

      {/* The pulse — the one accent element */}
      {current?.edge && !preview && (() => {
        const e = edgeById.get(current.edge!);
        if (!e) return null;
        const pts = current.reverse ? [...e.points].reverse() : e.points;
        const { xs, ys, times } = keyframes(pts);
        const end = pts[pts.length - 1];
        return reduce ? (
          <circle cx={end[0]} cy={end[1]} r={5} fill="var(--color-accent)" />
        ) : (
          <motion.circle
            key={`${scenario.id}-${cursor}`}
            r={5}
            fill="var(--color-accent)"
            initial={{ cx: xs[0], cy: ys[0], opacity: 0 }}
            animate={{ cx: xs, cy: ys, opacity: 1 }}
            transition={{
              duration: PULSE_MS / 1000,
              times,
              ease: [0.65, 0, 0.35, 1],
              opacity: { duration: 0.12 },
            }}
          />
        );
      })()}
    </svg>
  );

  if (preview) return svg;

  return (
    <div>
      <div className="min-w-0">
        {/* Scenario picker */}
        <div role="group" aria-label="Scenarios" className="flex flex-wrap gap-2">
          {scenarios.map((s) => {
            const selected = s.id === scenario.id && cursor >= 0;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={selected}
                onClick={() => select(s.id)}
                className={`press min-h-11 rounded-full border px-4 text-sm transition-colors duration-200 ${
                  selected
                    ? "border-accent bg-accent/20 text-ivory"
                    : "border-line-strong text-mist hover:border-accent hover:text-ivory"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="grid-paper mt-5 overflow-x-auto rounded-lg border border-line p-4 sm:p-6">{svg}</div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (finished) {
                setCursor(0);
                setPlaying(!reduce);
              } else if (cursor < 0) {
                select(scenario.id);
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm hover:border-accent"
          >
            {finished ? (
              <RotateCcw className="size-4" aria-hidden />
            ) : playing ? (
              <Pause className="size-4" aria-hidden />
            ) : (
              <Play className="size-4" aria-hidden />
            )}
            {finished ? "Replay" : playing ? "Pause" : cursor < 0 ? "Play" : "Resume"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              cursor < 0 ? setCursor(0) : step();
            }}
            disabled={finished}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-mist hover:text-ivory disabled:opacity-40"
          >
            <StepForward className="size-4" aria-hidden />
            Step
          </button>
        </div>
      </div>

      {/* Step log — the readable, accessible version of the diagram */}
      <div className="mt-8 max-w-3xl">
        <p className="label">{scenario.label}</p>
        {scenario.description && <p className="mt-2 text-sm text-mist">{scenario.description}</p>}
        <ol className="mt-4 space-y-2.5 border-l border-line pl-4 text-sm" aria-label="Steps">
          {steps.map((s, i) => {
            const state = i < cursor ? "done" : i === cursor ? "current" : "todo";
            return (
              <li
                key={i}
                aria-current={state === "current" ? "step" : undefined}
                className={`relative leading-snug transition-colors duration-300 ${
                  state === "todo" ? "text-mist/45" : state === "current" ? "text-ivory" : "text-mist"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute -left-[1.3rem] top-[0.45em] size-2 rounded-full transition-colors duration-300 ${
                    state === "current" ? "bg-accent" : state === "done" ? "bg-accent/40" : "bg-line-strong"
                  }`}
                />
                <span className="mr-2 font-mono text-xs tabular-nums text-mist/70">{String(i + 1).padStart(2, "0")}</span>
                {s.label}
                {s.tone === "fail" && <span className="sr-only"> (fails)</span>}
                {s.tone === "planned" && (
                  <span className="ml-2 font-mono text-[0.6875rem] uppercase tracking-wider text-mist">planned</span>
                )}
              </li>
            );
          })}
        </ol>
        <p aria-live="polite" className="sr-only">
          {current ? `Step ${cursor + 1} of ${steps.length}: ${current.label}` : ""}
        </p>
      </div>
    </div>
  );
}
