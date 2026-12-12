import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Problem, ProblemType, Topic } from "../engine/types";
import { buildCustomProblem, TYPE_LABEL } from "../lib/view";
import { usePreview } from "../lib/hooks";
import { MathView } from "./MathView";

const TOPICS: { id: Topic | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "algebra", label: "Algebra" },
  { id: "equations", label: "Equations" },
  { id: "derivatives", label: "Derivatives" },
  { id: "integrals", label: "Integrals" },
];
const DIFFS = [
  { id: 0, label: "Any" },
  { id: 1, label: "Easy" },
  { id: 2, label: "Medium" },
  { id: 3, label: "Hard" },
];
const DIFF_NAME: Record<number, string> = { 1: "Easy", 2: "Medium", 3: "Hard" };

interface Props {
  problems: Problem[];
  selectedId: string;
  onSelect: (p: Problem) => void;
  onCustom: (p: Problem) => void;
  mode: "bank" | "custom";
  onMode: (m: "bank" | "custom") => void;
  ready: boolean;
  fromFallback: boolean;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-9 rounded-full border-2 px-3 text-sm font-medium ${
        active ? "border-ink bg-ink text-sheet" : "border-edge bg-transparent text-ink hover:border-soft"
      }`}
    >
      {children}
    </button>
  );
}

export function ProblemPanel({ problems, selectedId, onSelect, onCustom, mode, onMode, ready, fromFallback }: Props) {
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [diff, setDiff] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    // keep the selected problem visible inside the scrolling list (without scrolling the page)
    const ul = listRef.current;
    const el = ul?.querySelector<HTMLElement>('[aria-current="true"]');
    if (ul && el) ul.scrollTop = Math.max(0, el.offsetTop - 8);
  }, [selectedId, mode, topic, diff]);
  const filtered = useMemo(
    () => problems.filter((p) => (topic === "all" || p.topic === topic) && (diff === 0 || p.difficulty === diff)),
    [problems, topic, diff],
  );

  return (
    <section aria-labelledby="problem-heading" className="sheet p-4 sm:p-5">
      <h2 id="problem-heading" className="font-display text-xl font-semibold">
        Pick a problem
      </h2>
      <div role="tablist" aria-label="Problem source" className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-edge p-1">
        {(["bank", "custom"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            id={`tab-${m}`}
            aria-selected={mode === m}
            aria-controls={`panel-${m}`}
            onClick={() => onMode(m)}
            className={`min-h-10 rounded-lg px-2 text-sm font-semibold ${mode === m ? "bg-ink text-sheet" : "text-ink"}`}
          >
            {m === "bank" ? "Problem bank" : "Custom problem"}
          </button>
        ))}
      </div>

      {mode === "bank" ? (
        <div role="tabpanel" id="panel-bank" aria-labelledby="tab-bank" className="mt-4">
          <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <Chip key={t.id} active={topic === t.id} onClick={() => setTopic(t.id)}>
                {t.label}
              </Chip>
            ))}
          </div>
          <div role="group" aria-label="Filter by difficulty" className="mt-2 flex flex-wrap gap-1.5">
            {DIFFS.map((d) => (
              <Chip key={d.id} active={diff === d.id} onClick={() => setDiff(d.id)}>
                {d.label}
              </Chip>
            ))}
          </div>
          <ul ref={listRef} aria-label="Problems" className="relative mt-3 max-h-[22rem] space-y-1.5 overflow-y-auto pr-1">
            {filtered.length === 0 && <li className="p-2 text-sm text-soft">No problems match these filters.</li>}
            {filtered.map((p) => {
              const sel = p.id === selectedId;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    data-testid={`problem-${p.id}`}
                    aria-current={sel ? "true" : undefined}
                    onClick={() => onSelect(p)}
                    className={`w-full rounded-xl border-2 px-3 py-2 text-left ${sel ? "border-ink bg-paper" : "border-edge hover:border-soft"}`}
                  >
                    <span className="block text-[0.95rem] font-medium leading-snug">{p.title}</span>
                    <span className="mt-0.5 block font-mono text-xs text-soft">{p.prompt}</span>
                    <span className="mt-1 block text-xs text-soft">
                      {p.topic} · {DIFF_NAME[p.difficulty] ?? ""}
                      {sel && " · selected"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {fromFallback && <p className="mt-3 text-xs text-soft">Showing the built-in sample problems.</p>}
        </div>
      ) : (
        <div role="tabpanel" id="panel-custom" aria-labelledby="tab-custom" className="mt-4">
          <CustomForm onUse={onCustom} ready={ready} />
        </div>
      )}
    </section>
  );
}

function CustomForm({ onUse, ready }: { onUse: (p: Problem) => void; ready: boolean }) {
  const [type, setType] = useState<ProblemType>("simplify");
  const [text, setText] = useState("");
  const id = useId();
  const pv = usePreview(text, "x", ready);
  const isSolve = type === "solve";
  const problem = buildCustomProblem(type, text);
  const canUse = !!problem && pv.status !== "error";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (problem && canUse) onUse(problem);
      }}
      className="space-y-3"
    >
      <div>
        <label htmlFor={`${id}-type`} className="mb-1 block text-sm font-semibold">
          What should be done?
        </label>
        <select id={`${id}-type`} className="field" value={type} onChange={(e) => setType(e.target.value as ProblemType)}>
          {(Object.keys(TYPE_LABEL) as ProblemType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-expr`} className="mb-1 block text-sm font-semibold">
          {isSolve ? "Equation" : "Expression"}
        </label>
        <input
          id={`${id}-expr`}
          className="field font-mono"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={isSolve ? "x^2 - 5x + 6 = 0" : type === "derivative" ? "sin(3x^2)" : "(x + 3)(x - 2)"}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-describedby={`${id}-pv`}
        />
        <div id={`${id}-pv`} className="mt-1.5 min-h-7 text-sm" aria-live="off">
          {pv.status === "ok" && <MathView latex={pv.latex} plain={text} />}
          {pv.status === "error" && <span className="text-warn">{pv.error}</span>}
          {pv.status === "waiting" && <span className="text-soft">Preview appears when the math engine is ready.</span>}
        </div>
      </div>
      <button type="submit" className="btn w-full" disabled={!canUse}>
        Use this problem
      </button>
    </form>
  );
}
