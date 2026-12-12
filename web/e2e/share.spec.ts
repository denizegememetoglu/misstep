import { expect, test } from "@playwright/test";

const b64url = (o: unknown) => "s1=" + Buffer.from(JSON.stringify(o), "utf8").toString("base64url");
const CHAIN = b64url({ i: "deriv-chain-02", l: ["cos(3x^2) * d/dx(3x^2)", "cos(3x^2)"] });

test("a share link pre-fills the problem and lines and checks once the engine is ready", async ({ page }) => {
  await page.goto(`/#${CHAIN}`);
  await expect(page.getByTestId("prompt-text")).toContainText("sin(3x^2)");
  await expect(page.getByTestId("line-input")).toHaveCount(2);
  await expect(page.getByTestId("line-input").nth(1)).toHaveValue("cos(3x^2)");
  // checks automatically once Pyodide is ready
  await expect(page.getByTestId("diagnosis-label")).toHaveText(/chain rule/i, { timeout: 150_000 });
  await expect(page.locator('[data-testid="line-row"][data-line-kind="wrong"]')).toHaveCount(1);
  // the hash is consumed so later edits and refreshes do not re-apply it
  expect(new URL(page.url()).hash).toBe("");
});

test("a custom-problem share link restores the custom problem", async ({ page }) => {
  await page.goto(`/#${b64url({ t: "factor", e: "x^2 - 5x + 6", l: ["(x-2)(x-3)"] })}`);
  await expect(page.getByTestId("prompt-text").locator(".sr-only")).toHaveText("Factor: x^2 - 5x + 6");
  await expect(page.getByTestId("line-input").first()).toHaveValue("(x-2)(x-3)");
  await expect(page.getByTestId("results")).toHaveAttribute("data-final-status", "correct", { timeout: 150_000 });
});

test("a broken share link is ignored", async ({ page }) => {
  await page.goto("/#s1=%%%not-valid");
  await expect(page.getByTestId("prompt-text")).not.toBeEmpty();
  await expect(page.getByTestId("line-input")).toHaveCount(1);
  await expect(page.getByTestId("line-input").first()).toHaveValue("");
});

test("Copy link produces a URL that reopens the same attempt", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "clipboard permissions are Chromium-only in Playwright");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Change problem" }).click();
  await page.getByTestId("problem-deriv-chain-02").click();
  await page.getByTestId("line-input").first().fill("cos(3x^2)");
  await page.getByTestId("copy-link").click();
  await expect(page.getByTestId("copy-link")).toHaveText("Link copied");
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain("#s1=");
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.getByTestId("line-input").first()).toHaveValue("cos(3x^2)");
  await expect(other.getByTestId("prompt-text")).toContainText("sin(3x^2)");
});

test("the syntax guide action opens the cheat sheet and focuses it", async ({ page }) => {
  await page.goto(`/#${b64url({ i: "deriv-chain-02", l: ["sin("] })}`);
  await expect(page.getByTestId("unparseable-card")).toBeVisible({ timeout: 150_000 });
  await page.getByRole("button", { name: "Open the syntax guide" }).click();
  const sheet = page.getByRole("region", { name: "Syntax cheat sheet" });
  await expect(sheet).toBeVisible();
  await expect(sheet).toBeFocused();
});

test("keyboard users reach the editor quickly: the problem list is a single tab stop", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("line-input").first().waitFor();
  await page.keyboard.press("Tab"); // skip link
  let steps = 0;
  while (steps < 25) {
    await page.keyboard.press("Tab");
    steps++;
    if (await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid === "line-input")) break;
  }
  expect(steps).toBeLessThan(25);
  // arrow keys move inside the problem list (it lives in the "Change problem" sheet)
  await page.getByRole("button", { name: "Change problem" }).click();
    await page.getByTestId("problem-deriv-chain-02").focus();
  await page.keyboard.press("ArrowDown");
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
  expect(focused).toMatch(/^problem-/);
  expect(focused).not.toBe("problem-deriv-chain-02");
});

test("engine load failure shows a friendly state and Try again recovers", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "worker request interception is only reliable in Chromium");
  await context.route("**/cdn.jsdelivr.net/**", (r) => r.abort());
  await page.goto("/");
  await expect(page.getByTestId("engine-loading")).toContainText("Could not load the math engine", { timeout: 30_000 });
  await expect(page.getByTestId("check-button")).toBeDisabled();
  // typing still works
  await page.getByTestId("line-input").first().fill("2x");
  await context.unroute("**/cdn.jsdelivr.net/**");
  await page.getByTestId("engine-retry").click();
  await expect(page.getByTestId("check-button")).toHaveText("Check my work", { timeout: 150_000 });
});

test("checking with every line empty shows a nudge instead of failing silently", async ({ page }) => {
  await page.goto(`/#${CHAIN}`);
  await expect(page.getByTestId("results")).toBeVisible({ timeout: 150_000 });
  for (const i of [1, 0]) await page.getByTestId("line-input").nth(i).fill("");
  await page.getByTestId("check-button").click();
  await expect(page.getByTestId("nudge")).toContainText("Write at least one line");
});

test("a power tower and a huge number come back quickly instead of hanging the checker", async ({ page }) => {
  // x^x^x^x at a sample point is 8^(8^16777216); 9^9^9 has 370 million digits
  await page.goto(`/#${b64url({ t: "simplify", e: "x^x^x^x", l: ["x"] })}`);
  await expect(page.getByTestId("results")).toHaveAttribute("data-final-status", "incorrect", { timeout: 150_000 });
  await page.getByTestId("line-input").first().fill("9^9^9");
  await page.getByTestId("check-button").click();
  await expect(page.getByTestId("unparseable-card")).toContainText(/too big/i, { timeout: 20_000 });
});
