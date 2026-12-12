import type { CheckResult, Problem, ProblemType } from "../engine/types";

export type LineKind = "valid" | "wrong" | "unparseable" | "pending" | "restatement" | "idle";

export interface LineView {
  kind: LineKind;
  /** short text shown in the margin, never relies on color alone */
  label: string;
  detail: string;
}

export function lineView(result: CheckResult | null, compactIndex: number | undefined, stale: boolean): LineView {
  if (!result || compactIndex === undefined || stale) return { kind: "idle", label: "", detail: "" };
  const s = result.steps[compactIndex];
  if (!s) return { kind: "idle", label: "", detail: "" };
  switch (s.status) {
    case "valid":
      return { kind: "valid", label: "ok", detail: s.detail };
    case "restatement":
      return { kind: "restatement", label: "restates the problem", detail: s.detail };
    case "invalid":
      return { kind: "wrong", label: result.diagnosis?.label ?? "first wrong line", detail: s.detail };
    case "unparseable":
      return { kind: "unparseable", label: "can't read this", detail: s.detail };
    case "not_checked":
      return { kind: "pending", label: "not checked yet", detail: s.detail };
  }
}

/** One short sentence for the aria-live region. `lineNo` maps compact index to the visible 1-based line number. */
export function announcement(result: CheckResult, lineNo: (compactIndex: number) => number): string {
  const idx = result.first_error_index;
  switch (result.final_status) {
    case "correct":
      return "All lines check out. The solution is correct.";
    case "incomplete":
      return "Every line is valid, but the solution is not finished yet.";
    case "unparseable":
      return idx === null ? "A line could not be read." : `Line ${lineNo(idx)} could not be read.`;
    case "incorrect": {
      const what = result.diagnosis?.label ? `: ${result.diagnosis.label.toLowerCase()}` : "";
      return idx === null ? "Something looks wrong." : `Line ${lineNo(idx)} looks wrong${what}`;
    }
  }
}

export const TYPE_LABEL: Record<ProblemType, string> = {
  simplify: "Simplify",
  expand: "Expand",
  factor: "Factor",
  solve: "Solve",
  derivative: "Differentiate",
  integral: "Integrate",
};

const TOPIC_OF: Record<ProblemType, Problem["topic"]> = {
  simplify: "algebra",
  expand: "algebra",
  factor: "algebra",
  solve: "equations",
  derivative: "derivatives",
  integral: "integrals",
};

export function buildCustomProblem(type: ProblemType, text: string): Problem | null {
  const t = text.trim();
  if (!t) return null;
  const isEq = type === "solve";
  const prompt =
    type === "derivative"
      ? `Differentiate f(x) = ${t}`
      : type === "integral"
        ? `Integrate ${t} dx`
        : type === "solve"
          ? `Solve ${t}`
          : `${TYPE_LABEL[type]}: ${t}`;
  return {
    id: "custom",
    topic: TOPIC_OF[type],
    type,
    title: "Custom problem",
    prompt,
    expr: isEq ? null : t,
    equation: isEq ? t : null,
    var: "x",
    difficulty: 1,
  };
}

/** Plain-text math to show inside the prompt line (the part after the verb). */
export function promptMath(p: Problem): string | null {
  return p.equation ?? p.expr;
}

export function isStale(checked: string[] | null, current: string[]): boolean {
  if (!checked) return false;
  return checked.length !== current.length || checked.some((t, i) => t !== current[i]);
}
