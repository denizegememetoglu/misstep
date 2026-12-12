// Captures gallery screenshots from the real engine (no fake verdicts): idle, red pen with hint 2, all correct.
// Usage (from web/): node scripts/gallery-shots.mjs <baseURL>   e.g. http://127.0.0.1:4322/misstep/
// Writes test-results/design/real-{desktop,mobile}-{light,dark}-{idle,redpen,correct}.png
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://127.0.0.1:4322/misstep/";
const OUT = "test-results/design";
const share = (o) => "#s1=" + Buffer.from(JSON.stringify(o), "utf8").toString("base64url");
const WRONG = { i: "deriv-chain-02", l: ["cos(3x^2) * d/dx(3x^2)", "cos(3x^2)"] };
const RIGHT = { i: "deriv-chain-02", l: ["cos(3x^2) * d/dx(3x^2)", "6x cos(3x^2)"] };

const browser = await chromium.launch();
const variants = [
  { name: "desktop", viewport: { width: 1280, height: 900 }, mobile: false },
  { name: "mobile", viewport: { width: 390, height: 844 }, mobile: true },
];
for (const v of variants) {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: v.viewport, deviceScaleFactor: v.mobile ? 2 : 1, isMobile: v.mobile, hasTouch: v.mobile, colorScheme: theme });
    await ctx.addInitScript((t) => localStorage.setItem("misstep.theme", t), theme);
    const page = await ctx.newPage();
    const shot = async (state) => {
      await page.addStyleTag({ content: ".topbar{position:static !important}" });
      await page.mouse.move(0, 0);
      await page.screenshot({ path: `${OUT}/real-${v.name}-${theme}-${state}.png`, fullPage: true });
    };
    await page.goto(base);
    await page.waitForFunction(() => /check my work/i.test(document.querySelector('[data-testid="check-button"]')?.textContent ?? ""), null, { timeout: 180000 });
    await page.waitForTimeout(500);
    await shot("idle");
    // red pen: the share link fills the lines and checks them once the engine is ready
    await page.goto("about:blank");
    await page.goto(base + share(WRONG));
    await page.getByTestId("more-hint").waitFor({ timeout: 180000 });
    await page.waitForTimeout(2300); // the next rung unlocks two seconds after the last
    await page.getByTestId("more-hint").click();
    await page.waitForTimeout(700);
    await shot("redpen");
    await page.goto("about:blank");
    await page.goto(base + share(RIGHT));
    await page.getByTestId("success-card").waitFor({ timeout: 180000 });
    await page.waitForTimeout(1200);
    await shot("correct");
    await ctx.close();
  }
}
await browser.close();
console.log("done");
