import { Printer } from "lucide-react";

import { profile } from "~/content/profile";
import { pageMeta } from "~/lib/meta";

export function meta() {
  return pageMeta({
    title: "Résumé",
    description: "Résumé of Ankitha R Rao — BE Computer Science, backend and distributed systems.",
    path: "/resume",
  });
}

// Every line here matches a verified claim on the case-study pages.
const projects = [
  {
    name: "Distributed Notification Service",
    meta: "TypeScript, Fastify, Kafka, Redis, PostgreSQL, AWS SES · 2026 – present",
    href: "/work/notification-service",
    bullets: [
      "Built an asynchronous notification pipeline: the API records each request as PENDING, publishes to per-channel Kafka topics and returns 202; channel workers retry with exponential backoff and jitter, then dead-letter after three attempts.",
      "Replaced a non-atomic INCR/EXPIRE rate limiter with a token bucket in a single Redis Lua script that fails open; integration tests in CI confirm exactly 5 of 50 concurrent requests are admitted.",
      "Wrote the design document (capacity estimate for a 1M/day target, six failure scenarios) and five architecture decision records. Email is delivered through AWS SES; SMS and push providers are simulated.",
    ],
  },
  {
    name: "Issue-to-PR Agent · Protothon",
    meta: "Node.js, Groq (Llama 3.3 70B), Octokit, React · 2026",
    href: "/work/issue-to-pr",
    bullets: [
      "Built a tool-calling agent loop without a framework: it ranks open issues, explores the repository through four tools and opens a pull request via the GitHub API — 24 agent-opened PRs in a test repository, 3 merged.",
      "Streamed pipeline progress to a React dashboard over Server-Sent Events; built with a teammate who wrote the GitHub integration module.",
    ],
  },
  {
    name: "Assistive Navigation for the Visually Impaired",
    meta: "Python, YOLOv8n, MiDaS, OpenCV, Raspberry Pi 4 · 2025 – 2026",
    href: "/work/assistive-navigation",
    bullets: [
      "Built a single-camera obstacle guide that combines YOLOv8n detection with MiDaS monocular depth, ranks obstacles by class danger and relative distance, and announces their direction by speech.",
      "Ran the full pipeline at ≈4.7 FPS on a Raspberry Pi 4 with Camera Module V2, with left/right haptic motors driven over GPIO.",
      "Paper accepted at CISC-2026 (Paper ID 313).",
    ],
  },
  {
    name: "EQ Player — Flutter Music Player with Equalizer",
    meta: "Flutter, Dart, just_audio, Kotlin platform channel, Android · 2026",
    href: "/work/eq-player",
    bullets: [
      "Built a Flutter music player whose three-band equalizer drives Android's native Equalizer effect in real time, mapping the device's hardware bands to sliders by centre frequency so it holds on any band count.",
      "Traced a slider-drag crackle by comparing four gain-write strategies on a physical device and shipped write-on-release; found and fixed just_audio silently detaching the equalizer on audio-session changes.",
      "Added persistent device-track picking through a Kotlin platform channel and unit-tested audio-focus rules (calls, other apps, headphone unplug); 25 widget and unit tests.",
    ],
  },
  {
    name: "VoiceBloom — Picture Communication App",
    meta: "Flutter, Dart, flutter_tts, image_picker · 2025 – 2026",
    href: "/work/voicebloom",
    bullets: [
      "Built a Flutter AAC app that speaks for non-speaking children: picture cards across 12 categories with spoken Yes / No sentences, caregiver photo cards, voice settings and screen-reader support.",
      "Refactored twelve copy-pasted category pages into a single data file and generic page, with 41 unit and widget tests.",
    ],
  },
  {
    name: "FreeLock — Escrow Smart Contract",
    meta: "Solidity, Hardhat, Sepolia · 2026",
    href: "/work/freelock",
    bullets: [
      "Wrote and deployed to the Sepolia testnet an escrow contract with a seven-state lifecycle, role-guarded transitions, arbiter-split disputes and a capped platform fee.",
    ],
  },
];

const skills = [
  ["Languages", "TypeScript, JavaScript, Python, C++, Solidity, Dart"],
  ["Backend", "Node.js, Fastify, Express"],
  ["Data & messaging", "PostgreSQL, Redis, MongoDB, Kafka"],
  ["Infrastructure", "Docker, AWS SES, GitHub Actions"],
  ["Computer vision", "YOLOv8, MiDaS, PyTorch, OpenCV"],
  ["Frontend & mobile", "Flutter, React"],
];

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="label border-b border-line pb-2 print:border-neutral-300">{children}</h2>;
}

export default function Resume() {
  return (
    <div className="wrap max-w-4xl py-16 lg:py-20">
      <div className="no-print mb-10 flex items-center justify-between gap-4">
        <p className="text-sm text-mist">This résumé matches the case studies on this site.</p>
        <button
          type="button"
          onClick={() => window.print()}
          className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm hover:border-accent"
        >
          <Printer className="size-4" aria-hidden />
          Print or save as PDF
        </button>
      </div>

      <article className="resume rounded-lg border border-line bg-surface p-6 sm:p-10 print:border-0 print:bg-white print:p-0">
        <header>
          <h1 className="text-5xl">{profile.name}</h1>
          <p className="mt-3 text-sm text-mist">
            {profile.location} · <a className="link-quiet" href={`mailto:${profile.email}`}>{profile.email}</a> ·{" "}
            <a className="link-quiet" href={profile.github}>github.com/Ankitharrao</a> ·{" "}
            <a className="link-quiet" href={profile.linkedin}>linkedin.com/in/ankitha-r-rao-740b31267</a>
          </p>
        </header>

        <section className="mt-10">
          <H>Education</H>
          <div className="mt-4 space-y-4 text-sm">
            <div className="flex flex-col justify-between gap-1 sm:flex-row">
              <div>
                <p className="font-medium">Sahyadri College of Engineering &amp; Management, Mangalore</p>
                <p className="text-mist">Bachelor of Engineering in Computer Science · CGPA 9.48 / 10</p>
              </div>
              <p className="font-mono text-xs text-mist">Aug 2023 – Jun 2027</p>
            </div>
            <div className="flex flex-col justify-between gap-1 sm:flex-row">
              <div>
                <p className="font-medium">Sharada PU College, Mangalore</p>
                <p className="text-mist">Pre-University (Science) · 583 / 600 (97.1%)</p>
              </div>
              <p className="font-mono text-xs text-mist">Jun 2021 – May 2023</p>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <H>Projects</H>
          <div className="mt-4 space-y-6">
            {projects.map((p) => (
              <div key={p.name} className="text-sm">
                <p className="font-medium">
                  <a href={p.href} className="link-quiet">
                    {p.name}
                  </a>
                </p>
                <p className="mt-0.5 font-mono text-xs text-mist">{p.meta}</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ivory/90 marker:text-mist">
                  {p.bullets.map((b) => (
                    <li key={b.slice(0, 24)}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <H>Recognition &amp; activities</H>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-ivory/90 marker:text-mist">
            <li>Smart India Hackathon 2024 — National Finalist.</li>
            <li>
              LeetCode: 537 problems solved (218 Easy, 252 Medium, 67 Hard), mostly in C++.
            </li>
            <li>Class Representative, Sahyadri College of Engineering &amp; Management (Oct 2023 – Jul 2024).</li>
          </ul>
        </section>

        <section className="mt-10">
          <H>Skills</H>
          <dl className="mt-4 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[9rem_1fr]">
            {skills.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-mist">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </div>
  );
}
