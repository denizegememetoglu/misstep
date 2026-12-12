import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { CheckResult, DemoCase, EngineInfo, Problem } from "./engine/types";
import { getEngine } from "./lib/engine";
import { loadDemoCases, loadProblems } from "./lib/data";
import { useEngineProgress } from "./lib/hooks";
import {
  addNote,
  dueEntries,
  emptyJournal,
  isJournaled,
  loadJournal,
  loadSolved,
  markRepaired,
  markTransfer,
  nextProblem,
  recordMistake,
  saveJournal,
  saveSolved,
  suggestProblem,
  type Journal,
} from "./lib/journal";
import { idsOfNonEmpty, initialSteps, stepsReducer, stepTexts } from "./lib/steps";
import { decodeAttempt, shareUrl, SHARE_PREFIX } from "./lib/share";
import { announcement, isStale, lineView } from "./lib/view";
import { loadSettings, type AiSettings } from "./ai/provider";
import { TopBar } from "./components/TopBar";
import { Footer } from "./components/Footer";
import { HowItWorks } from "./components/HowItWorks";
import { ProblemSheet } from "./components/ProblemSheet";
import { ProblemHeader } from "./components/ProblemHeader";
import { Notebook } from "./components/Notebook";
import { LineNote } from "./components/LineNote";
import { Verdict } from "./components/Verdict";
import { JournalDialog } from "./components/JournalDialog";
import { ChatPanel } from "./components/ChatPanel";
import { SettingsDialog } from "./components/SettingsDialog";
import { ScanButton } from "./components/ScanButton";
import fallback from "./data/fallback-problems.json";

interface Checked {
  texts: string[];
  ids: number[];
  result: CheckResult;
}

export function App() {
  const progress = useEngineProgress();
  const ready = progress.stage === "ready";
  const engineFailed = progress.stage === "error";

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
  const [cheatSignal, setCheatSignal] = useState(0);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  // A share link in the URL hash is applied once the problem bank has loaded, then checked once the engine is ready.
  const pendingHash = useRef<string | null>(location.hash.replace(/^#/, "").startsWith(SHARE_PREFIX) ? location.hash : null);
  const autoCheck = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ai, setAi] = useState<AiSettings>(() => loadSettings());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mistakesFirst, setMistakesFirst] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journal, setJournal] = useState<Journal>(() => loadJournal());
  const [solved, setSolved] = useState<Set<string>>(() => loadSolved());
  const [repaired, setRepaired] = useState<string[]>([]);
  const [easy, setEasy] = useState(() => {
    try {
      return localStorage.getItem("misstep.easy") === "1";
    } catch {
      return false;
    }
  });
  // Per-attempt bookkeeping for the mistake journal (reset whenever the problem or the lines are replaced).
  const attemptTypes = useRef<Map<string, string>>(new Map());
  const credited = useRef(false);
  const demoTexts = useRef<string[] | null>(null);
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
    if (easy) document.documentElement.dataset.easy = "1";
    else delete document.documentElement.dataset.easy;
    try {
      localStorage.setItem("misstep.easy", easy ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [easy]);

  const updateJournal = useCallback((fn: (j: Journal) => Journal) => {
    setJournal((prev) => {
      const next = fn(prev);
      if (next !== prev) saveJournal(next);
      return next;
    });
  }, []);

  useEffect(() => {
    let alive = true;
    void loadProblems().then(({ problems: ps, fromFallback: fb }) => {
      if (!alive) return;
      setProblems(ps);
      setFromFallback(fb);
      if (pendingHash.current) {
        const shared = decodeAttempt(pendingHash.current, ps);
        pendingHash.current = null;
        history.replaceState(null, "", location.pathname + location.search);
        if (shared) {
          setMode(shared.problem.id === "custom" ? "custom" : "bank");
          setProblem(shared.problem);
          dispatch({ type: "reset", texts: shared.lines });
          autoCheck.current = true;
          return;
        }
      }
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
    setRepaired([]);
    attemptTypes.current = new Map();
    credited.current = false;
    demoTexts.current = null;
  }, []);

  /** Journal bookkeeping after a fresh (non-hint) check. Canned demo mistakes are never recorded. */
  const afterCheck = useCallback(
    (result: CheckResult, checkedTexts: string[]) => {
      const now = Date.now();
      const isDemo = demoTexts.current !== null && demoTexts.current.length === checkedTexts.length && demoTexts.current.every((t, i) => t === checkedTexts[i]);
      if (isDemo) return;
      const d = result.diagnosis;
      if (result.final_status === "incorrect" && d && isJournaled(d.type) && !attemptTypes.current.has(d.type)) {
        attemptTypes.current.set(d.type, d.label);
        updateJournal((j) => recordMistake(j, d.type, d.label, problem, now));
      }
      if (result.final_status === "correct" && !credited.current) {
        credited.current = true;
        const fixed = [...attemptTypes.current.values()];
        setRepaired(fixed);
        updateJournal((j) => {
          let n = j;
          for (const t of attemptTypes.current.keys()) n = markRepaired(n, t);
          for (const t of Object.keys(j.entries)) if (!attemptTypes.current.has(t)) n = markTransfer(n, t, problem, now);
          return n;
        });
        if (problem.id !== "custom") {
          setSolved((prev) => {
            const next = new Set(prev).add(problem.id);
            saveSolved(next);
            return next;
          });
        }
      }
    },
    [problem, updateJournal],
  );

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
        if (!snapshot) afterCheck(result, useTexts);
        const lineNo = (i: number) => {
          const pos = steps.lines.findIndex((l) => l.id === ids[i]);
          return pos >= 0 ? pos + 1 : i + 1;
        };
        announce(snapshot ? `Hint ${result.hint_level}: ${result.hint ?? ""}` : announcement(result, lineNo));
        if (!snapshot)
          requestAnimationFrame(() =>
            (document.querySelector('[data-testid="diagnosis-card"], [data-testid="unparseable-card"]') ?? resultsRef.current)?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
          );
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unknown error";
        setNudge(`The checker hit a problem: ${msg}`);
        announce("The checker hit a problem.");
      } finally {
        setChecking(false);
        setHintBusy(false);
      }
    },
    [texts, steps, problem, announce, afterCheck],
  );

  // Share links check themselves once the engine is ready, so the recipient lands on the verdict.
  useEffect(() => {
    if (autoCheck.current && ready && texts.length > 0) {
      autoCheck.current = false;
      void runCheck(1);
    }
  }, [ready, texts, runCheck]);

  const copyLink = useCallback(async () => {
    const url = shareUrl(problem, texts);
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
    }
    setCopied(ok ? "ok" : "fail");
    announce(ok ? "Link copied to the clipboard." : "Could not copy the link.");
    window.setTimeout(() => setCopied("idle"), 2500);
  }, [problem, texts, announce]);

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
    setSheetOpen(false);
    if (!keepSteps) dispatch({ type: "reset", texts: [""] });
  }

  function loadDemo(d: DemoCase) {
    const p = problems.find((x) => x.id === d.problem_id);
    if (!p) return;
    setMode("bank");
    setProblem(p);
    resetResult();
    demoTexts.current = d.steps;
    dispatch({ type: "reset", texts: d.steps });
  }

  function startPractice(p: Problem) {
    setMode("bank");
    chooseProblem(p);
  }

  const usable = demos.filter((d) => problems.some((p) => p.id === d.problem_id));
  const forThis = usable.filter((d) => d.problem_id === problem.id);
  // Show the demos for the current problem; otherwise a short sample. "Show all" reveals the rest.
  const demoChips = forThis.length > 0 ? forThis.slice(0, 4) : usable.slice(0, 3);
  const buttonLabel = engineFailed ? "Math engine failed to load" : !ready ? "Loading math engine…" : checking ? "Checking…" : "Check my work";

  const now = Date.now();
  const due = dueEntries(journal, now);
  const dueForSuggestion = due[0];
  const suggestion = dueForSuggestion ? suggestProblem(dueForSuggestion, problems, solved, problem.id) : null;
  const nextP = nextProblem(problem, problems, solved);

  const noteFor = (lineId: number) => {
    if (!checked) return null;
    const idx = checked.result.first_error_index;
    const fs = checked.result.final_status;
    if (idx === null || (fs !== "incorrect" && fs !== "unparseable") || checked.ids[idx] !== lineId) return null;
    const type = checked.result.diagnosis?.type;
    return (
      <LineNote
        result={checked.result}
        lineNo={lineNoFor(checked.ids)(idx)}
        stale={stale}
        hintBusy={hintBusy}
        onMoreHint={() => void runCheck(Math.min(checked.result.hint_level + 1, checked.result.max_hint_level), { texts: checked.texts, ids: checked.ids })}
        onCheatsheet={() => setCheatSignal((n) => n + 1)}
        onReflect={type && isJournaled(type) && fs === "incorrect" ? (text) => updateJournal((j) => addNote(j, type, text)) : undefined}
      />
    );
  };
  return (
    <>
      <a
        href="#main"
        onClick={(e) => {
          const first = document.querySelector<HTMLInputElement>('[data-testid="line-input"]');
          if (first) {
            e.preventDefault();
            first.focus();
          }
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        Skip to the editor
      </a>
      <TopBar
        theme={theme}
        easy={easy}
        dueCount={due.length}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onToggleEasy={() => setEasy((v) => !v)}
        onHow={() => setHowOpen(true)}
        onSettings={() => setSettingsOpen(true)}
        onJournal={() => setJournalOpen(true)}
      />

      <main id="main" className="shell pb-10">
        <ProblemHeader
          problem={problem}
          ready={ready}
          solved={solved.has(problem.id)}
          demos={demoChips}
          totalDemos={usable.length}
          onChange={() => (setMistakesFirst(false), setSheetOpen(true))}
          onDemo={loadDemo}
          onMoreDemos={() => {
            setMistakesFirst(true);
            setSheetOpen(true);
          }}
        />

        <Notebook
          lines={steps.lines}
          focusId={steps.focusId}
          variable={problem.var || "x"}
          ready={ready}
          views={views}
          done={checked?.result.final_status === "correct" && !stale}
          noteFor={noteFor}
          onChange={(id, text) => dispatch({ type: "update", id, text })}
          onAddAfter={(id) => dispatch({ type: "addAfter", id })}
          onAppend={() => dispatch({ type: "append" })}
          onRemove={(id) => dispatch({ type: "remove", id })}
          onMove={(id, dir) => dispatch({ type: "move", id, dir })}
          onClearFocus={() => dispatch({ type: "clearFocus" })}
          onCheck={() => void runCheck(1)}
          canCheck={ready && !checking}
          cheatSignal={cheatSignal}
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

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="button"
            className="btn w-full sm:w-auto sm:min-w-44"
            data-testid="check-button"
            disabled={!ready || checking}
            onClick={() => void runCheck(1)}
            aria-keyshortcuts="Control+Enter Meta+Enter"
          >
            {buttonLabel}
          </button>
          <button type="button" className="btn btn-text btn-sm" data-testid="copy-link" disabled={texts.length === 0} onClick={() => void copyLink()}>
            {copied === "ok" ? "Link copied" : copied === "fail" ? "Copy failed, copy the address bar" : "Copy link to this attempt"}
          </button>
        </div>

        <div className="mt-2 min-h-[2.75rem]">
          {!ready ? (
            <div data-testid="engine-loading" data-stage={progress.stage} className="max-w-md">
              <p role="status" className={`m-0 text-sm font-medium ${engineFailed ? "text-amber" : "text-ink2"}`}>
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
                  className="mt-1.5 h-1 overflow-hidden rounded-full bg-rule"
                >
                  <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${Math.max(progress.pct, 4)}%` }} />
                </div>
              ) : (
                <button type="button" className="btn btn-ghost btn-sm mt-1.5" onClick={() => getEngine().retry()} data-testid="engine-retry">
                  Try again
                </button>
              )}
              <p className="mb-0 mt-1.5 text-[0.8125rem] text-ink3">
                {engineFailed
                  ? "The checker needs to download Python and SymPy once. Check your connection, then try again. You can keep typing meanwhile."
                  : "One-time download of Python and SymPy, usually 10 to 20 seconds. You can already type your steps."}
              </p>
            </div>
          ) : nudge ? (
            <p role="alert" className="m-0 text-sm text-amber" data-testid="nudge">
              {nudge}
            </p>
          ) : null}
        </div>

        <div ref={resultsRef}>
          {checked && (
            <Verdict
              result={checked.result}
              stale={stale}
              repaired={repaired}
              suggestion={suggestion && dueForSuggestion ? { label: dueForSuggestion.label, title: suggestion.title } : null}
              nextTitle={nextP ? nextP.title : null}
              onNext={() => nextP && chooseProblem(nextP)}
              onPractice={() => suggestion && startPractice(suggestion)}
              onJournal={() => setJournalOpen(true)}
            >
              {checked.result.final_status !== "correct" && (
                <ChatPanel settings={ai} problem={problem} lines={checked.texts} result={checked.result} onOpenSettings={() => setSettingsOpen(true)} />
              )}
            </Verdict>
          )}
        </div>
        {info && (
          <p className="mt-3 text-[0.8125rem] text-ink3" data-testid="engine-info">
            engine {info.version} · SymPy {info.sympy} · runs in your browser
          </p>
        )}
      </main>

      <div aria-live="polite" role="status" className="sr-only-live" data-testid="live-region">
        {live}
      </div>
      <Footer />
      <ProblemSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        problems={problems}
        selectedId={problem.id}
        solved={solved}
        onSelect={(p) => chooseProblem(p)}
        onCustom={(p) => chooseProblem(p)}
        mode={mode}
        onMode={setMode}
        ready={ready}
        fromFallback={fromFallback}
        demos={usable}
        mistakesFirst={mistakesFirst}
        onDemo={loadDemo}
      />
      <JournalDialog
        open={journalOpen}
        onClose={() => setJournalOpen(false)}
        journal={journal}
        now={now}
        bank={problems}
        solved={solved}
        currentId={problem.id}
        onPractice={(p) => startPractice(p)}
        onClear={() => {
          const e = emptyJournal();
          setJournal(e);
          saveJournal(e);
        }}
      />
      <HowItWorks open={howOpen} onClose={() => setHowOpen(false)} />
      <SettingsDialog open={settingsOpen} settings={ai} onClose={() => setSettingsOpen(false)} onSave={setAi} />
    </>
  );
}
