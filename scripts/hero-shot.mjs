// Dev helper: capture the first screen with motion on, after moving the mouse.
//   node scripts/hero-shot.mjs <out.png> [route] [scrollY]
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";

const [out, route = "/", scrollY = "0"] = process.argv.slice(2);
const root = new URL("../build/client/", import.meta.url).pathname;
const BASE = "http://portfolio.test";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml" };
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.route("**/*", async (r) => {
  const url = new URL(r.request().url());
  if (url.origin !== BASE) return r.abort();
  let p = decodeURIComponent(url.pathname);
  if (!extname(p)) p = join(p, "index.html");
  try { await r.fulfill({ body: await readFile(join(root, p)), contentType: types[extname(p)] ?? "application/octet-stream" }); }
  catch { await r.fulfill({ status: 404, body: "" }); }
});
await page.goto(BASE + route, { waitUntil: "networkidle" });
await page.evaluate((y) => window.scrollTo(0, Number(y)), scrollY);
for (let i = 0; i < 30; i++) {
  await page.mouse.move(700 + i * 12, 300 + i * 6);
  await page.waitForTimeout(40);
}
await page.waitForTimeout(1800);
await page.screenshot({ path: out });
await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no errors", "\nsaved", out);
