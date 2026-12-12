// Captures design screenshots (idle, red-pen with hint, all-correct) for a built app.
// Usage: node scripts/design-shots.mjs <label> <port> <distDir>   (serves distDir itself on 127.0.0.1:<port>)
import { chromium } from "@playwright/test";
import { preview } from "vite";

const [label = "after", port = "4180", distDir = "dist"] = process.argv.slice(2);
const server = await preview({ root: process.cwd(), configFile: false, base: "/", build: { outDir: distDir }, preview: { host: "127.0.0.1", port: Number(port), strictPort: true } });
const OUT = "test-results/design";
const OVERRIDE = `

def _fake_check(problem, steps, hint_level=1):
    out = []
    bad = None
    for i, raw in enumerate(steps):
        if bad is None and raw.strip() == "cos(3x^2)":
            bad = i
            out.append({"index": i, "input": raw, "latex": raw, "status": "invalid", "detail": "This line is not equal to the line before it."})
        elif bad is not None:
            out.append({"index": i, "input": raw, "latex": raw, "status": "not_checked", "detail": "Fix the earlier line first."})
        else:
            out.append({"index": i, "input": raw, "latex": raw, "status": "valid", "detail": ""})
    if bad is None:
        return {"ok": True, "final_status": "correct", "first_error_index": None, "steps": out, "diagnosis": None,
                "hint": None, "hint_level": hint_level, "max_hint_level": 3, "notes": [], "elapsed_ms": 9}
    hints = ["Look at how you differentiated the inside.", "Which rule handles a function inside a function?", "Check the factor that comes from 3x^2."]
    return {
        "ok": False, "final_status": "incorrect", "first_error_index": bad, "steps": out,
        "diagnosis": {"type": "missing_chain_rule", "label": "Missing chain rule", "confidence": 0.9,
                      "explanation": "The inside function was not differentiated.", "focus": "3x^2"},
        "hint": hints[min(hint_level, 3) - 1], "hint_level": hint_level, "max_hint_level": 3, "notes": [], "elapsed_ms": 12,
    }

check_solution = _fake_check
`;

const browser = await chromium.launch();
const variants = [
  { name: "desktop", viewport: { width: 1280, height: 900 }, mobile: false },
  { name: "mobile", viewport: { width: 390, height: 844 }, mobile: true },
];
for (const v of variants) {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({
      viewport: v.viewport,
      deviceScaleFactor: v.mobile ? 2 : 1,
      isMobile: v.mobile,
      hasTouch: v.mobile,
      colorScheme: theme,
    });
    await ctx.addInitScript((t) => localStorage.setItem("misstep.theme", t), theme);
    const page = await ctx.newPage();
    await page.route("**/engine/misstep_engine/api.py*", async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, body: (await res.text()) + OVERRIDE });
    });
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.getByTestId("check-button").waitFor();
    await page.waitForFunction(() => /check my work/i.test(document.querySelector('[data-testid="check-button"]')?.textContent ?? ""), null, { timeout: 150000 });
    await page.locator('[data-testid^="problem-"]').first().click({ force: true }).catch(() => {});
    const shot = async (state) => (await page.addStyleTag({ content: ".topbar{position:static !important}" }), page.screenshot({ path: `${OUT}/${label}-${v.name}-${theme}-${state}.png`, fullPage: true }));
    await shot("idle");
    const fill = async (lines) => {
      for (let i = 0; i < lines.length; i++) {
        const inputs = page.getByTestId("line-input");
        await inputs.nth(i).fill(lines[i]);
        if (i < lines.length - 1) await inputs.nth(i).press("Enter");
      }
    };
    await fill(["sin(3x^2)", "cos(3x^2)", "6x cos(3x^2)"]);
    await page.getByTestId("check-button").click();
    await page.getByTestId("more-hint").waitFor();
    await page.getByTestId("more-hint").click();
    await page.getByText(/Which rule/).first().waitFor();
    await shot("redpen");
    // all correct: replace lines
    const n = await page.getByTestId("line-input").count();
    for (let i = 0; i < n; i++) await page.getByTestId("line-input").nth(i).fill(["sin(3x^2)", "cos(3x^2) * 6x", "6x cos(3x^2)"][i] ?? "");
    await page.getByTestId("check-button").click();
    await page.getByTestId("success-card").waitFor();
    await page.waitForTimeout(900);
    await shot("correct");
    await ctx.close();
  }
}
await browser.close();
await new Promise((r) => server.httpServer.close(r));
console.log("done", label);
