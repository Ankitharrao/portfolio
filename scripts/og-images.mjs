// Generates the 1200×630 social preview images in public/og/.
// Re-run after changing a project's title or summary:
//   node scripts/og-images.mjs
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const publicDir = new URL("../public/", import.meta.url).pathname;
const BASE = "http://og.test";

const pages = [
  {
    file: "home",
    kicker: "Software engineer · Backend & distributed systems",
    title: "Ankitha R Rao",
    sub: "Case studies: a Kafka notification service, an LLM issue-to-PR agent, an assistive vision system, Flutter apps.",
    big: true,
  },
  {
    file: "notification-service",
    kicker: "Backend · Distributed systems",
    title: "Distributed Notification Service",
    sub: "Kafka, Redis token bucket, retries and dead letters — and a live demo you can try to break.",
  },
  {
    file: "eq-player",
    kicker: "Mobile frontend · Flutter",
    title: "EQ Player",
    sub: "A Flutter music player whose equalizer drives Android's native audio effect in real time.",
  },
  {
    file: "issue-to-pr",
    kicker: "AI engineering · Developer tooling",
    title: "Issue-to-PR Agent",
    sub: "A hand-written tool-calling loop that turns GitHub issues into pull requests. 24 PRs opened, 3 merged.",
  },
  {
    file: "assistive-navigation",
    kicker: "Computer vision · Research",
    title: "Assistive Navigation",
    sub: "YOLOv8n + MiDaS on a Raspberry Pi 4. Paper accepted at CISC-2026.",
  },
  {
    file: "voicebloom",
    kicker: "Mobile frontend · Flutter · Accessibility",
    title: "VoiceBloom",
    sub: "A picture-card app that speaks for children who can't — tap a card, say a sentence.",
  },
  {
    file: "freelock",
    kicker: "Smart contracts · Solidity",
    title: "FreeLock",
    sub: "An escrow contract with a seven-state lifecycle, deployed on Sepolia.",
  },
];

// Deterministic node network for the background
function network() {
  let seed = 3;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pts = Array.from({ length: 46 }, () => [640 + rand() * 600, rand() * 630]);
  let lines = "";
  pts.forEach((a, i) => {
    const near = pts
      .map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2])
      .filter(([j]) => j !== i)
      .sort((x, y) => x[1] - y[1])
      .slice(0, 2);
    for (const [j] of near) {
      const b = pts[j];
      lines += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="rgba(243,240,234,0.16)" stroke-width="1"/>`;
    }
  });
  const dots = pts
    .map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i % 7 === 0 ? 4 : 2.2}" fill="${i % 7 === 0 ? "#c8ff3d" : "rgba(243,240,234,0.5)"}"/>`)
    .join("");
  return `<svg width="1200" height="630" style="position:absolute;inset:0">${lines}${dots}</svg>`;
}

const html = (p) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Zodiak;src:url(${BASE}/fonts/zodiak-400.woff2)}
@font-face{font-family:Zodiak;font-style:italic;src:url(${BASE}/fonts/zodiak-400-italic.woff2)}
@font-face{font-family:Switzer;src:url(${BASE}/fonts/switzer-400.woff2)}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#0a0a0c;color:#f3f0ea;font-family:Switzer;position:relative;overflow:hidden}
.fade{position:absolute;inset:0;background:radial-gradient(120% 100% at 0% 50%,#0a0a0c 35%,transparent 75%)}
.c{position:absolute;left:72px;right:72px;top:64px;bottom:60px;display:flex;flex-direction:column}
.k{font:14px ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#8e8c95;display:flex;align-items:center;gap:12px}
.k i{width:9px;height:9px;border-radius:50%;background:#c8ff3d;display:inline-block}
h1{font-family:Zodiak;font-weight:400;letter-spacing:-.035em;line-height:.95;margin-top:auto;max-width:900px}
p{font-size:28px;line-height:1.3;color:#b9b6bf;max-width:820px;margin-top:28px}
.f{margin-top:40px;font:15px ui-monospace,Menlo,monospace;letter-spacing:.08em;color:#c8ff3d}
</style></head><body>${network()}<div class="fade"></div><div class="c">
<div class="k"><i></i>${p.kicker}</div>
<h1 style="font-size:${p.big ? 132 : p.title.length > 24 ? 84 : 104}px">${p.title}</h1>
<p>${p.sub}</p>
<div class="f">${p.big ? "Open to SDE internships · Graduating 2027" : "Ankitha R Rao — case study"}</div>
</div></body></html>`;

await mkdir(join(publicDir, "og"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.route(`${BASE}/**`, async (r) => {
  const path = new URL(r.request().url()).pathname;
  if (path === "/blank") return r.fulfill({ body: "<!doctype html><title>og</title>", contentType: "text/html" });
  r.fulfill({ body: await readFile(join(publicDir, path)), contentType: "font/woff2" });
});
for (const p of pages) {
  await page.goto(`${BASE}/blank`);
  await page.setContent(html(p), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(publicDir, "og", `${p.file}.png`) });
  console.log("og/" + p.file + ".png");
}
await browser.close();
