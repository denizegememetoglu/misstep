import { useState } from "react";
import type { Problem } from "../engine/types";
import { allEntries, daysUntil, statusOf, suggestProblem, type Journal } from "../lib/journal";
import { Dialog } from "./Dialog";

interface Props {
  open: boolean;
  onClose: () => void;
  journal: Journal;
  now: number;
  bank: Problem[];
  solved: Set<string>;
  currentId: string | null;
  onPractice: (p: Problem, type: string) => void;
  onClear: () => void;
}

function ago(ms: number, now: number): string {
  const d = Math.floor((now - ms) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

export function JournalDialog({ open, onClose, journal, now, bank, solved, currentId, onPractice, onClear }: Props) {
  const entries = allEntries(journal);
  const [confirm, setConfirm] = useState(false);
  return (
    <Dialog open={open} onClose={() => (setConfirm(false), onClose())} title="Mistake journal" wide>
      <p className="text-sm text-ink2">
        Misstep remembers the kinds of slips you make, only on this device. A similar problem comes back after a day, then a few days, then a week or two. That
        is when practice sticks best.
      </p>
      {entries.length === 0 ? (
        <p className="mt-6 rounded-[10px] border border-rule bg-paper p-4 text-ink2">
          Nothing here yet, which is fine. When Misstep names a mistake in your work it lands here, with a chance to try a similar problem later.
        </p>
      ) : (
        <ul className="m-0 mt-4 list-none divide-y divide-rule p-0" data-testid="journal-list">
          {entries.map((e) => {
            const st = statusOf(e, now);
            const s = suggestProblem(e, bank, solved, currentId);
            return (
              <li key={e.type} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="m-0 font-display text-lg font-semibold">{e.label}</p>
                  <p className="m-0 text-sm text-ink2">
                    {st === "due" ? "Ready for a retry" : st === "steady" ? "Looking steady" : `Back in ${daysUntil(e, now)} day${daysUntil(e, now) === 1 ? "" : "s"}`}
                  </p>
                </div>
                <p className="mt-0.5 text-sm text-ink3">
                  Seen {e.count} time{e.count === 1 ? "" : "s"}, last {ago(e.lastSeen, now)}.
                  {e.repaired > 0 && ` Fixed on your own ${e.repaired} time${e.repaired === 1 ? "" : "s"}.`}
                  {e.transferred > 0 && ` Handled cleanly in ${e.transferred} new problem${e.transferred === 1 ? "" : "s"}.`}
                </p>
                {e.notes.length > 0 && (
                  <ul className="mt-2 list-none space-y-1 p-0 text-sm text-ink2">
                    {e.notes.map((n, i) => (
                      <li key={i} className="hand text-lg leading-snug">
                        "{n}"
                      </li>
                    ))}
                  </ul>
                )}
                {s && (
                  <button type="button" className={`btn btn-sm mt-3 ${st === "due" ? "" : "btn-ghost"}`} onClick={() => (onPractice(s, e.type), onClose())}>
                    Practice a similar problem: {s.title}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {entries.length > 0 && (
        <div className="mt-4 border-t border-rule pt-3">
          {confirm ? (
            <p className="m-0 flex flex-wrap items-center gap-2 text-sm">
              Clear the whole journal?
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => (onClear(), setConfirm(false))}>
                Yes, clear it
              </button>
              <button type="button" className="btn btn-text btn-sm" onClick={() => setConfirm(false)}>
                Keep it
              </button>
            </p>
          ) : (
            <button type="button" className="btn btn-text btn-sm !px-0" onClick={() => setConfirm(true)}>
              Clear journal
            </button>
          )}
        </div>
      )}
    </Dialog>
  );
}
