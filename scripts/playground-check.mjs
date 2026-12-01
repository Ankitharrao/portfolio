// Dev check: drive the "Try to break it" playground and report its counters.
//   node scripts/playground-check.mjs <out.png>
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";

const out = process.argv[2] ?? "playground.png";
const root = new URL("../build/client/", import.meta.url).pathname;
const BASE = "http://portfolio.test";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml", ".data": "text/x-script" };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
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
await page.goto(BASE + "/work/notification-service", { waitUntil: "networkidle" });
const pg = page.locator("#playground");
await pg.scrollIntoViewIfNeeded();
const stat = async (name) => Number(await pg.locator("dt", { hasText: new RegExp(`^${name}$`) }).locator("xpath=following-sibling::dd").innerText());
const report = async (label) => {
  const names = ["Accepted", "Sent", "Retries", "Dead letters", "Rate limited", "Deduplicated", "Stuck pending", "Fail-open"];
  const vals = {};
  for (const n of names) vals[n] = await stat(n);
  console.log(label.padEnd(28), JSON.stringify(vals));
};

// 1. Burst of 10 with everything healthy: bucket of 5 should limit some
await pg.getByRole("button", { name: "Burst ×10" }).click();
await page.waitForTimeout(8000);
await report("burst, healthy");

// 2. Duplicate key
await pg.getByRole("button", { name: "Resend same key" }).click();
await page.waitForTimeout(300);
await report("resend same key");

// 3. Redis down: everything fails open
await pg.getByRole("switch", { name: /Redis/ }).click();
await pg.getByRole("button", { name: "Burst ×10" }).click();
await page.waitForTimeout(7500);
await report("redis down, burst");
await pg.getByRole("switch", { name: /Redis/ }).click();

// 4. SES 100% failing: retries then dead letters
await pg.locator("#ses-fail").fill("100");
await page.waitForTimeout(6500); // let the bucket refill
await pg.getByRole("button", { name: "Send notification" }).click();
await page.waitForTimeout(2500);
await pg.screenshot({ path: out });
await page.waitForTimeout(3000);
await report("ses 100% failing, 1 send");

// 5. Kafka down: stays pending
await pg.getByRole("switch", { name: /Kafka/ }).click();
await pg.getByRole("button", { name: "Send notification" }).click();
await page.waitForTimeout(500);
await report("kafka down, 1 send");

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no errors");
