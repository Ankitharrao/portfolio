import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

import type { CapabilityStatus, Source } from "~/content/schema";

/** Margin annotation: "02 / Selected work". */
export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
  return (
    <p className="label flex gap-3">
      <span className="text-ivory/50 tabular-nums">{index}</span>
      <span aria-hidden className="text-ivory/25">
        /
      </span>
      <span>{children}</span>
    </p>
  );
}

const sourceText: Record<Source, string> = {
  code: "Verified in code",
  self: "Self-reported",
  paper: "From the paper",
  chain: "Verified on-chain",
  public: "Public profile",
};

/** Small mono tag saying where a claim comes from. */
export function SourceTag({ source }: { source: Source }) {
  return (
    <span className="font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-mist/80" title={sourceText[source]}>
      {sourceText[source]}
    </span>
  );
}

const statusStyle: Record<CapabilityStatus, { text: string; cls: string; mark: string }> = {
  implemented: { text: "Built", cls: "text-ivory border-line-strong", mark: "●" },
  simulated: { text: "Simulated", cls: "text-mist border-line-strong border-dashed", mark: "◐" },
  planned: { text: "Planned", cls: "text-mist/80 border-line border-dashed", mark: "○" },
  disabled: { text: "Off in repo", cls: "text-mist border-line-strong border-dashed", mark: "◌" },
};

export function StatusPill({ status }: { status: CapabilityStatus }) {
  const s = statusStyle[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.06em] ${s.cls}`}
    >
      <span aria-hidden className="text-[0.625rem] leading-none">
        {s.mark}
      </span>
      {s.text}
    </span>
  );
}

export function ExternalLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`group inline-flex items-baseline gap-1 ${className}`}>
      <span className="link-draw">{children}</span>
      <ArrowUpRight
        aria-hidden
        className="size-3.5 translate-y-0.5 opacity-60 transition-transform duration-200 ease-out group-hover:-translate-y-0 group-hover:translate-x-0.5 group-hover:opacity-100"
        strokeWidth={1.75}
      />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

export function Stack({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-mist" aria-label="Technologies">
      {items.map((t, i) => (
        <li key={t} className="flex items-center gap-3">
          {t}
          {i < items.length - 1 && (
            <span aria-hidden className="text-ivory/20">
              ·
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
