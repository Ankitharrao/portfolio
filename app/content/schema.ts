// ─────────────────────────────────────────────────────────────
// Content schema
//
// Every claim on the site carries where it comes from and what
// state it is in. A planned feature can't render as implemented
// without someone deliberately editing the data.
// ─────────────────────────────────────────────────────────────

/**
 * code  — verified by reading the public repository
 * self  — confirmed by Ankitha; not independently verifiable
 * paper — from the accepted CISC-2026 paper
 * chain — verified on-chain (Sepolia)
 * public — verified on a public profile (e.g. LeetCode)
 */
export type Source = "code" | "self" | "paper" | "chain" | "public";

export type CapabilityStatus = "implemented" | "simulated" | "planned" | "disabled";

export interface Fact {
  value: string;
  label: string;
  source: Source;
}

export interface Capability {
  label: string;
  status: CapabilityStatus;
  detail?: string;
  href?: string;
}

export interface Decision {
  title: string;
  choice: string;
  why: string;
  cost: string;
  href?: string;
}

export interface Evidence {
  label: string;
  href: string;
  note?: string;
}

export type DiagramKind = "notification" | "agent" | "vision" | "escrow" | "equalizer" | "aac";

export interface Project {
  slug: string;
  title: string;
  kicker: string;
  year: string;
  role: string;
  status: string;
  stack: string[];
  /** One sentence: what it does. */
  summary: string;
  /** Three verified facts shown on the home page. */
  facts: Fact[];
  featured: boolean;
  diagram: DiagramKind;
  problem: string[];
  /** Intro paragraph above the interactive diagram. */
  architecture: string;
  decisions: Decision[];
  capabilities: Capability[];
  limitations: string[];
  lessons?: string[];
  credits?: string;
  evidence: Evidence[];
  repo: string;
}
