import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";

mkdirSync("test-results", { recursive: true });

test("checks a solution end to end", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("misstep");
  await page.getByTestId("line-input").first().waitFor();

  // Editing is allowed while the engine loads; Check is disabled until ready.
  const check = page.getByTestId("check-button");
  await page.screenshot({ path: "test-results/home-loading.png", fullPage: true });

  // Pyodide comes from the CDN: allow a long first load.
  await expect(check).toHaveText("Check my work", { timeout: 150_000 });
  await expect(page.getByTestId("engine-info")).toBeVisible();

  // Pick the first bank/fallback problem that is a derivative if available, else the first one.
  await page.getByRole("button", { name: "Change problem" }).click();
  const first = page.locator('[data-testid^="problem-"]').first();
  await first.click();
  await expect(page.getByTestId("prompt-text")).not.toBeEmpty();

  // Type three lines using Enter to add lines.
  const input = page.getByTestId("line-input").first();
  await input.fill("x + 1");
  await input.press("Enter");
  await page.getByTestId("line-input").nth(1).fill("x + 2");
  await page.getByTestId("line-input").nth(1).press("Enter");
  await page.getByTestId("line-input").nth(2).fill("x + 3");
  await expect(page.getByTestId("line-input")).toHaveCount(3);
  // live preview renders KaTeX for a parseable line
  await expect(page.getByTestId("line-preview").first().locator(".katex")).toBeVisible();

  await page.screenshot({ path: "test-results/home.png", fullPage: true });

  await check.click();
  const results = page.getByTestId("results");
  await expect(results).toBeVisible();
  // one result entry per line
  await expect(page.getByTestId("line-row")).toHaveCount(3);
  await expect(page.locator('[data-testid="line-row"]:not([data-line-kind="idle"])')).toHaveCount(3);
  // a diagnosis, hint, success, nudge or unparseable card must be present
  // the red-pen note sits under the wrong line, the other verdicts live in the results section
  await expect(page.locator('[data-testid="diagnosis-card"], [data-testid="success-card"], [data-testid="incomplete-card"], [data-testid="unparseable-card"]').first()).toBeVisible();
  await expect(page.getByTestId("elapsed")).toContainText("ms");
  await expect(page.getByTestId("live-region")).not.toBeEmpty();

  await page.screenshot({ path: "test-results/checked.png", fullPage: true });

  // Dark mode screenshot
  await page.getByRole("button", { name: /switch to dark theme/i }).click();
  await page.screenshot({ path: "test-results/checked-dark.png", fullPage: true });

  expect(errors).toEqual([]);
});

test("mobile layout has no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByTestId("line-input").first().waitFor();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
});

test("how it works dialog opens and closes with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("a classic-mistake chip loads a demo and checks it", async ({ page }) => {
  await page.goto("/");
  const chips = page.getByTestId("demo-chip");
  await expect(chips.first()).toBeVisible({ timeout: 20_000 }); // data/demo_cases.json is synced at build time
  await expect(page.getByTestId("check-button")).toHaveText("Check my work", { timeout: 150_000 });
  await chips.first().click();
  const n = await page.getByTestId("line-input").count();
  expect(n).toBeGreaterThan(0);
  await page.getByTestId("check-button").click();
  await expect(page.getByTestId("results")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("line-row")).toHaveCount(n);
  await expect(page.getByTestId("hint-card").or(page.getByTestId("success-card")).first()).toBeVisible();
  await page.screenshot({ path: "test-results/demo-checked.png", fullPage: true });
});
