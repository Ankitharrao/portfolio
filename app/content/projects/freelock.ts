import type { Project } from "../schema";

const REPO = "https://github.com/Ankitharrao/FreeLock";
const CONTRACT = "0xd2Ef73d11247AaC4E17585386756612f7084F5e1";

export const freelock: Project = {
  slug: "freelock",
  title: "FreeLock",
  kicker: "Smart contracts · Solidity",
  year: "2026",
  role: "Solo",
  status: "Contract deployed on Sepolia testnet",
  stack: ["Solidity", "Hardhat", "Ethereum Sepolia"],
  summary:
    "An escrow contract that holds a client's payment until the work is approved, with an arbiter who can split the funds if there's a dispute.",
  facts: [
    { value: "Sepolia", label: "contract deployed; bytecode matches the repository", source: "chain" },
    { value: "7 states", label: "explicit lifecycle, every transition guarded by role and current state", source: "code" },
    { value: "≤ 10%", label: "platform fee, capped in the contract (2% by default)", source: "code" },
  ],
  featured: false,
  diagram: "escrow",
  problem: [
    "In freelance work, someone has to go first: the client pays and hopes for delivery, or the freelancer delivers and hopes for payment.",
    "FreeLock puts the money in a contract instead. The client funds it, the freelancer submits, and approval releases the payment. If the client disputes the work, an arbiter decides how to split it.",
  ],
  architecture: "Select a state to see which function leaves it, who may call it, and what moves.",
  decisions: [
    {
      title: "Update state before sending ETH",
      choice: "Every payout sets the new status first, then transfers.",
      why: "The checks-effects-interactions order means a malicious recipient can't re-enter the function and get paid twice.",
      cost: "None worth noting — this is the baseline for any contract that moves funds.",
    },
  ],
  capabilities: [
    { label: "Create, fund, submit, approve-and-release", status: "implemented" },
    { label: "Dispute with arbiter percentage split", status: "implemented" },
    { label: "Cancel before funding", status: "implemented" },
    { label: "Deployed to Sepolia", status: "implemented" },
    { label: "Web frontend (React + MetaMask)", status: "planned", detail: "Not in the public repository yet." },
  ],
  limitations: [
    "Once funded, there is no way out if the freelancer never submits: the deadline is stored but never enforced, and cancelling is only allowed before funding.",
    "The arbiter is a trusted third party — by default, the contract owner.",
    "One payment per contract; there are no milestones.",
    "No automated tests yet.",
  ],
  evidence: [
    { label: "Repository", href: REPO },
    { label: "Contract on Sepolia Etherscan", href: `https://sepolia.etherscan.io/address/${CONTRACT}`, note: CONTRACT },
  ],
  repo: REPO,
};

export const escrowContract = CONTRACT;
