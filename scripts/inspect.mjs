// Dev helper: screenshot one element of a built page, optionally after clicks.
//   node scripts/inspect.mjs <route> <selector> <out.png> [width] [clickText...]
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";

const [route, selector, out, width = "1440", ...clicks] = process.argv.slice(2);
const root = new URL("../build/client/", import.meta.url).pathname;
const BASE = "http://portfolio.test";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml" };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
await page.route("**/*", async (r) => {
  const url = new URL(r.request().url());
  if (url.origin !== BASE) return r.abort();
  let p = decodeURIComponent(url.pathname);
  if (!extname(p)) p = join(p, "index.html");
  try { await r.fulfill({ body: await readFile(join(root, p)), contentType: types[extname(p)] ?? "application/octet-stream" }); }
  catch { await r.fulfill({ status: 404, body: "" }); }
});
await page.goto(BASE + route, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
for (const c of clicks) {
  const [text, wait = "0"] = c.split("@");
  await page.getByRole("button", { name: text, exact: true }).first().click();
  await page.waitForTimeout(Number(wait));
}
await page.locator(selector).first().screenshot({ path: out });
await browser.close();
console.log("saved", out);
