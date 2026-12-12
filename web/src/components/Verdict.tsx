import type { ReactNode } from "react";
import type { CheckResult } from "../engine/types";
import { ArrowRightIcon, InfoIcon } from "./Icons";

interface Props {
  result: CheckResult;
  stale: boolean;
  /** shown on success: what the student repaired and what comes next */
  repaired: string[];
  suggestion: { label: string; title: string } | null;
  nextTitle: string | null;
  onNext: () => void;
  onPractice: () => void;
  onJournal: () => void;
  children?: ReactNode;
}

function DrawnCheck() {
  return (
    <svg className="check-draw" width="52" height="52" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <circle cx="22" cy="22" r="20" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <path d="M12 23.5l7 7 14-16" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Verdict({ result, stale, repaired, suggestion, nextTitle, onNext, onPractice, onJournal, children }: Props) {
  return (
    <section aria-labelledby="results-heading" data-testid="results" data-final-status={result.final_status} className="mt-6 space-y-4">
      <h2 id="results-heading" className="sr-only">
        Results
      </h2>
      {stale && (
        <p className="m-0 flex items-center gap-2 text-sm text-ink2" data-testid="stale-note">
          <InfoIcon width={16} height={16} /> You changed a line since this check. Check again to refresh.
        </p>
      )}

      {result.final_status === "correct" && (
        <div data-testid="success-card" className="success flex gap-4 rounded-[10px] border border-green/40 bg-greenwash p-5 sm:p-6">
          <div className="shrink-0 text-green">
            <DrawnCheck />
          </div>
          <div className="min-w-0">
            <p className="m-0 font-display text-[1.75rem] font-semibold leading-tight text-green">Every line holds up.</p>
            <p className="mt-1 text-ink">Each step follows from the one before it, and the answer is finished.</p>
            {repaired.length > 0 && (
              <p className="mt-2 text-ink">
                You caught the {repaired.join(" and ").toLowerCase()} yourself. That is the skill, and it is now in your journal.
              </p>
            )}
            {suggestion && (
              <p className="mt-2 text-sm text-ink2">
                {suggestion.label} came up before. A similar one, <em className="not-italic font-medium text-ink">{suggestion.title}</em>, is ready when you are.{" "}
                <button type="button" className="btn btn-text btn-sm !min-h-0 !px-0" onClick={onPractice}>
                  Try it
                </button>
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {nextTitle && (
                <button type="button" className="btn" onClick={onNext} data-testid="next-problem">
                  Next problem <ArrowRightIcon width={16} height={16} />
                </button>
              )}
              <button type="button" className="btn btn-text btn-sm !justify-start" onClick={onJournal}>
                Open my mistake journal
              </button>
            </div>
          </div>
        </div>
      )}

      {result.final_status === "incomplete" && (
        <div data-testid="incomplete-card" className="flex items-start gap-3 rounded-[10px] border border-rule-2 bg-surface p-4">
          <InfoIcon width={20} height={20} className="mt-0.5 shrink-0 text-ink2" />
          <div>
            <p className="m-0 font-display text-lg font-semibold">No mistakes so far, but you are not done.</p>
            <p className="mt-1 text-ink2">Every line is valid, but the last one is not a finished answer yet. Keep going.</p>
          </div>
        </div>
      )}

      {result.notes.length > 0 && (
        <ul className="m-0 list-none space-y-1.5 p-0" aria-label="Notes">
          {result.notes.map((n, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-ink2">
              <InfoIcon width={16} height={16} className="mt-0.5 shrink-0" /> {n.text}
            </li>
          ))}
        </ul>
      )}

      {!stale && children}

      <p className="m-0 text-[0.8125rem] text-ink3" data-testid="elapsed">
        Checked in {result.elapsed_ms} ms
      </p>
    </section>
  );
}
