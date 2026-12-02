import type { Config } from "@react-router/dev/config";

// Fully static: every page is pre-rendered to HTML at build time and
// served from Vercel's CDN. No runtime server.
const caseStudies = [
  "notification-service",
  "eq-player",
  "issue-to-pr",
  "assistive-navigation",
  "voicebloom",
  "freelock",
];

export default {
  ssr: false,
  prerender: ["/", "/resume", ...caseStudies.map((slug) => `/work/${slug}`)],
} satisfies Config;
