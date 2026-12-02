// Full-page screenshots of every route at desktop and phone widths,
// plus checks for console errors and horizontal overflow.
//
//   npm run build && node scripts/screenshots.mjs [outDir]
//
// Serves build/client directly through Playwright request
// interception, so no local server is needed.
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";

const out = process.argv[2] ?? "screenshots";
const root = new URL("../build/client/", import.meta.url).pathname;
const BASE = "http://portfolio.test";
const routes = ["/", "/work/notification-service", "/work/eq-player", "/work/issue-to-pr", "/work/assistive-navigation", "/work/voicebloom", "/work/freelock", "/resume"];
const sizes = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
];
const types = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".data": "text/x-script", ".json": "application/json",
};

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== BASE) return route.abort();
  let path = decodeURIComponent(url.pathname);
  if (!extname(path)) path = join(path, "index.html");
  try {
    const body = await readFile(join(root, path));
    await route.fulfill({ status: 200, body, contentType: types[extname(path)] ?? "application/octet-stream" });
  } catch {
    const body = await readFile(join(root, "__spa-fallback.html"));
    await route.fulfill({ status: 404, body, contentType: "text/html" });
  }
}

const browser = await chromium.launch();
const issues = [];
for (const size of sizes) {
  const context = await browser.newContext({ viewport: size, reducedMotion: "reduce" });
  await context.route("**/*", serve);
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && issues.push(`${size.name} ${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => issues.push(`${size.name} ${page.url()}: ${e.message}`));
  for (const r of routes) {
    await page.goto(BASE + r, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Scroll through so lazy images load, then return to the top
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) issues.push(`${size.name} ${r}: horizontal overflow of ${overflow}px`);
    const file = `${out}/${size.name}${r === "/" ? "-home" : r.replaceAll("/", "-")}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log("shot", file);
  }
  await context.close();
}
await browser.close();
if (issues.length) {
  console.log("\nISSUES:\n" + issues.join("\n"));
  process.exitCode = 1;
} else {
  console.log("\nNo console errors or horizontal overflow.");
}
