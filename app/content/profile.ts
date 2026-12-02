import type { Source } from "./schema";

export const profile = {
  name: "Ankitha R Rao",
  // DRAFT — positioning line, for Ankitha to edit in her own words.
  positioning:
    "I build backend systems that are designed around failure — and I write down why they work.",
  status: [
    "BE Computer Science, Sahyadri College of Engineering & Management",
    "Graduating June 2027",
    "Open to SDE internships",
  ],
  email: "ankitharrao5@gmail.com",
  github: "https://github.com/Ankitharrao",
  linkedin: "https://www.linkedin.com/in/ankitha-r-rao-740b31267/",
  leetcode: "https://leetcode.com/u/ankitharra0/",
  location: "Mangalore, India",
  // Must match the Vercel project address (or a custom domain later)
  siteUrl: "https://ankitha-r-rao.vercel.app",
} as const;

// DRAFT — for Ankitha to edit in her own words.
export const about = [
  "I'm a final-year computer science student at Sahyadri College of Engineering & Management in Mangalore. Most of what I build is backend: services, pipelines and the tooling around them.",
  "I like to design before I build. My notification service has a design document alongside the code — requirements, capacity estimates and six failure scenarios. Beyond backend, I've built a computer-vision navigation aid that became an accepted conference paper, an AI agent that opens pull requests, and two Flutter apps: a music player whose equalizer drives Android's native audio effect, and a picture-card app that speaks for children who can't.",
];

export const aboutFacts: { value: string; label: string; source: Source; href?: string }[] = [
  { value: "9.48", label: "CGPA out of 10", source: "self" },
  {
    value: "537",
    label: "LeetCode problems solved · 67 Hard · mostly C++",
    source: "public",
    href: "https://leetcode.com/u/ankitharra0/",
  },
  { value: "2027", label: "Graduating, BE Computer Science", source: "self" },
];

export const recognition = [
  {
    year: "2026",
    title: "Paper accepted — CISC-2026",
    detail:
      "“Real-Time Intelligent Assistive Navigation Using Monocular Vision with Obstacle Risk Analysis and Audio Guidance.” Paper ID 313. To be presented; publication pending.",
    href: "/work/assistive-navigation",
  },
  {
    year: "2024",
    title: "Smart India Hackathon — National Finalist",
    detail: "National-level hackathon organised by the Government of India.",
  },
] as const;
