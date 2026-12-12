import type { CheckResult } from "../engine/types";
import { BulbIcon, CheckIcon, CrossIcon, InfoIcon, WarnIcon } from "./Icons";

interface Props {
  result: CheckResult;
  stale: boolean;
  lineNo: (compactIndex: number) => number;
  hintBusy: boolean;
  onMoreHint: () => void;
  onCheatsheet: () => void;
  children?: React.ReactNode;
}

export function Results({ result, stale, lineNo, hintBusy, onMoreHint, onCheatsheet, children }: Props) {
  const idx = result.first_error_index;
  const line = idx === null ? null : lineNo(idx);
  const canMore = result.hint_level < result.max_hint_level;

  return (
    <section
      aria-labelledby="results-heading"
      data-testid="results"
      data-final-status={result.final_status}
      className={`mt-5 space-y-3 ${stale ? "opacity-75" : ""}`}
    >
      <h2 id="results-heading" className="sr-only">
        Results
      </h2>
      {stale && (
        <p className="flex items-center gap-2 rounded-lg border border-edge bg-sheet px-3 py-2 text-sm text-soft" data-testid="stale-note">
          <InfoIcon width={16} height={16} /> You changed a line since this check. Check again to refresh.
        </p>
      )}

      {result.final_status === "correct" && (
        <div data-testid="success-card" className="pen-in rounded-2xl border-2 border-green bg-greenbg p-5">
          <p className="flex items-center gap-2 font-display text-2xl font-semibold text-green">
            <CheckIcon width={28} height={28} /> Every line holds up
          </p>
          <p className="mt-1 text-ink">Each step follows from the one before it and the answer is finished. Nothing to circle.</p>
        </div>
      )}

      {result.final_status === "incomplete" && (
        <div data-testid="incomplete-card" className="rounded-2xl border-2 border-edge bg-sheet p-5">
          <p className="flex items-center gap-2 font-display text-xl font-semibold">
            <InfoIcon width={22} height={22} /> No mistakes so far, but you are not done
          </p>
          <p className="mt-1 text-soft">Every line is valid, but the last one is not a finished answer yet. Keep going.</p>
        </div>
      )}

      {result.final_status === "unparseable" && (
        <div data-testid="unparseable-card" className="rounded-2xl border-2 border-warn bg-warnbg p-5">
          <p className="flex items-center gap-2 font-display text-xl font-semibold text-warn">
            <WarnIcon width={22} height={22} /> {line ? `I can't read line ${line}` : "I can't read one of your lines"}
          </p>
          <p className="mt-1 text-ink">
            {idx !== null && result.steps[idx]?.detail ? `${result.steps[idx]!.detail} ` : ""}Check the format: use <code className="font-mono">^</code> for powers,{" "}
            <code className="font-mono">*</code> or nothing for multiplication, and one <code className="font-mono">=</code> per equation.
          </p>
          <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={onCheatsheet}>
            Open the syntax guide
          </button>
        </div>
      )}

      {result.final_status === "incorrect" && result.diagnosis && (
        <div data-testid="diagnosis-card" className="rounded-2xl border-2 border-red bg-redbg p-5">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-red">
            <CrossIcon width={20} height={20} /> {line ? `Line ${line}` : "First wrong line"}
          </p>
          <p className="mt-1 font-display text-2xl font-semibold" data-testid="diagnosis-label">
            {result.diagnosis.label}
          </p>
          <p className="mt-1 text-ink">{result.diagnosis.explanation}</p>
        </div>
      )}
      {result.final_status === "incorrect" && !result.diagnosis && (
        <div data-testid="diagnosis-card" className="rounded-2xl border-2 border-red bg-redbg p-5">
          <p className="font-display text-xl font-semibold">{line ? `Line ${line} does not follow from the line before` : "A line does not follow"}</p>
        </div>
      )}

      {result.hint && (
        <div data-testid="hint-card" className="rounded-2xl border-2 border-edge bg-sheet p-5">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-soft">
            <BulbIcon width={20} height={20} /> Hint {result.hint_level} of {result.max_hint_level}
          </p>
          <p className="mt-1 text-lg leading-snug" data-testid="hint-text">
            {result.hint}
          </p>
          {canMore && (
            <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={onMoreHint} disabled={hintBusy || stale} data-testid="more-hint">
              {hintBusy ? "Thinking…" : "Show another hint"}
            </button>
          )}
          {!canMore && <p className="mt-2 text-sm text-soft">That is the most specific hint. The next move is yours.</p>}
        </div>
      )}

      {result.notes.length > 0 && (
        <ul className="space-y-1.5" aria-label="Notes">
          {result.notes.map((n, i) => (
            <li key={i} className="flex items-start gap-2 rounded-lg border border-edge bg-sheet px-3 py-2 text-sm">
              <InfoIcon width={16} height={16} className="mt-0.5 shrink-0" /> {n.text}
            </li>
          ))}
        </ul>
      )}

      {!stale && children}

      <p className="text-xs text-soft" data-testid="elapsed">
        Checked in {result.elapsed_ms} ms
      </p>
    </section>
  );
}
