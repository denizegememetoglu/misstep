import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Deterministic fake verdict (same idea as redpen.spec.ts): a line containing "wrong" is the first wrong line.
const OVERRIDE = `

def _fake_check(problem, steps, hint_level=1):
    out = []
    bad = None
    for i, raw in enumerate(steps):
        if bad is None and "wrong" in raw:
            bad = i
            out.append({"index": i, "input": raw, "latex": raw, "status": "invalid", "detail": "This line is not equal to the line before it."})
        elif bad is not None:
            out.append({"index": i, "input": raw, "latex": raw, "status": "not_checked", "detail": "Fix the earlier line first."})
        else:
            out.append({"index": i, "input": raw, "latex": raw, "status": "valid", "detail": ""})
    if bad is None:
        return {"ok": True, "final_status": "correct", "first_error_index": None, "steps": out, "diagnosis": None,
                "hint": None, "hint_level": hint_level, "max_hint_level": 3, "notes": [], "elapsed_ms": 5}
    return {
        "ok": False, "final_status": "incorrect", "first_error_index": bad, "steps": out,
        "diagnosis": {"type": "missing_chain_rule", "label": "Missing chain rule", "confidence": 0.9,
                      "explanation": "The inside function was not differentiated.", "focus": "3x^2"},
        "hint": "Look at how you differentiated the inside.", "hint_level": hint_level, "max_hint_level": 3, "notes": [], "elapsed_ms": 5,
    }

check_solution = _fake_check
`;

test("math keys insert at the caret and unicode notation is normalised", async ({ page }) => {
  await page.goto("/");
  const input = page.getByTestId("line-input").first();
  await input.fill("2");
  await page.getByRole("button", { name: "square root", exact: true }).click();
  await expect(input).toHaveValue("2sqrt()");
  await expect(input).toBeFocused();
  // the caret is placed inside the brackets on the next frame
  await page.waitForFunction(() => (document.activeElement as HTMLInputElement).selectionStart === 6);
  await page.keyboard.type("x");
  await expect(input).toHaveValue("2sqrt(x)");
  await input.fill("x² − 9 × 2");
  await expect(input).toHaveValue("x^2 - 9 * 2");
});

test("a diagnosed mistake lands in the journal, a clean solve credits the problem", async ({ page }) => {
  await page.route("**/engine/misstep_engine/api.py*", async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()) + OVERRIDE });
  });
  await page.goto("/");
  await expect(page.getByTestId("check-button")).toHaveText("Check my work", { timeout: 150_000 });
  await page.getByRole("button", { name: "Change problem" }).click();
  await page.getByTestId("problem-deriv-chain-02").click();
  const input = page.getByTestId("line-input").first();
  await input.fill("cos(3x^2) wrong");
  await page.getByTestId("check-button").click();
  await expect(page.getByTestId("diagnosis-label")).toHaveText("Missing chain rule");
  // the note sits inside the wrong row, under the line
  await expect(page.locator('[data-line-kind="wrong"] [data-testid="diagnosis-card"]')).toBeVisible();
  // the hint ladder unlocks on purpose, not instantly
  await expect(page.getByTestId("more-hint")).toBeVisible();

  await page.getByRole("button", { name: /Mistake journal/ }).click();
  const dialog = page.getByRole("dialog", { name: "Mistake journal" });
  await expect(dialog.getByTestId("journal-list")).toContainText("Missing chain rule");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");

  await input.fill("6x cos(3x^2)");
  await page.getByTestId("check-button").click();
  await expect(page.getByTestId("success-card")).toContainText("Every line holds up");
  await expect(page.getByTestId("success-card")).toContainText("missing chain rule");
  await expect(page.getByTestId("next-problem")).toBeVisible();
});

test("the problem sheet is accessible in both themes", async ({ page }) => {
  await page.goto("/");
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.getByRole("button", { name: /switch to dark theme/i }).click();
    await page.getByRole("button", { name: "Change problem" }).click();
    await expect(page.getByRole("dialog", { name: "Choose a problem" })).toBeVisible();
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await page.keyboard.press("Escape");
  }
});

test("phone layout: editor and Check are reachable, keys are touch sized", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const input = page.getByTestId("line-input").first();
  await expect(input).toBeVisible();
  const box = await input.boundingBox();
  expect(box!.y).toBeLessThan(740); // the first line is on the first screen
  const key = await page.getByRole("button", { name: "power", exact: true }).boundingBox();
  expect(key!.height).toBeGreaterThanOrEqual(40);
});
