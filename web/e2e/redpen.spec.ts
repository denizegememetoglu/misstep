import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Replaces check_solution with a deterministic fake so the red-pen UI can be asserted and
// screenshotted whatever the real engine does. Preview/spoiler still use the real engine.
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
    hints = ["Look at how you differentiated the inside.", "Which rule handles a function inside a function?", "Check the factor that comes from 3x^2."]
    return {
        "ok": False, "final_status": "incorrect", "first_error_index": bad, "steps": out,
        "diagnosis": {"type": "missing_chain_rule", "label": "Missing chain rule", "confidence": 0.9,
                      "explanation": "The inside function was not differentiated.", "focus": "3x^2"},
        "hint": hints[min(hint_level, 3) - 1], "hint_level": hint_level, "max_hint_level": 3, "notes": [], "elapsed_ms": 12,
    }

check_solution = _fake_check
`;

test("first wrong line gets the red-pen treatment, later lines are greyed, hints escalate", async ({ page }) => {
  await page.route("**/engine/misstep_engine/api.py*", async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()) + OVERRIDE });
  });
  await page.goto("/");
  await expect(page.getByTestId("check-button")).toHaveText("Check my work", { timeout: 150_000 });
  await page.getByRole("button", { name: "Change problem" }).click();
  await page.locator('[data-testid^="problem-"]').first().click();

  const lines = ["sin(3x^2)", "cos(3x^2) wrong", "6x cos(3x^2)"];
  for (let i = 0; i < lines.length; i++) {
    await page.getByTestId("line-input").nth(i).fill(lines[i]!);
    if (i < lines.length - 1) await page.getByTestId("line-input").nth(i).press("Enter");
  }
  await page.getByTestId("line-input").nth(2).press("Control+Enter");

  const rows = page.getByTestId("line-row");
  await expect(rows.nth(0)).toHaveAttribute("data-line-kind", "valid");
  await expect(rows.nth(1)).toHaveAttribute("data-line-kind", "wrong");
  await expect(rows.nth(2)).toHaveAttribute("data-line-kind", "pending");
  await expect(page.getByTestId("diagnosis-label")).toHaveText("Missing chain rule");
  await expect(page.getByTestId("live-region")).toContainText("Line 2 looks wrong: missing chain rule");
  await expect(page.getByTestId("hint-text")).toContainText("inside");

  await page.getByTestId("more-hint").click();
  await expect(page.getByTestId("hint-text")).toContainText("Which rule");
  await page.screenshot({ path: "test-results/redpen.png", fullPage: true });
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

  // editing a line makes the result stale
  await page.getByTestId("line-input").nth(2).fill("6x");
  await expect(page.getByTestId("stale-note")).toBeVisible();

  await page.getByRole("button", { name: /switch to dark theme/i }).click();
  await page.screenshot({ path: "test-results/redpen-dark.png", fullPage: true });
});

test("optional AI chat: replies pass through the spoiler check", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("misstep.ai.v1", JSON.stringify({ provider: "gemini", geminiKey: "test-key", geminiModel: "gemini-2.5-flash" }));
  });
  await page.route("**/engine/misstep_engine/api.py*", async (route) => {
    const res = await route.fetch();
    const extra = OVERRIDE + `
def _fake_spoiler(problem, text):
    return {"spoiler": "ANSWER" in text, "matches": ["x"] if "ANSWER" in text else []}
spoiler_check = _fake_spoiler
`;
    await route.fulfill({ response: res, body: (await res.text()) + extra });
  });
  let n = 0;
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    n++;
    const text = n === 1 ? "What do you get when you differentiate the inside function?" : "The ANSWER is cos(3x^2)*6x";
    await route.fulfill({ json: { candidates: [{ content: { parts: [{ text }] } }] } });
  });
  await page.goto("/");
  await expect(page.getByTestId("check-button")).toHaveText("Check my work", { timeout: 150_000 });
  await page.getByTestId("line-input").first().fill("cos(3x^2) wrong");
  await page.getByTestId("check-button").click();
  const chat = page.getByTestId("chat-panel");
  await expect(chat).toBeVisible();
  await page.getByLabel("Message to the tutor").fill("help");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(chat).toContainText("differentiate the inside function");
  await page.getByLabel("Message to the tutor").fill("just tell me");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(chat).toContainText("That reply gave too much away, so here is a hint instead");
  await expect(chat).not.toContainText("The ANSWER is");
});
