import { FlowDiagram, type FlowEdge, type FlowNode, type FlowScenario, type FlowStep } from "./FlowDiagram";

const REPO = "https://github.com/Ankitharrao/Issue_to_pr/blob/main/";

// 1000 × 380 canvas. The agent's four tools sit inside a dashed group.
const nodes: FlowNode[] = [
  { id: "issues", x: 80, y: 120, w: 130, h: 56, label: "Open issues", sub: "GitHub API", href: REPO + "src/github.js" },
  { id: "rank", x: 80, y: 260, w: 130, h: 56, label: "Rank", sub: "LLM · CRITICAL→LOW", href: REPO + "src/ai.js" },
  { id: "agent", x: 430, y: 190, w: 400, h: 300, label: "", variant: "group" },
  { id: "list", x: 330, y: 110, w: 150, h: 50, label: "list_files", sub: "repo tree" },
  { id: "search", x: 530, y: 110, w: 150, h: 50, label: "search_code", sub: "find usages" },
  { id: "read", x: 530, y: 270, w: 150, h: 50, label: "read_file", sub: "one file" },
  { id: "propose", x: 330, y: 270, w: 150, h: 50, label: "propose_fix", sub: "full new file" },
  { id: "review", x: 780, y: 80, w: 150, h: 56, label: "Review", sub: "LLM · advisory", href: REPO + "src/ai.js" },
  { id: "branch", x: 780, y: 190, w: 150, h: 56, label: "Branch + commit", sub: "Octokit", href: REPO + "src/github.js" },
  { id: "pr", x: 780, y: 300, w: 150, h: 56, label: "Pull request", sub: "pulls.create", href: REPO + "src/github.js" },
];

const edges: FlowEdge[] = [
  { id: "issues-rank", points: [[80, 148], [80, 232]] },
  { id: "rank-list", points: [[145, 260], [190, 260], [190, 110], [255, 110]] },
  { id: "list-search", points: [[405, 110], [455, 110]] },
  { id: "search-read", points: [[530, 135], [530, 245]] },
  { id: "read-propose", points: [[455, 270], [405, 270]] },
  { id: "propose-review", points: [[330, 295], [330, 352], [665, 352], [665, 80], [705, 80]] },
  { id: "review-branch", points: [[780, 108], [780, 162]] },
  { id: "branch-pr", points: [[780, 218], [780, 272]] },
  {
    id: "feedback",
    points: [[855, 300], [960, 300], [960, 24], [80, 24], [80, 92]],
    variant: "planned",
    label: { text: "listForRepo returns PRs too", at: [520, 16] },
  },
];

const run: FlowStep[] = [
  { edge: "issues-rank", label: "Fetch every open issue in the repository" },
  { edge: "rank-list", label: "LLM ranks them CRITICAL → LOW; the top ones are processed" },
  { edge: "list-search", label: "Agent lists the repository's code files (once)" },
  { edge: "search-read", label: "Searches the code for the relevant function" },
  { edge: "read-propose", label: "Reads the file it needs to change" },
  { edge: "propose-review", label: "Proposes the complete corrected file" },
  { edge: "review-branch", label: "A second LLM call reviews the change — advisory only" },
  { edge: "branch-pr", label: "New branch auto-fix/issue-N-…, file committed, PR opened" },
];

const scenarios: FlowScenario[] = [
  {
    id: "run",
    label: "One run",
    description: "The order the system prompt asks the agent to follow; the loop is capped at ten iterations.",
    steps: run,
  },
  {
    id: "bug",
    label: "The feedback loop",
    description: "Why some PR titles read “Fix: Fix: Fix: …”.",
    steps: [
      ...run.slice(-1),
      {
        edge: "feedback",
        tone: "fail",
        label: "Next run: GitHub's issues API also returns pull requests — nothing filters them out",
      },
      { edge: "issues-rank", label: "The agent's own PR is ranked as an issue to fix" },
      { node: "pr", label: "…and a new PR is opened titled “Fix: Fix: …”" },
    ],
  },
];

export function AgentLoop({ preview = false }: { preview?: boolean }) {
  return (
    <FlowDiagram
      title="Issue-to-PR pipeline: open issues are ranked, an agent loop with four tools proposes a fix, a review step runs, then a branch, commit and pull request are created."
      width={1000}
      height={380}
      nodes={nodes}
      edges={edges}
      scenarios={scenarios}
      preview={preview}
      previewViewBox="0 30 620 340"
      minWidth={760}
    />
  );
}
