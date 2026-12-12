import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { CheckResult, DemoCase, EngineInfo, Problem } from "./engine/types";
import { getEngine } from "./lib/engine";
import { loadDemoCases, loadProblems } from "./lib/data";
import { useEngineProgress, useIsDesktop, usePreview } from "./lib/hooks";
import { idsOfNonEmpty, initialSteps, stepsReducer, stepTexts } from "./lib/steps";
import { announcement, isStale, lineView, promptMath } from "./lib/view";
import { loadSettings, type AiSettings } from "./ai/provider";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { HowItWorks } from "./components/HowItWorks";
import { ProblemPanel } from "./components/ProblemPanel";
import { StepEditor } from "./components/StepEditor";
import { Results } from "./components/Results";
import { ChatPanel } from "./components/ChatPanel";
import { SettingsDialog } from "./components/SettingsDialog";
import { ScanButton } from "./components/ScanButton";
import { MathView } from "./components/MathView";
import fallback from "./data/fallback-problems.json";

interface Checked {
  texts: string[];
  ids: number[];
  result: CheckResult;
}

function PromptCard({ problem, ready }: { problem: Problem; ready: boolean }) {
  const math = promptMath(problem) ?? "";
  const pv = usePreview(math, problem.var || "x", ready);
  return (
    <section aria-labelledby="prompt-heading" className="sheet p-4 sm:p-5" data-testid="prompt-card">
      <p id="prompt-heading" className="text-xs font-semibold uppercase tracking-wider text-soft">
        The problem
      </p>
      <p className="mt-1 font-display text-2xl leading-snug sm:text-3xl" data-testid="prompt-text">
        {problem.prompt}
      </p>
      <div className="mt-2 min-h-9 text-xl">{pv.status === "ok" && <MathView latex={pv.latex} plain={math} display />}</div>
    </section>
  );
}

export function App() {
  const progress = useEngineProgress();
  const ready = progress.stage === "ready";
  const engineFailed = progress.stage === "error";
  const isDesktop = useIsDesktop();

  const [theme, setTheme] = useState<"light" | "dark">(() => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"));
  const [problems, setProblems] = useState<Problem[]>(fallback as Problem[]);
  const [fromFallback, setFromFallback] = useState(true);
  const [demos, setDemos] = useState<DemoCase[]>([]);
  const [problem, setProblem] = useState<Problem>((fallback as Problem[])[0]!);
  const [mode, setMode] = useState<"bank" | "custom">("bank");
  const [steps, dispatch] = useReducer(stepsReducer, undefined, () => initialSteps([""]));
  const [checked, setChecked] = useState<Checked | null>(null);
  const [checking, setChecking] = useState(false);
  const [hintBusy, setHintBusy] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [info, setInfo] = useState<EngineInfo | null>(null);
  const [howOpen, setHowOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ai, setAi] = useState<AiSettings>(() => loadSettings());
  const [pickerOpen, setPickerOpen] = useState(isDesktop);
  const resultsRef = useRef<HTMLDivElement>(null);
  const liveToggle = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("misstep.theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    let alive = true;
    void loadProblems().then(({ problems: ps, fromFallback: fb }) => {
      if (!alive) return;
      setProblems(ps);
      setFromFallback(fb);
      if (!ps.some((p) => p.id === problem.id) && problem.id !== "custom") setProblem(ps.find((p) => p.id === "deriv-chain-02") ?? ps[0]!);
    });
    void loadDemoCases().then((d) => alive && setDemos(d));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) void getEngine().info().then(setInfo).catch(() => undefined);
  }, [ready]);

  const texts = useMemo(() => stepTexts(steps), [steps]);
  const stale = isStale(checked?.texts ?? null, texts);

  const announce = useCallback((msg: string) => {
    liveToggle.current = !liveToggle.current;
    setLive(msg + (liveToggle.current ? "" : " "));
  }, []);

  const lineNoFor = useCallback(
    (snapshotIds: number[]) => (i: number) => {
      const id = snapshotIds[i];
      const pos = steps.lines.findIndex((l) => l.id === id);
      return pos >= 0 ? pos + 1 : i + 1;
    },
    [steps.lines],
  );

  const resetResult = useCallback(() => {
    setChecked(null);
    setNudge(null);
    setLive("");
  }, []);

  const runCheck = useCallback(
    async (level: number, snapshot?: { texts: string[]; ids: number[] }) => {
      const useTexts = snapshot?.texts ?? texts;
      const ids = snapshot?.ids ?? idsOfNonEmpty(steps);
      if (useTexts.length === 0) {
        setNudge("Write at least one line first. Even just your first step is enough.");
        announce("Write at least one line first.");
        return;
      }
      setNudge(null);
      snapshot ? setHintBusy(true) : setChecking(true);
      try {
        const result = await getEngine().check(problem, useTexts, level);
        setChecked({ texts: useTexts, ids, result });
        const lineNo = (i: number) => {
          const pos = steps.lines.findIndex((l) => l.id === ids[i]);
          return pos >= 0 ? pos + 1 : i + 1;
        };
        announce(snapshot ? `Hint ${result.hint_level}: ${result.hint ?? ""}` : announcement(result, lineNo));
        if (!snapshot) requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        setNudge(`The checker hit a problem: ${msg}`);
        announce("The checker hit a problem.");
      } finally {
        setChecking(false);
        setHintBusy(false);
      }
    },
    [texts, steps, problem, announce],
  );

  const views = useMemo(
    () =>
      steps.lines.map((l) => {
        const ci = checked ? checked.ids.indexOf(l.id) : -1;
        return lineView(checked?.result ?? null, ci >= 0 ? ci : undefined, stale);
      }),
    [steps.lines, checked, stale],
  );

  function chooseProblem(p: Problem, keepSteps = false) {
    setProblem(p);
    resetResult();
    if (!keepSteps) dispatch({ type: "reset", texts: [""] });
  }

  function loadDemo(d: DemoCase) {
    const p = problems.find((x) => x.id === d.problem_id);
    if (!p) return;
    setMode("bank");
    setProblem(p);
    resetResult();
    dispatch({ type: "reset", texts: d.steps });
  }

  const [allDemos, setAllDemos] = useState(false);
  const usable = demos.filter((d) => problems.some((p) => p.id === d.problem_id));
  const forThis = usable.filter((d) => d.problem_id === problem.id);
  // Show the demos for the current problem; otherwise a short sample. "Show all" reveals the rest.
  const demoChips = allDemos ? usable : forThis.length > 0 ? forThis : usable.slice(0, 5);
  const buttonLabel = engineFailed ? "Math engine failed to load" : !ready ? "Loading math engine…" : checking ? "Checking…" : "Check my work";

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-sheet focus:px-3 focus:py-2">
        Skip to the editor
      </a>
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onHow={() => setHowOpen(true)}
        onSettings={() => setSettingsOpen(true)}
      />

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {!ready && (
          <div
            className="sheet mb-4 flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
            data-testid="engine-loading"
            data-stage={progress.stage}
          >
            <p role="status" className={`text-sm font-medium ${engineFailed ? "text-warn" : ""}`}>
              {progress.text}
              {!engineFailed && "…"}
            </p>
            {!engineFailed ? (
              <div
                role="progressbar"
                aria-label="Loading the math engine"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.pct}
                className="h-2 flex-1 overflow-hidden rounded-full bg-rule"
              >
                <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${Math.max(progress.pct, 4)}%` }} />
              </div>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => location.reload()}>
                Reload
              </button>
            )}
            <p className="text-xs text-soft sm:max-w-56">First load downloads Python and SymPy once, you can already type your steps.</p>
          </div>
        )}
      </div>

      <main id="main" className="mx-auto grid w-full max-w-6xl gap-5 px-4 sm:px-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-4 lg:self-start">
          {isDesktop ? (
            <ProblemPanel
              problems={problems}
              selectedId={problem.id}
              onSelect={(p) => chooseProblem(p)}
              onCustom={(p) => chooseProblem(p)}
              mode={mode}
              onMode={setMode}
              ready={ready}
              fromFallback={fromFallback}
            />
          ) : (
            <details open={pickerOpen} onToggle={(e) => setPickerOpen((e.currentTarget as HTMLDetailsElement).open)} className="sheet">
              <summary className="min-h-11 cursor-pointer list-none px-4 py-3 font-semibold">
                Change problem <span className="font-normal text-soft">· {problem.title}</span>
              </summary>
              <div className="px-2 pb-2">
                <ProblemPanel
                  problems={problems}
                  selectedId={problem.id}
                  onSelect={(p) => {
                    chooseProblem(p);
                    setPickerOpen(false);
                  }}
                  onCustom={(p) => {
                    chooseProblem(p);
                    setPickerOpen(false);
                  }}
                  mode={mode}
                  onMode={setMode}
                  ready={ready}
                  fromFallback={fromFallback}
                />
              </div>
            </details>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <PromptCard problem={problem} ready={ready} />

          {demoChips.length > 0 && (
            <section aria-labelledby="demo-heading">
              <h2 id="demo-heading" className="text-sm font-semibold text-soft">
                Try a classic mistake
              </h2>
              <ul className="mt-1.5 flex flex-wrap gap-2">
                {demoChips.map((d) => (
                  <li key={d.id}>
                    <button type="button" data-testid="demo-chip" className="min-h-9 rounded-full border-2 border-dashed border-edge px-3 text-sm font-medium hover:border-soft" onClick={() => loadDemo(d)} title={d.story}>
                      {d.title}
                    </button>
                  </li>
                ))}
                {usable.length > demoChips.length && (
                  <li>
                    <button type="button" className="min-h-9 rounded-full px-3 text-sm font-medium underline underline-offset-2" onClick={() => setAllDemos(true)}>
                      Show all {usable.length} examples
                    </button>
                  </li>
                )}
              </ul>
            </section>
          )}

          <StepEditor
            lines={steps.lines}
            focusId={steps.focusId}
            variable={problem.var || "x"}
            ready={ready}
            views={views}
            stale={stale}
            onChange={(id, text) => dispatch({ type: "update", id, text })}
            onAddAfter={(id) => dispatch({ type: "addAfter", id })}
            onAppend={() => dispatch({ type: "append" })}
            onRemove={(id) => dispatch({ type: "remove", id })}
            onMove={(id, dir) => dispatch({ type: "move", id, dir })}
            onClearFocus={() => dispatch({ type: "clearFocus" })}
            onCheck={() => void runCheck(1)}
            extraTools={
              <ScanButton
                settings={ai}
                onOpenSettings={() => setSettingsOpen(true)}
                onLines={(ls) => {
                  dispatch({ type: "reset", texts: ls });
                  resetResult();
                }}
              />
            }
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn"
              data-testid="check-button"
              disabled={!ready || checking}
              onClick={() => void runCheck(1)}
              aria-keyshortcuts="Control+Enter Meta+Enter"
            >
              {buttonLabel}
            </button>
            {nudge && (
              <p role="alert" className="text-sm text-warn" data-testid="nudge">
                {nudge}
              </p>
            )}
          </div>

          <div ref={resultsRef}>
            {checked && (
              <Results
                result={checked.result}
                stale={stale}
                lineNo={lineNoFor(checked.ids)}
                hintBusy={hintBusy}
                onMoreHint={() => void runCheck(Math.min(checked.result.hint_level + 1, checked.result.max_hint_level), { texts: checked.texts, ids: checked.ids })}
                onCheatsheet={() => document.getElementById("steps-heading")?.scrollIntoView({ block: "center" })}
              >
                {checked.result.final_status !== "correct" && (
                  <ChatPanel settings={ai} problem={problem} lines={checked.texts} result={checked.result} onOpenSettings={() => setSettingsOpen(true)} />
                )}
              </Results>
            )}
          </div>
          {info && (
            <p className="text-xs text-soft" data-testid="engine-info">
              engine {info.version} · SymPy {info.sympy} · runs in your browser
            </p>
          )}
        </div>
      </main>

      <div aria-live="polite" role="status" className="sr-only-live" data-testid="live-region">
        {live}
      </div>
      <Footer />
      <HowItWorks open={howOpen} onClose={() => setHowOpen(false)} />
      <SettingsDialog open={settingsOpen} settings={ai} onClose={() => setSettingsOpen(false)} onSave={setAi} />
    </>
  );
}
