import type { DemoCase, Problem } from "../engine/types";
import { promptMath, TYPE_LABEL } from "../lib/view";
import { usePreview } from "../lib/hooks";
import { MathView } from "./MathView";
import { DiffDots } from "./ProblemSheet";

interface Props {
  problem: Problem;
  ready: boolean;
  solved: boolean;
  demos: DemoCase[];
  totalDemos: number;
  onChange: () => void;
  onDemo: (d: DemoCase) => void;
  onMoreDemos: () => void;
}

export function ProblemHeader({ problem, ready, solved, demos, totalDemos, onChange, onDemo, onMoreDemos }: Props) {
  const math = promptMath(problem) ?? "";
  const pv = usePreview(math, problem.var || "x", ready);
  // Split the prompt around its math so the formula can be typeset inside the heading itself.
  const at = math ? problem.prompt.indexOf(math) : -1;
  const typeset = pv.status === "ok" && at >= 0 ? { before: problem.prompt.slice(0, at), after: problem.prompt.slice(at + math.length) } : null;
  return (
    <section aria-labelledby="prompt-heading" data-testid="prompt-card" className="pb-6 pt-6 sm:pt-8">
      <h2 id="prompt-heading" className="sr-only">
        The problem
      </h2>
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow m-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-2.5">
          <span>{TYPE_LABEL[problem.type]}</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{problem.topic}</span>
          {problem.id !== "custom" && <DiffDots level={problem.difficulty} />}
          {solved && <span className="text-green">· solved</span>}
        </p>
        <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={onChange} aria-haspopup="dialog">
          Change problem
        </button>
      </div>
      <p className="problem-title mt-1" data-testid="prompt-text">
        {/* screen readers get the plain prompt once, sighted users get the typeset version */}
        <span className="sr-only">{problem.prompt}</span>
        <span aria-hidden="true">
          {typeset ? (
            <>
              {typeset.before}
              <MathView latex={pv.status === "ok" ? pv.latex : ""} plain={math} />
              {typeset.after}
            </>
          ) : (
            problem.prompt
          )}
        </span>
      </p>

      {demos.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-0 text-sm text-ink2" role="group" aria-label="Classic mistakes to try">
          <span className="mr-1 hidden sm:inline">Want to see it work? Load a classic mistake:</span>
          <button type="button" className="btn btn-text btn-sm !px-0 sm:hidden" onClick={onMoreDemos}>
            Want to see it work? Try a classic mistake
          </button>
          {demos.map((d) => (
            <button key={d.id} type="button" data-testid="demo-chip" className="btn btn-text btn-sm hidden sm:inline-flex" onClick={() => onDemo(d)} title={d.story}>
              {d.title}
            </button>
          ))}
          {totalDemos > demos.length && (
            <button type="button" className="btn btn-text btn-sm hidden sm:inline-flex" onClick={onMoreDemos}>
              Show all {totalDemos} examples
            </button>
          )}
        </div>
      )}
    </section>
  );
}
