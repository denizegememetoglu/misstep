import { describe, expect, it } from "vitest";
import type { CheckResult } from "../engine/types";
import { announcement, buildCustomProblem, isStale, lineView } from "./view";

const base: CheckResult = {
  ok: false,
  final_status: "incorrect",
  first_error_index: 1,
  steps: [
    { index: 0, input: "a", latex: "a", status: "valid", detail: "" },
    { index: 1, input: "b", latex: "b", status: "invalid", detail: "not equal" },
    { index: 2, input: "c", latex: "c", status: "not_checked", detail: "" },
  ],
  diagnosis: { type: "missing_chain_rule", label: "Missing chain rule", confidence: 0.9, explanation: "x" },
  hint: "h",
  hint_level: 1,
  max_hint_level: 3,
  notes: [],
  elapsed_ms: 5,
};

describe("lineView", () => {
  it("maps statuses to views", () => {
    expect(lineView(base, 0, false).kind).toBe("valid");
    expect(lineView(base, 1, false)).toMatchObject({ kind: "wrong", label: "Missing chain rule" });
    expect(lineView(base, 2, false).kind).toBe("pending");
  });
  it("is idle when stale or missing", () => {
    expect(lineView(base, 0, true).kind).toBe("idle");
    expect(lineView(null, 0, false).kind).toBe("idle");
    expect(lineView(base, undefined, false).kind).toBe("idle");
  });
});

describe("announcement", () => {
  it("names the visible line number", () => {
    expect(announcement(base, (i) => i + 2)).toBe("Line 3 looks wrong: missing chain rule");
  });
  it("covers correct and incomplete", () => {
    expect(announcement({ ...base, final_status: "correct" }, (i) => i + 1)).toMatch(/correct/);
    expect(announcement({ ...base, final_status: "incomplete" }, (i) => i + 1)).toMatch(/not finished/);
  });
});

describe("custom problems and staleness", () => {
  it("builds a solve problem with an equation", () => {
    const p = buildCustomProblem("solve", "x^2 = 4");
    expect(p).toMatchObject({ type: "solve", equation: "x^2 = 4", expr: null, topic: "equations" });
  });
  it("returns null for empty input", () => {
    expect(buildCustomProblem("expand", "  ")).toBeNull();
  });
  it("detects stale results", () => {
    expect(isStale(["a"], ["a"])).toBe(false);
    expect(isStale(["a"], ["b"])).toBe(true);
    expect(isStale(null, ["b"])).toBe(false);
  });
});
