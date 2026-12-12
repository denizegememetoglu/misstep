// Manual QA walkthrough: drives the built app with headless Playwright and saves screenshots to test-results/qa.
// Usage: QA_URL=http://127.0.0.1:4180/ node scripts/qa-walkthrough.mjs [chromium|firefox]
import { chromium, firefox } from "@playwright/test";
import fs from "node:fs";

const URL = process.env.QA_URL ?? "http://127.0.0.1:4180/";
const OUT = "test-results/qa";
fs.mkdirSync(OUT, { recursive: true });
const engine = process.argv[2] === "firefox" ? firefox : chromium;
const browser = await engine.launch();
const log = [];
const note = (s) => { log.push(s); console.log(s); };

async function ctx(name, vp, scheme) {
  const c = await browser.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: "no-preference" });
  const page = await c.newPage();
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) note(`[${name}] console.${m.type()}: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => note(`[${name}] pageerror: ${e.message}`));
  return page;
}
const shot = (page, name, full = false) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
async function ready(page) { await page.getByTestId("check-button").and(page.locator(":not([disabled])")).waitFor({ timeout: 150000 }); }
async function fill(page, lines) {
  // reset editor to the given lines using the UI
  const inputs = page.getByTestId("line-input");
  while ((await inputs.count()) > 1) { await inputs.last().focus(); await inputs.last().fill(""); await page.keyboard.press("Backspace"); }
  await inputs.first().fill(lines[0]);
  for (const l of lines.slice(1)) { await page.keyboard.press("Enter"); await page.keyboard.type(l); }
}

const scenarios = [
  ["desktop-light", { width: 1440, height: 900 }, "light"],
  ["desktop-dark", { width: 1440, height: 900 }, "dark"],
  ["mobile-light", { width: 390, height: 844 }, "light"],
  ["mobile-dark", { width: 390, height: 844 }, "dark"],
];
const only = process.env.QA_ONLY;
for (const [name, vp, scheme] of scenarios) {
  if (only && !name.includes(only)) continue;
  const page = await ctx(name, vp, scheme);
  const t0 = Date.now();
  await page.goto(URL);
  await shot(page, `${name}-01-first-load`);
  await page.waitForTimeout(1500);
  await shot(page, `${name}-02-loading`);
  await ready(page);
  note(`[${name}] engine ready after ${Date.now() - t0} ms`);
  await shot(page, `${name}-03-ready`);
  await shot(page, `${name}-03-ready-full`, true);

  // correct solution typed by hand for the default problem
  const prompt = await page.getByTestId("prompt-text").textContent();
  note(`[${name}] default problem: ${prompt}`);
  await fill(page, ["cos(3x^2) * 6x", "6x cos(3x^2)"]);
  await page.waitForTimeout(800);
  await shot(page, `${name}-04-typed`);
  await page.getByTestId("check-button").click();
  await page.getByTestId("results").waitFor();
  await shot(page, `${name}-05-correct`);
  await shot(page, `${name}-05-correct-full`, true);

  // wrong
  await fill(page, ["cos(3x^2)", "cos(3x^2)*3x"]);
  await page.getByTestId("check-button").click();
  await page.getByTestId("diagnosis-card").waitFor();
  await shot(page, `${name}-06-wrong`);
  await shot(page, `${name}-06-wrong-full`, true);
  await page.getByTestId("more-hint").click();
  await page.waitForTimeout(600);
  await page.getByTestId("more-hint").click().catch(() => {});
  await page.waitForTimeout(600);
  await shot(page, `${name}-07-hint3-full`, true);

  // stale
  await page.getByTestId("line-input").first().fill("cos(3x^2) ");
  await page.waitForTimeout(400);
  await shot(page, `${name}-08-stale`);

  // unparseable
  await fill(page, ["sin(", "6x cos(3x^2)"]);
  await page.getByTestId("check-button").click();
  await page.getByTestId("unparseable-card").waitFor();
  await shot(page, `${name}-09-unparseable-full`, true);
  await fill(page, ["6x cos(3x^2) wrong"]);
  await page.waitForTimeout(800);
  await shot(page, `${name}-10-preview-error`);

  // incomplete
  await fill(page, ["cos(3x^2) * d/dx(3x^2)"]);
  await page.getByTestId("check-button").click();
  await page.getByTestId("results").waitFor();
  await page.waitForTimeout(500);
  await shot(page, `${name}-11-incomplete-full`, true);

  // long lines & many lines
  await fill(page, ["(x+1)^2+(x+2)^2+(x+3)^2+(x+4)^2+(x+5)^2+(x+6)^2+(x+7)^2+(x+8)^2+(x+9)^2+(x+10)^2+(x+11)^2+(x+12)^2"]);
  await page.waitForTimeout(900);
  await shot(page, `${name}-12-long-line-full`, true);
  const many = Array.from({ length: 17 }, (_, i) => `${i + 1}x`);
  await fill(page, many);
  await page.waitForTimeout(1200);
  await shot(page, `${name}-13-many-lines-full`, true);
  note(`[${name}] lines after typing 17: ${await page.getByTestId("line-input").count()}`);

  // dialogs
  await page.getByRole("button", { name: /How it works/ }).click();
  await page.waitForTimeout(300);
  await shot(page, `${name}-14-how`);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /AI settings/ }).click();
  await page.waitForTimeout(300);
  await shot(page, `${name}-15-settings`);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Scan/ }).first().click().catch((e) => note(`[${name}] scan click: ${e.message.slice(0, 80)}`));
  await page.waitForTimeout(400);
  await shot(page, `${name}-16-scan`);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "How to type math" }).click();
  await shot(page, `${name}-17-cheatsheet`);
  await page.close();
}
fs.writeFileSync(`${OUT}/walkthrough-log.txt`, log.join("\n"));
await browser.close();
