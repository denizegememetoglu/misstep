// Functional sweep: every bank problem with its reference steps, every demo chip, custom problems, keyboard use, rapid checks.
import { chromium, firefox } from "@playwright/test";
import fs from "node:fs";
const URL = process.env.QA_URL ?? "http://127.0.0.1:4180/";
const OUT = "test-results/qa";
const problems = JSON.parse(fs.readFileSync("../data/problems.json", "utf8"));
const demos = JSON.parse(fs.readFileSync("../data/demo_cases.json", "utf8"));
const browser = await (process.argv[2] === "firefox" ? firefox : chromium).launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const out = [];
const rec = (s) => { out.push(s); console.log(s); };
page.on("pageerror", (e) => rec(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && rec(`console.error: ${m.text().slice(0, 160)}`));
await page.goto(URL);
await page.getByTestId("check-button").and(page.locator(":not([disabled])")).waitFor({ timeout: 150000 });

async function setLines(lines) {
  const inputs = page.getByTestId("line-input");
  while ((await inputs.count()) > 1) { await inputs.last().focus(); await inputs.last().fill(""); await page.keyboard.press("Backspace"); }
  await inputs.first().fill(lines[0]);
  for (const l of lines.slice(1)) { await page.keyboard.press("Enter"); await page.keyboard.type(l); }
}
async function runCheck() {
  await page.getByTestId("check-button").click();
  await page.getByTestId("results").waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="results"]') && !document.querySelector('[data-testid="stale-note"]'));
  return page.getByTestId("results").getAttribute("data-final-status");
}
// 1. every bank problem with its reference steps must go green
let bad = 0;
for (const p of problems) {
  await page.getByTestId(`problem-${p.id}`).scrollIntoViewIfNeeded().catch(() => {});
  const btn = page.getByTestId(`problem-${p.id}`);
  if (!(await btn.count())) { rec(`SKIP ${p.id} not in list (filter?)`); continue; }
  await btn.click();
  await setLines(p.reference_steps);
  const st = await runCheck();
  if (st !== "correct") { bad++; rec(`BANK ${p.id}: expected correct, got ${st}`); await page.screenshot({ path: `${OUT}/sweep-bank-${p.id}.png` }); }
}
rec(`bank sweep done: ${problems.length} problems, ${bad} not green`);
// 2. every demo chip
await page.reload();
await page.getByTestId("check-button").and(page.locator(":not([disabled])")).waitFor({ timeout: 150000 });
await page.getByRole("button", { name: /Show all/ }).click();
const chips = await page.getByTestId("demo-chip").count();
let dbad = 0;
for (let i = 0; i < chips; i++) {
  const chip = page.getByTestId("demo-chip").nth(i);
  const title = await chip.textContent();
  await chip.click();
  const st = await runCheck();
  const d = demos.find((x) => x.title === title);
  const label = st === "incorrect" ? await page.getByTestId("diagnosis-label").textContent().catch(() => "?") : "";
  const hint = await page.getByTestId("hint-text").textContent().catch(() => "");
  if (st !== "incorrect") { dbad++; rec(`DEMO ${title}: expected incorrect got ${st}`); await page.screenshot({ path: `${OUT}/sweep-demo-${i}.png` }); }
  else rec(`demo ok: ${title} -> ${label} | hint: ${hint.slice(0, 70)}`);
  if (!d) rec(`  (no demo meta for ${title})`);
}
rec(`demo sweep done: ${chips} chips, ${dbad} bad`);
// 3. custom problems
await page.getByRole("tab", { name: "Custom problem" }).click();
const customs = [
  ["Simplify", "2x + 3x - x", ["4x"]], ["Expand", "(x+3)(x-2)", ["x^2 + x - 6"]], ["Factor", "x^2 - 5x + 6", ["(x-2)(x-3)"]],
  ["Solve", "x^2 - 5x + 6 = 0", ["(x-2)(x-3) = 0", "x = 2 or x = 3"]], ["Differentiate", "6xcos(3x^2)", ["6cos(3x^2) - 36x^2 sin(3x^2)"]],
  ["Integrate", "2x", ["x^2 + C"]],
];
for (const [type, expr, lines] of customs) {
  await page.getByLabel("What should be done?").selectOption({ label: type });
  await page.getByLabel(/^(Expression|Equation)$/).fill(expr);
  await page.waitForTimeout(700);
  const err = await page.locator('[id$="-pv"]').textContent();
  const disabled = await page.getByRole("button", { name: "Use this problem" }).isDisabled();
  rec(`custom ${type} "${expr}": preview text="${(err ?? "").slice(0, 60)}" useDisabled=${disabled}`);
  if (disabled) continue;
  await page.getByRole("button", { name: "Use this problem" }).click();
  await setLines(lines);
  const st = await runCheck();
  rec(`  -> ${st} (prompt: ${await page.getByTestId("prompt-text").textContent()})`);
  await page.screenshot({ path: `${OUT}/sweep-custom-${type}.png` });
}
// bad custom inputs
for (const bad of ["wrong", "sinx", "lnx", "6xcos(3x^2)", "f'(x) = 2x", "((("]) {
  await page.getByLabel("What should be done?").selectOption({ label: "Differentiate" });
  await page.getByLabel(/^(Expression|Equation)$/).fill(bad);
  await page.waitForTimeout(700);
  rec(`custom input "${bad}": ${(await page.locator('[id$="-pv"]').textContent())?.slice(0, 80)} | disabled=${await page.getByRole("button", { name: "Use this problem" }).isDisabled()}`);
}
// 4. keyboard only
await page.reload();
await page.getByTestId("check-button").and(page.locator(":not([disabled])")).waitFor({ timeout: 150000 });
await page.getByTestId("line-input").first().focus();
await page.keyboard.type("cos(3x^2)*6x");
await page.keyboard.press("Enter"); await page.keyboard.type("6x cos(3x^2)");
await page.keyboard.press("Alt+ArrowUp");
let vals = await page.getByTestId("line-input").evaluateAll((els) => els.map((e) => e.value));
rec(`keyboard Alt+Up reorder: ${JSON.stringify(vals)}`);
await page.keyboard.press("Alt+ArrowDown");
await page.keyboard.press("Enter");
rec(`after Enter: ${await page.getByTestId("line-input").count()} lines`);
await page.keyboard.press("Backspace");
rec(`after Backspace on empty: ${await page.getByTestId("line-input").count()} lines, focused value="${await page.evaluate(() => document.activeElement?.value)}"`);
await page.keyboard.press("Control+Enter");
await page.getByTestId("results").waitFor();
rec(`Ctrl+Enter -> ${await page.getByTestId("results").getAttribute("data-final-status")}`);
// tab order
const order = [];
await page.evaluate(() => document.body.focus());
await page.mouse.click(5, 5);
for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); order.push(await page.evaluate(() => { const a = document.activeElement; return (a?.getAttribute("aria-label") || a?.textContent || a?.tagName || "").trim().slice(0, 28); })); }
rec(`tab order: ${order.join(" > ")}`);
// 5. rapid checks and edits
await page.getByTestId("line-input").first().focus();
for (let i = 0; i < 8; i++) await page.keyboard.press("Control+Enter");
await page.waitForTimeout(800);
rec(`rapid ctrl+enter x8: results count=${await page.getByTestId("results").count()} checkLabel=${await page.getByTestId("check-button").textContent()}`);
// 6. edit after check -> stale; remove all lines; paste multiline
await page.getByTestId("line-input").first().fill("6x");
rec(`stale note visible: ${await page.getByTestId("stale-note").count()}`);
await page.getByTestId("line-input").first().fill("");
await page.getByTestId("check-button").click();
rec(`empty check nudge: ${await page.getByTestId("nudge").textContent().catch(() => "none")} ; results still: ${await page.getByTestId("results").count()}`);
await page.evaluate(() => navigator.clipboard?.writeText("a").catch(() => {}));
fs.writeFileSync(`${OUT}/sweep-log.txt`, out.join("\n"));
await browser.close();
