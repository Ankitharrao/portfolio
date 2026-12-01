import { useId, useState } from "react";

// States and transitions exactly as in FreelanceEscrow.sol.
type State = "OPEN" | "FUNDED" | "SUBMITTED" | "APPROVED" | "DISPUTED" | "RESOLVED" | "CANCELLED";

interface Transition {
  fn: string;
  caller: "Client" | "Freelancer" | "Arbiter";
  to: State;
  effect: string;
}

const pos: Record<State, [number, number]> = {
  OPEN: [90, 90],
  FUNDED: [320, 90],
  SUBMITTED: [550, 90],
  APPROVED: [790, 90],
  DISPUTED: [550, 230],
  RESOLVED: [790, 230],
  CANCELLED: [90, 230],
};

const transitions: Record<State, Transition[]> = {
  OPEN: [
    { fn: "fundEscrow()", caller: "Client", to: "FUNDED", effect: "Sends ETH with the call; the amount is held by the contract." },
    { fn: "cancelContract()", caller: "Client", to: "CANCELLED", effect: "Only possible before any money is deposited." },
  ],
  FUNDED: [
    { fn: "submitWork(note)", caller: "Freelancer", to: "SUBMITTED", effect: "Records a submission note." },
  ],
  SUBMITTED: [
    {
      fn: "approveWork()",
      caller: "Client",
      to: "APPROVED",
      effect: "Status is set first, then the freelancer is paid the amount minus the platform fee (2% by default, capped at 10%).",
    },
    { fn: "raiseDispute(reason)", caller: "Client", to: "DISPUTED", effect: "Records the reason; funds stay locked." },
  ],
  DISPUTED: [
    {
      fn: "resolveDispute(pct)",
      caller: "Arbiter",
      to: "RESOLVED",
      effect: "Pays pct% to the freelancer and refunds the rest to the client. No fee is taken.",
    },
  ],
  APPROVED: [],
  RESOLVED: [],
  CANCELLED: [],
};

const notes: Partial<Record<State, string>> = {
  FUNDED:
    "This is the weak spot. Only the freelancer can move the contract on. If they never submit, the funds stay here: the deadline is stored but never checked, and cancelling is only allowed before funding.",
  DISPUTED: "The arbiter is a trusted third party — the contract owner unless the client names someone else.",
};

const edges: { from: State; to: State; label: string; path: string; lx: number; ly: number }[] = [
  { from: "OPEN", to: "FUNDED", label: "fundEscrow", path: "M155 90 L254 90", lx: 205, ly: 80 },
  { from: "FUNDED", to: "SUBMITTED", label: "submitWork", path: "M385 90 L484 90", lx: 435, ly: 80 },
  { from: "SUBMITTED", to: "APPROVED", label: "approveWork", path: "M615 90 L724 90", lx: 670, ly: 80 },
  { from: "SUBMITTED", to: "DISPUTED", label: "raiseDispute", path: "M550 112 L550 206", lx: 560, ly: 164 },
  { from: "DISPUTED", to: "RESOLVED", label: "resolveDispute", path: "M615 230 L724 230", lx: 670, ly: 220 },
  { from: "OPEN", to: "CANCELLED", label: "cancelContract", path: "M90 112 L90 206", lx: 100, ly: 164 },
];

const terminal = new Set<State>(["APPROVED", "RESOLVED", "CANCELLED"]);

export function EscrowStateMachine() {
  const [selected, setSelected] = useState<State>("FUNDED");
  const uid = useId();
  const outs = transitions[selected];

  return (
    <div className="grid gap-8">
      <div className="grid-paper min-w-0 overflow-x-auto rounded-lg border border-line p-4 sm:p-6">
        <svg viewBox="0 0 880 300" role="group" aria-labelledby={`${uid}-t`} className="block h-auto w-full" style={{ minWidth: 640 }}>
          <title id={`${uid}-t`}>Escrow contract state machine. Select a state to see its transitions.</title>
          <defs>
            <marker id={`${uid}-arrow`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 L8 4 L0 8 z" fill="rgb(232 227 234 / 0.45)" />
            </marker>
          </defs>

          {edges.map((e) => {
            const active = e.from === selected;
            return (
              <g key={e.label}>
                <path
                  d={e.path}
                  fill="none"
                  stroke={active ? "var(--color-accent)" : "rgb(232 227 234 / 0.2)"}
                  strokeWidth={active ? 1.75 : 1.25}
                  markerEnd={`url(#${uid}-arrow)`}
                  style={{ transition: "stroke 250ms var(--ease-out-strong)" }}
                />
                <text
                  x={e.lx}
                  y={e.ly}
                  textAnchor={e.from === "SUBMITTED" && e.to === "DISPUTED" || e.to === "CANCELLED" ? "start" : "middle"}
                  className={`font-mono ${active ? "fill-ivory" : "fill-mist"}`}
                  fontSize={11}
                >
                  {e.label}
                </text>
              </g>
            );
          })}

          {(Object.keys(pos) as State[]).map((s) => {
            const [x, y] = pos[s];
            const isSel = s === selected;
            return (
              <g
                key={s}
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`${s}${terminal.has(s) ? " (final state)" : ""}`}
                onClick={() => setSelected(s)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(s);
                  }
                }}
                className="escrow-state cursor-pointer outline-none"
              >
                <rect
                  x={x - 64}
                  y={y - 22}
                  width={128}
                  height={44}
                  rx={terminal.has(s) ? 22 : 6}
                  fill="var(--color-ink)"
                  stroke={isSel ? "var(--color-accent)" : "rgb(232 227 234 / 0.25)"}
                  strokeWidth={isSel ? 2 : 1}
                  style={{ transition: "stroke 250ms var(--ease-out-strong)" }}
                />
                <text x={x} y={y + 5} textAnchor="middle" className="fill-ivory font-mono" fontSize={13} letterSpacing="0.06em">
                  {s}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div aria-live="polite" className="max-w-3xl">
        <p className="label">State</p>
        <p className="mt-1 font-mono text-xl tracking-wide">{selected}</p>
        {outs.length === 0 ? (
          <p className="mt-4 text-sm text-mist">Final state — no function can move the contract out of it.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {outs.map((t) => (
              <li key={t.fn} className="border-l border-accent/60 pl-4 text-sm">
                <p className="font-mono text-ivory">
                  {t.fn} <span className="text-mist">→ {t.to}</span>
                </p>
                <p className="mt-0.5 font-mono text-xs uppercase tracking-wider text-mist">Caller: {t.caller}</p>
                <p className="mt-1.5 text-mist">{t.effect}</p>
              </li>
            ))}
          </ul>
        )}
        {notes[selected] && <p className="mt-5 border-t border-line pt-4 text-sm text-ivory/90">{notes[selected]}</p>}
      </div>
    </div>
  );
}
