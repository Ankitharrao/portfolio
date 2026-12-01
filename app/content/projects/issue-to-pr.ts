import type { Project } from "../schema";

const REPO = "https://github.com/Ankitharrao/Issue_to_pr";
const TEST_REPO = "https://github.com/Ankitharrao/test_repo";
const file = (path: string) => `${REPO}/blob/main/${path}`;

export const issueToPr: Project = {
  slug: "issue-to-pr",
  title: "Issue-to-PR Agent",
  kicker: "AI engineering · Developer tooling",
  year: "2026 · Protothon",
  role: "With Diya S Shetty — I built the agent loop, issue prioritisation, the streaming server and the integration",
  status: "Hackathon project",
  stack: ["Node.js", "Groq API", "Llama 3.3 70B", "Octokit", "React", "Server-Sent Events"],
  summary:
    "Point it at a repository: it ranks the open issues, lets an LLM agent explore the code through four tools, and opens a pull request with the fix.",
  facts: [
    { value: "24 PRs", label: "opened by the agent in a test repository — 3 of them merged", source: "code" },
    { value: "4 tools", label: "in a hand-written tool-calling loop — no agent framework", source: "code" },
    { value: "Live", label: "pipeline progress streamed to a React dashboard over Server-Sent Events", source: "code" },
  ],
  featured: true,
  diagram: "agent",
  problem: [
    "Small, well-described issues — a missing check, a wrong operator — still cost a developer a context switch: find the file, read it, make the change, open a PR.",
    "Built for Protothon, this agent takes that loop end to end. It reads a repository's open issues, asks an LLM to rank them, then lets the model explore the code itself through a small set of tools before writing a fix and opening a pull request through the GitHub API.",
  ],
  architecture:
    "Step through one run of the pipeline. The agent decides which tool to call next; the loop is capped at ten iterations.",
  decisions: [
    {
      title: "A hand-written tool loop instead of a framework",
      choice: "Plain Groq SDK tool-calling with four tools: list_files, search_code, read_file, propose_fix.",
      why: "The whole loop fits in one file and every step is visible in the logs. With only four tools, a framework would have added indirection without adding capability.",
      cost: "Retries, memory and tool validation are all hand-rolled, and the prompt has to enforce the tool order itself.",
      href: file("src/ai.js"),
    },
    {
      title: "Read the repo through the GitHub API, not a clone",
      choice: "Tools call Octokit's git tree and blob endpoints directly.",
      why: "No working copy to manage, and the agent can only read — writes happen in a separate, explicit step.",
      cost: "search_code fetches every file on each call, which gets slow and burns API quota on larger repositories.",
      href: file("src/ai.js"),
    },
    {
      title: "Stream progress instead of polling",
      choice: "A small Node HTTP server pushes each pipeline step to the React dashboard over SSE.",
      why: "A run is a chain of sequential LLM and GitHub calls, with a two-second pause between agent steps. Seeing which step it's on makes the system understandable during a demo.",
      cost: "One-way only: the dashboard can watch a run, not steer it.",
      href: file("server.js"),
    },
  ],
  capabilities: [
    { label: "Fetch open issues and rank them with the LLM", status: "implemented", href: file("src/ai.js") },
    { label: "Tool-calling agent: list, search, read, propose", status: "implemented", href: file("src/ai.js") },
    { label: "LLM code review of the proposed change", status: "implemented", detail: "Advisory only — it never blocks the PR." },
    { label: "Create branch, commit, open pull request", status: "implemented", href: file("src/github.js") },
    { label: "Live progress dashboard over SSE", status: "implemented", href: file("server.js") },
  ],
  limitations: [
    "The agent re-processes its own pull requests. GitHub's issues API also returns PRs, and nothing filters them out — which is why some PR titles read “Fix: Fix: Fix: …”.",
    "The review step is advisory. PR #4's automated review said REQUEST CHANGES, and the PR was opened anyway.",
    "Fixes replace whole files, and the base branch is hard-coded to main.",
    "It has only been run against a small test repository, not a real codebase.",
  ],
  lessons: [
    "On GitHub, every pull request is also an issue. An API that “lists issues” needs an explicit filter, or an automation will start feeding on its own output.",
    "A review step that can't block anything is a log message, not a gate.",
  ],
  credits:
    "Built with Diya S Shetty, who wrote the GitHub integration module and the first version of the React dashboard.",
  evidence: [
    { label: "Repository", href: REPO },
    { label: "All 24 agent-opened PRs", href: `${TEST_REPO}/pulls?q=is%3Apr` },
    { label: "PR #4 — merged", href: `${TEST_REPO}/pull/4`, note: "divide() crashes when b is 0" },
    { label: "PR #5 — merged", href: `${TEST_REPO}/pull/5`, note: "Add a power() function" },
    { label: "PR #13 — merged", href: `${TEST_REPO}/pull/13`, note: "Add input validation" },
  ],
  repo: REPO,
};

/** Real data from merged PR #4 in the test repository (fetched 2026-12-01). */
export const pr4 = {
  issueTitle: "divide() crashes when b is 0",
  issueBody: "The divide function will crash if b is 0. Add a check that throws an error.",
  file: "calculator.js",
  diff: [
    { kind: "ctx", text: "function divide(a, b) {" },
    { kind: "del", text: "  return a / b; // BUG: no division by zero check!" },
    { kind: "add", text: "  if (b === 0) {" },
    { kind: "add", text: "    throw new Error('Cannot divide by zero');" },
    { kind: "add", text: "  }" },
    { kind: "add", text: "  return a / b;" },
    { kind: "ctx", text: "}" },
  ] as const,
  reviewVerdict: "REQUEST CHANGES",
  href: "https://github.com/Ankitharrao/test_repo/pull/4",
};

/** Real titles of agent PRs created when it picked up its own PRs as issues. */
export const recursiveTitles = [
  { n: 20, title: "Fix: Critical bug: divide() always returns 0 due to assignment operator" },
  { n: 22, title: "Fix: Fix: Critical bug: divide() always returns 0 due to assignment operator" },
  { n: 26, title: "Fix: Fix: Fix: Critical bug: divide() always returns 0 due to assignment operator" },
];
