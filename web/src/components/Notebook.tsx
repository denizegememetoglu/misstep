import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Line } from "../lib/steps";
import { editorKeyAction } from "../lib/keys";
import type { LineView } from "../lib/view";
import { usePreview } from "../lib/hooks";
import { insertSnippet, MATH_KEYS, normalizeWithCaret, type KeySnippet } from "../lib/normalize";
import { MathView } from "./MathView";
import { Dialog } from "./Dialog";
import { CheckIcon, CrossIcon, DashIcon, DownIcon, EqualsIcon, PlusIcon, TrashIcon, TypeIcon, UpIcon, WarnIcon } from "./Icons";

function Status({ view }: { view: LineView }) {
  switch (view.kind) {
    case "valid":
      return (
        <p className="m-0 flex items-start gap-1.5 font-medium text-green">
          <CheckIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>looks right</span>
        </p>
      );
    case "restatement":
      return (
        <p className="m-0 flex items-start gap-1.5 text-ink2">
          <EqualsIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>restates the problem</span>
        </p>
      );
    case "pending":
      return (
        <p className="m-0 flex items-start gap-1.5 text-ink2">
          <DashIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>not checked yet</span>
        </p>
      );
    case "unparseable":
      return (
        <p className="m-0 flex items-start gap-1.5 font-medium text-amber">
          <WarnIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>can't read this line</span>
        </p>
      );
    case "wrong":
      return (
        <p className="m-0 flex items-start gap-1.5 font-semibold text-red">
          <CrossIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>first wrong line</span>
        </p>
      );
    default:
      return null;
  }
}

interface RowProps {
  line: Line;
  index: number;
  count: number;
  variable: string;
  ready: boolean;
  view: LineView;
  focus: boolean;
  note: ReactNode;
  onFocused: () => void;
  onActive: () => void;
  onChange: (text: string) => void;
  onKey: (action: ReturnType<typeof editorKeyAction>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  setRef: (el: HTMLInputElement | null) => void;
}

function LineRow({ line, index, count, variable, ready, view, focus, note, onFocused, onActive, onChange, onKey, onRemove, onMove, setRef }: RowProps) {
  const pv = usePreview(line.text, variable, ready);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (focus) {
      inputRef.current?.focus();
      onFocused();
    }
  }, [focus, onFocused]);
  const wrong = view.kind === "wrong";
  const detailId = `line-${line.id}-detail`;
  return (
    <li data-testid="line-row" data-line-kind={view.kind} className={`nb-row ${wrong ? "nb-wrong" : ""} ${view.kind === "pending" ? "nb-pending" : ""}`}>
      <span className="nb-num" aria-hidden="true">
        {index + 1}
      </span>
      <div className="min-w-0">
        <div className="nb-input-wrap">
          <input
            ref={(el) => {
              inputRef.current = el;
              setRef(el);
            }}
            data-testid="line-input"
            aria-label={`Step ${index + 1} of ${count}`}
            aria-describedby={view.kind !== "idle" ? detailId : undefined}
            aria-invalid={wrong || view.kind === "unparseable" || pv.status === "error" ? true : undefined}
            className="nb-input"
            value={line.text}
            placeholder={index === 0 ? "Write your first step" : "Next step"}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            enterKeyHint="next"
            onFocus={onActive}
            onChange={(e) => {
              const { text, caret } = normalizeWithCaret(e.target.value, e.target.selectionStart ?? e.target.value.length);
              onChange(text);
              if (text !== e.target.value) {
                const el = e.target;
                requestAnimationFrame(() => el.setSelectionRange(caret, caret));
              }
            }}
            onKeyDown={(e) => {
              const action = editorKeyAction(e, line.text);
              if (!action) return;
              if (action === "remove" && count <= 1) return;
              if ((action === "focusPrev" || action === "focusNext") && e.shiftKey) return;
              e.preventDefault();
              onKey(action);
            }}
          />
          <div className="nb-tools" role="group" aria-label={`Step ${index + 1} actions`}>
            <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => onMove(-1)}>
              <UpIcon width={16} height={16} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={`Move step ${index + 1} down`} disabled={index === count - 1} onClick={() => onMove(1)}>
              <DownIcon width={16} height={16} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={`Remove step ${index + 1}`} onClick={onRemove}>
              <TrashIcon width={16} height={16} />
            </button>
          </div>
        </div>
        <div className="nb-preview" data-testid="line-preview">
          {pv.status === "ok" && <MathView latex={pv.latex} plain={line.text} />}
          {pv.status === "loading" && pv.latex && <MathView latex={pv.latex} plain={line.text} className="opacity-50" />}
          {pv.status === "error" && (
            <p className="m-0 flex items-start gap-1.5 text-sm text-amber">
              <WarnIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>{pv.error}</span>
            </p>
          )}
        </div>
      </div>
      <div id={detailId} className="nb-status">
        <Status view={view} />
      </div>
      {note}
    </li>
  );
}

interface KeysProps {
  active: boolean;
  onKey: (s: KeySnippet) => void;
  onCheck: () => void;
  onHelp: () => void;
  canCheck: boolean;
}

/** Math keys: always inline under the notebook; on touch devices they dock above the soft keyboard while a line has focus. */
function MathKeys({ active, onKey, onCheck, onHelp, canCheck }: KeysProps) {
  const [bottom, setBottom] = useState<number | null>(null);
  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const vv = window.visualViewport;
    if (!active || !coarse || !vv) {
      setBottom(null);
      return;
    }
    const update = () => setBottom(Math.max(0, window.innerHeight - (vv.height + vv.offsetTop)));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [active]);
  const docked = bottom !== null;
  // Keep focus in the input: a key press must not blur the line (that would close the soft keyboard).
  const keep = (e: React.SyntheticEvent) => e.preventDefault();
  return (
    <div style={{ minHeight: "3.5rem" }}>
      <div className={docked ? "keys-docked" : ""} style={docked ? { bottom } : undefined} role="toolbar" aria-label="Math keys">
        <div className="keys">
          {MATH_KEYS.map((k) => (
            <button key={k.name} type="button" className={`key ${k.name === "sine" || k.name === "equals" ? "key-gap" : ""}`} aria-label={k.name} onPointerDown={keep} onMouseDown={keep} onClick={() => onKey(k)}>
              {k.label}
            </button>
          ))}
          <button type="button" className="key" aria-label="How to type math" onClick={onHelp}>
            ?
          </button>
          {docked && (
            <button type="button" className="btn btn-sm ml-auto shrink-0" disabled={!canCheck} onPointerDown={keep} onClick={onCheck}>
              Check
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface Props {
  lines: Line[];
  focusId: number | null;
  variable: string;
  ready: boolean;
  views: LineView[];
  done: boolean;
  noteFor: (lineId: number) => ReactNode;
  onChange: (id: number, text: string) => void;
  onAddAfter: (id: number) => void;
  onAppend: () => void;
  onRemove: (id: number) => void;
  onMove: (id: number, dir: -1 | 1) => void;
  onClearFocus: () => void;
  onCheck: () => void;
  canCheck: boolean;
  extraTools?: ReactNode;
  /** Increment to open the syntax cheat sheet (used by the unparseable-result action). */
  cheatSignal?: number;
}

export function Notebook(props: Props) {
  const { lines, focusId, variable, ready, views, done, noteFor, onChange, onAddAfter, onAppend, onRemove, onMove, onClearFocus, onCheck } = props;
  const refs = useRef(new Map<number, HTMLInputElement | null>());
  const activeId = useRef<number | null>(null);
  const [typing, setTyping] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const cheatRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (cheatOpen) requestAnimationFrame(() => cheatRef.current?.focus());
  }, [cheatOpen]);
  const cheatSignal = props.cheatSignal ?? 0;
  useEffect(() => {
    if (cheatSignal > 0) setCheatOpen(true);
  }, [cheatSignal]);

  const focusIdx = (i: number) => {
    const l = lines[i];
    if (l) refs.current.get(l.id)?.focus();
  };

  const insertKey = useCallback(
    (snip: KeySnippet) => {
      const id = activeId.current ?? lines[lines.length - 1]?.id;
      const el = id !== undefined ? refs.current.get(id) : null;
      if (id === undefined || !el) return;
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? start;
      const next = insertSnippet(el.value, start, end, snip);
      onChange(id, next.text);
      el.focus();
      requestAnimationFrame(() => el.setSelectionRange(next.caret, next.caret));
    },
    [lines, onChange],
  );

  return (
    <section
      aria-labelledby="steps-heading"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setTyping(false);
      }}
    >
      <div className="mb-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="steps-heading" className="h-section">
          Your work
        </h2>
        <div className="flex flex-wrap items-center gap-1">
          {props.extraTools}
          <button type="button" className="btn btn-text btn-sm" aria-haspopup="dialog" onClick={() => setCheatOpen(true)}>
            <TypeIcon width={16} height={16} /> <span className="sm:hidden">Typing help</span>
            <span className="hidden sm:inline">How to type math</span>
          </button>
        </div>
      </div>

      <div className="page overflow-hidden">
        <div className={`notebook ${done ? "is-done" : ""}`}>
          <ol aria-label="Solution steps" className="m-0 list-none p-0 pt-1">
            {lines.map((line, i) => (
              <LineRow
                key={line.id}
                line={line}
                index={i}
                count={lines.length}
                variable={variable}
                ready={ready}
                view={views[i] ?? { kind: "idle", label: "", detail: "" }}
                focus={focusId === line.id}
                note={noteFor(line.id)}
                onFocused={onClearFocus}
                onActive={() => {
                  activeId.current = line.id;
                  setTyping(true);
                }}
                onChange={(t) => onChange(line.id, t)}
                onRemove={() => onRemove(line.id)}
                onMove={(d) => onMove(line.id, d)}
                setRef={(el) => {
                  if (el) refs.current.set(line.id, el);
                  else refs.current.delete(line.id);
                }}
                onKey={(a) => {
                  if (a === "check") onCheck();
                  else if (a === "add") onAddAfter(line.id);
                  else if (a === "remove") onRemove(line.id);
                  else if (a === "moveUp") onMove(line.id, -1);
                  else if (a === "moveDown") onMove(line.id, 1);
                  else if (a === "focusPrev") focusIdx(i - 1);
                  else if (a === "focusNext") focusIdx(i + 1);
                }}
              />
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-rule px-3 py-1.5 sm:px-4">
          <button type="button" className="btn btn-text btn-sm" onClick={onAppend}>
            <PlusIcon width={16} height={16} /> Add line
          </button>
          <p className="m-0 hidden text-[0.8125rem] text-ink3 sm:block">
            <kbd className="kbd">Enter</kbd> new line <span aria-hidden="true">·</span> <kbd className="kbd">Alt</kbd>
            <kbd className="kbd">↑↓</kbd> reorder <span aria-hidden="true">·</span> <kbd className="kbd">Ctrl</kbd>
            <kbd className="kbd">Enter</kbd> check
          </p>
        </div>
        <div className="border-t border-rule">
          <MathKeys
            active={typing}
            onKey={insertKey}
            onCheck={() => {
              (document.activeElement as HTMLElement | null)?.blur();
              setTyping(false);
              onCheck();
            }}
            onHelp={() => setCheatOpen(true)}
            canCheck={props.canCheck}
          />
        </div>
      </div>

      <Dialog open={cheatOpen} onClose={() => setCheatOpen(false)} title="How to type math">
        <div id="cheatsheet" ref={cheatRef} tabIndex={-1} role="region" aria-label="Syntax cheat sheet">
          <p className="mb-3 text-sm text-ink2">Plain text, one step per line. The keys under your work type most of these for you.</p>
          <ul className="m-0 grid list-none grid-cols-[auto_1fr] gap-x-5 gap-y-2 p-0 text-sm">
            {[
              ["2x^2", "powers and implicit multiplication"],
              ["sin(3x), sin^2(x)", "functions"],
              ["e^(2x), ln(x)", "exponential and log"],
              ["sqrt(x), abs(x)", "roots"],
              ["d/dx(x^3)", "derivative of an expression"],
              ["x = 2 or x = -3", "several solutions"],
              ["x^3/3 + C", "constant of integration"],
            ].map(([code, what]) => (
              <li key={code} className="contents">
                <code className="font-mono text-[0.85rem]">{code}</code>
                <span className="text-ink2">{what}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink3">Pasting from a phone keyboard is fine: × ÷ − ² π and √ are converted for you.</p>
        </div>
      </Dialog>
    </section>
  );
}
