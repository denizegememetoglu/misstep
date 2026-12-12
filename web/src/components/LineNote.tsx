import { useEffect, useState } from "react";
import type { CheckResult } from "../engine/types";
import { BulbIcon, InfoIcon } from "./Icons";

interface Props {
  result: CheckResult;
  /** visible 1-based number of the flagged line */
  lineNo: number;
  stale: boolean;
  hintBusy: boolean;
  onMoreHint: () => void;
  onCheatsheet: () => void;
  /** present only when this mistake type is kept in the journal */
  onReflect?: (text: string) => void;
}

/** The teacher's margin note, rendered directly under the first wrong line. */
export function LineNote({ result, lineNo, stale, hintBusy, onMoreHint, onCheatsheet, onReflect }: Props) {
  const unreadable = result.final_status === "unparseable";
  const idx = result.first_error_index;
  const detail = idx !== null ? result.steps[idx]?.detail : "";
  const canMore = result.hint_level < result.max_hint_level;

  // A hint ladder you climb on purpose: the next rung unlocks two seconds after the current one is shown.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    const t = window.setTimeout(() => setSettled(true), 2000);
    return () => window.clearTimeout(t);
  }, [result.hint_level]);

  const [reflecting, setReflecting] = useState(false);
  const [words, setWords] = useState("");
  const [saved, setSaved] = useState(false);

  return (
    <div
      className={`note ${unreadable ? "note-amber" : ""} ${stale ? "is-stale" : ""}`}
      data-testid={unreadable ? "unparseable-card" : "diagnosis-card"}
      role="group"
      aria-label={`Note on line ${lineNo}`}
    >
      {stale && (
        <p className="m-0 mb-1 flex items-center gap-1.5 text-[0.8125rem] text-ink2">
          <InfoIcon width={14} height={14} /> From your last check
        </p>
      )}
      {unreadable ? (
        <>
          <p className="note-title">I can't read line {lineNo}</p>
          <p className="mt-1 text-ink">
            {detail ? `${detail} ` : ""}Use <code className="font-mono">^</code> for powers, <code className="font-mono">*</code> or nothing for multiplication, and one{" "}
            <code className="font-mono">=</code> per equation.
          </p>
          <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={onCheatsheet}>
            Open the syntax guide
          </button>
        </>
      ) : result.diagnosis ? (
        <>
          <p className="note-title" data-testid="diagnosis-label">
            {result.diagnosis.label}
          </p>
          <p className="mt-1 text-ink">{result.diagnosis.explanation}</p>
        </>
      ) : (
        <p className="note-title">Line {lineNo} does not follow from the line before</p>
      )}

      {result.hint && (
        <div data-testid="hint-card" className="mt-3 border-t border-[color-mix(in_srgb,var(--ink)_12%,transparent)] pt-3">
          <div className="flex items-center gap-3 text-[0.8125rem] font-medium text-ink2">
            <BulbIcon width={16} height={16} />
            <span>
              Hint {result.hint_level} of {result.max_hint_level}
            </span>
            <ol className="ladder" aria-hidden="true">
              {Array.from({ length: result.max_hint_level }, (_, i) => (
                <li key={i} className={i < result.hint_level ? "on" : ""} />
              ))}
            </ol>
          </div>
          <p className="hint-text" data-testid="hint-text">
            {result.hint}
          </p>
          {canMore && !unreadable && (
            <button
              type="button"
              className={`btn btn-ghost btn-sm mt-3 ${!settled && !hintBusy ? "btn-wait" : ""}`}
              onClick={onMoreHint}
              disabled={hintBusy || stale || !settled}
              data-testid="more-hint"
            >
              {hintBusy ? "Thinking…" : "Show another hint"}
            </button>
          )}
          {!canMore && <p className="mb-0 mt-2 text-sm text-ink2">That is as specific as it gets. The next move is yours.</p>}
        </div>
      )}

      {onReflect && !unreadable && (
        <div className="mt-3">
          {saved ? (
            <p className="m-0 text-sm text-ink2">Saved to your journal.</p>
          ) : reflecting ? (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!words.trim()) return;
                onReflect(words);
                setSaved(true);
              }}
            >
              <label htmlFor="reflect-input" className="w-full text-sm text-ink2">
                What were you trying to do on this line?
              </label>
              <input id="reflect-input" className="field min-w-0 flex-1" value={words} onChange={(e) => setWords(e.target.value)} maxLength={240} autoComplete="off" />
              <button type="submit" className="btn btn-ghost btn-sm" disabled={!words.trim()}>
                Save
              </button>
            </form>
          ) : (
            <button type="button" className="btn btn-text btn-sm !px-0" onClick={() => setReflecting(true)}>
              Say it in your own words
            </button>
          )}
        </div>
      )}
    </div>
  );
}
