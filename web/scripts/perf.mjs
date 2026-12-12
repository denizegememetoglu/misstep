// Measure cold start and in-browser check latency of the deployed (or previewed) app.
// usage (from web/): node scripts/perf.mjs <baseURL> [coldRuns=3] [checks=12]
import { createRequire } from "node:module";
const require = createRequire(new URL("../package.json", import.meta.url));
const { chromium } = require("playwright");

const base = process.argv[2] ?? "https://denizegememetoglu.github.io/misstep/";
const coldRuns = Number(process.argv[3] ?? 3);
const nChecks = Number(process.argv[4] ?? 12);
const share = (o) => "#s1=" + Buffer.from(JSON.stringify(o), "utf8").toString("base64url");
const ATTEMPTS = [
  { i: "deriv-chain-02", l: ["cos(3x^2) * d/dx(3x^2)", "cos(3x^2)"] },
  { i: "deriv-chain-02", l: ["cos(3x^2) * d/dx(3x^2)", "cos(3x^2) * 6x", "6x cos(3x^2)"] },
  { t: "factor", e: "x^2 - 5x + 6", l: ["(x-2)(x-3)"] },
  { t: "solve", e: "x^2 = 5x", l: ["x = 5"] },
  { t: "solve", e: "2x + 3 = 11", l: ["2x = 8", "x = 4"] },
  { t: "derivative", e: "x^3 sin(x)", l: ["3x^2 sin(x) + x^3 cos(x)"] },
];
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };

const browser = await chromium.launch();
const cold = [];
for (let r = 0; r < coldRuns; r++) {
  const ctx = await browser.newContext(); // empty cache = first visit
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(base + share(ATTEMPTS[0]));
  await page.getByTestId("results").waitFor({ timeout: 180_000 });
  const firstVerdict = Date.now() - t0;
  cold.push(firstVerdict);
  // warm reload: same context, HTTP cache populated
  const t1 = Date.now();
  await page.goto("about:blank");
  await page.goto(base + share(ATTEMPTS[1]));
  await page.getByTestId("results").waitFor({ timeout: 180_000 });
  const warm = Date.now() - t1;
  console.log(`run ${r + 1}: cold first verdict ${firstVerdict} ms, warm reload first verdict ${warm} ms`);
  if (r === coldRuns - 1) {
    // check latency: engine-reported ms and click-to-verdict wall time over several attempts
    const engineMs = [], wallMs = [];
    for (let k = 0; k < nChecks; k++) {
      const a = ATTEMPTS[k % ATTEMPTS.length];
      await page.goto("about:blank");
      await page.goto(base + share(a));
      await page.getByTestId("results").waitFor({ timeout: 180_000 });
      // re-check with the button to time a user-initiated check
      const btn = page.getByTestId("check-button");
      await btn.waitFor();
      const before = await page.getByTestId("elapsed").textContent();
      const t2 = Date.now();
      await btn.click();
      await page.waitForFunction(() => document.querySelector('[data-testid="check-button"]')?.textContent?.includes("Check my work") && !!document.querySelector('[data-testid="elapsed"]'), null, { timeout: 60_000 });
      wallMs.push(Date.now() - t2);
      const txt = await page.getByTestId("elapsed").textContent();
      const m = /(\d+)\s*ms/.exec(txt ?? ""); if (m) engineMs.push(Number(m[1]));
    }
    console.log(`engine-reported check ms: median ${med(engineMs)}, p95 ${pct(engineMs, 0.95)}, n=${engineMs.length} [${engineMs.join(",")}]`);
    console.log(`click-to-verdict wall ms: median ${med(wallMs)}, p95 ${pct(wallMs, 0.95)}, n=${wallMs.length}`);
  }
  await ctx.close();
}
console.log(`cold first verdict ms: median ${med(cold)} [${cold.join(",")}]`);
await browser.close();
