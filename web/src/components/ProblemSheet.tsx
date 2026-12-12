import { useEffect, useMemo, useRef, useState } from "react";
import type { DemoCase, Problem, Topic } from "../engine/types";
import { Drawer } from "./Drawer";
import { CustomProblemForm } from "./CustomProblemForm";
import { CheckIcon } from "./Icons";

const TOPICS: { id: Topic | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "algebra", label: "Algebra" },
  { id: "equations", label: "Equations" },
  { id: "derivatives", label: "Derivatives" },
  { id: "integrals", label: "Integrals" },
];
const DIFF_NAME: Record<number, string> = { 1: "Easy", 2: "Medium", 3: "Hard" };

export function DiffDots({ level }: { level: number }) {
  return (
    <span className="diff-dots" role="img" aria-label={DIFF_NAME[level] ?? ""}>
      {[1, 2, 3].map((n) => (
        <i key={n} className={n <= level ? "on" : ""} />
      ))}
    </span>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  problems: Problem[];
  selectedId: string;
  solved: Set<string>;
  onSelect: (p: Problem) => void;
  onCustom: (p: Problem) => void;
  mode: "bank" | "custom";
  onMode: (m: "bank" | "custom") => void;
  ready: boolean;
  fromFallback: boolean;
  demos: DemoCase[];
  mistakesFirst: boolean;
  onDemo: (d: DemoCase) => void;
}

export function ProblemSheet(props: Props) {
  const { open, onClose, problems, selectedId, solved, onSelect, onCustom, mode, onMode, ready, fromFallback, demos, mistakesFirst, onDemo } = props;
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [q, setQ] = useState("");
  const [tabMistakes, setTabMistakes] = useState(false);
  useEffect(() => {
    if (open) setTabMistakes(mistakesFirst);
  }, [open, mistakesFirst]);
  const listRef = useRef<HTMLUListElement>(null);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return problems.filter(
      (p) => (topic === "all" || p.topic === topic) && (!needle || `${p.title} ${p.prompt} ${(p.skills ?? []).join(" ")}`.toLowerCase().includes(needle)),
    );
  }, [problems, topic, q]);

  return (
    <Drawer open={open} onClose={onClose} title="Choose a problem">
      <div className="px-5 pt-3">
        <div role="tablist" aria-label="Problem source" className="tab-row">
          {(["bank", "custom", "mistakes"] as const).map((m) => {
            const sel = m === "mistakes" ? false : mode === m;
            return (
              <button
                key={m}
                role="tab"
                type="button"
                id={`tab-${m}`}
                aria-selected={m === "mistakes" ? tabMistakes : sel}
                aria-controls={`panel-${m}`}
                className="tab"
                onClick={() => (m === "mistakes" ? setTabMistakes(true) : (setTabMistakes(false), onMode(m)))}
              >
                {m === "bank" ? "Problem bank" : m === "custom" ? "Write your own" : "Classic mistakes"}
              </button>
            );
          })}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4">
        {tabMistakes ? (
          <div role="tabpanel" id="panel-mistakes" aria-labelledby="tab-mistakes">
            <p className="text-sm text-ink2">Wrong solutions that students really write. Pick one to see how Misstep reacts.</p>
            <ul className="mt-3 divide-y divide-rule">
              {demos.map((d) => (
                <li key={d.id}>
                  <button type="button" className="w-full py-3 text-left" onClick={() => (onDemo(d), onClose())}>
                    <span className="block font-medium">{d.title}</span>
                    {d.story && <span className="block text-sm text-ink2">{d.story}</span>}
                  </button>
                </li>
              ))}
              {demos.length === 0 && <li className="py-3 text-sm text-ink2">No examples loaded.</li>}
            </ul>
          </div>
        ) : mode === "bank" ? (
          <div role="tabpanel" id="panel-bank" aria-labelledby="tab-bank">
            <label className="sr-only" htmlFor="problem-search">
              Search problems
            </label>
            <input id="problem-search" type="search" className="field" placeholder="Search, for example chain rule" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
            <div role="group" aria-label="Filter by topic" className="tab-row mt-3">
              {TOPICS.map((t) => (
                <button key={t.id} type="button" className="tab" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            <ul
              ref={listRef}
              aria-label="Problems (arrow keys move between problems)"
              className="mt-2 divide-y divide-rule"
              onKeyDown={(e) => {
                // One tab stop for the whole list (roving tabindex), so keyboard users reach the editor quickly.
                if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
                const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
                const i = items.indexOf(document.activeElement as HTMLButtonElement);
                if (i < 0) return;
                e.preventDefault();
                const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
                items[next]?.focus();
              }}
            >
              {filtered.length === 0 && <li className="py-3 text-sm text-ink2">No problems match. Try another word.</li>}
              {filtered.map((p) => {
                const sel = p.id === selectedId;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      data-testid={`problem-${p.id}`}
                      aria-current={sel ? "true" : undefined}
                      tabIndex={sel || (!filtered.some((x) => x.id === selectedId) && p.id === filtered[0]?.id) ? 0 : -1}
                      onClick={() => onSelect(p)}
                      className={`w-full px-2 py-3 text-left ${sel ? "bg-paper" : ""}`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-medium leading-snug">{p.title}</span>
                        <span className="mt-1.5 flex shrink-0 items-center gap-2">
                          {solved.has(p.id) && (
                            <span className="text-green" title="Solved">
                              <CheckIcon width={16} height={16} />
                              <span className="sr-only">Solved</span>
                            </span>
                          )}
                          <DiffDots level={p.difficulty} />
                        </span>
                      </span>
                      <span className="mt-0.5 block font-mono text-[0.8125rem] text-ink3">{p.prompt}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {fromFallback && <p className="mt-3 text-xs text-ink3">Showing the built-in sample problems.</p>}
          </div>
        ) : (
          <div role="tabpanel" id="panel-custom" aria-labelledby="tab-custom">
            <CustomProblemForm onUse={onCustom} ready={ready} />
          </div>
        )}
      </div>
    </Drawer>
  );
}
