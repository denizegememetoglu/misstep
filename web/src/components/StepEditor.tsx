import { useEffect, useRef, useState } from "react";
import type { Line } from "../lib/steps";
import { editorKeyAction } from "../lib/keys";
import type { LineView } from "../lib/view";
import { usePreview } from "../lib/hooks";
import { MathView } from "./MathView";
import { CheckIcon, CrossIcon, DashIcon, DownIcon, EqualsIcon, PlusIcon, TrashIcon, UpIcon, WarnIcon } from "./Icons";

interface RowProps {
  line: Line;
  index: number;
  count: number;
  variable: string;
  ready: boolean;
  view: LineView;
  focus: boolean;
  onFocused: () => void;
  onChange: (text: string) => void;
  onKey: (action: ReturnType<typeof editorKeyAction>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  setRef: (el: HTMLInputElement | null) => void;
}

function Margin({ view }: { view: LineView }) {
  const common = "flex items-start gap-1.5 text-sm";
  switch (view.kind) {
    case "valid":
      return (
        <p className={`${common} font-medium text-green`}>
          <CheckIcon className="mt-0.5 shrink-0" /> <span>looks right</span>
        </p>
      );
    case "restatement":
      return (
        <p className={`${common} text-soft`}>
          <EqualsIcon className="mt-0.5 shrink-0" /> <span>restates the problem</span>
        </p>
      );
    case "pending":
      return (
        <p className={`${common} text-soft`}>
          <DashIcon className="mt-0.5 shrink-0" /> <span>not checked yet</span>
        </p>
      );
    case "unparseable":
      return (
        <p className={`${common} font-medium text-warn`}>
          <WarnIcon className="mt-0.5 shrink-0" /> <span>can't read this line</span>
        </p>
      );
    case "wrong":
      return (
        <p className={`${common} pen-in`}>
          <CrossIcon className="mt-1 shrink-0 text-red" width={24} height={24} />
          <span className="hand text-xl leading-6 text-red">
            first wrong line: {view.label}
          </span>
        </p>
      );
    default:
      return null;
  }
}

function LineRow({ line, index, count, variable, ready, view, focus, onFocused, onChange, onKey, onRemove, onMove, setRef }: RowProps) {
  const pv = usePreview(line.text, variable, ready);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (focus) {
      inputRef.current?.focus();
      onFocused();
    }
  }, [focus, onFocused]);
  const wrong = view.kind === "wrong";
  const dim = view.kind === "pending";
  const detailId = `line-${line.id}-detail`;
  return (
    <li
      data-testid="line-row"
      data-line-kind={view.kind}
      className={`relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-2 pl-1 pr-2 sm:grid-cols-[2.25rem_minmax(0,1fr)_13rem] sm:pr-3 ${dim ? "opacity-70" : ""}`}
    >
      <span className="pt-2.5 text-right font-mono text-sm text-soft" aria-hidden="true">
        {index + 1}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <div className={`min-w-0 flex-1 ${wrong ? "redpen-circle bg-redbg" : ""}`}>
            <input
              ref={(el) => {
                inputRef.current = el;
                setRef(el);
              }}
              data-testid="line-input"
              aria-label={`Step ${index + 1} of ${count}`}
              aria-describedby={view.kind !== "idle" ? detailId : undefined}
              aria-invalid={wrong || view.kind === "unparseable" || pv.status === "error" ? true : undefined}
              className="field !border-transparent !bg-transparent font-mono text-[0.95rem] sm:text-base"
              value={line.text}
              placeholder={index === 0 ? "e.g. 2x^2 + 3x" : "next step"}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                const action = editorKeyAction(e, line.text);
                if (!action) return;
                if (action === "remove" && count <= 1) return;
                if ((action === "focusPrev" || action === "focusNext") && e.shiftKey) return;
                e.preventDefault();
                onKey(action);
              }}
            />
          </div>
          <div className="flex shrink-0 gap-0.5">
            <button type="button" className="btn btn-ghost btn-sm !min-h-9 !px-1.5" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => onMove(-1)}>
              <UpIcon width={16} height={16} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm !min-h-9 !px-1.5" aria-label={`Move step ${index + 1} down`} disabled={index === count - 1} onClick={() => onMove(1)}>
              <DownIcon width={16} height={16} />
            </button>
            <button type="button" className="btn btn-ghost btn-sm !min-h-9 !px-1.5" aria-label={`Remove step ${index + 1}`} onClick={onRemove}>
              <TrashIcon width={16} height={16} />
            </button>
          </div>
        </div>
        <div className="min-h-8 px-3 pt-1 text-[1.02rem]" data-testid="line-preview">
          {pv.status === "ok" && <MathView latex={pv.latex} plain={line.text} />}
          {pv.status === "loading" && pv.latex && <MathView latex={pv.latex} plain={line.text} className="opacity-50" />}
          {pv.status === "error" && (
            <p className="flex items-start gap-1.5 text-sm text-warn">
              <WarnIcon width={16} height={16} className="mt-0.5 shrink-0" /> <span>{pv.error}</span>
            </p>
          )}
        </div>
      </div>
      <div id={detailId} className="col-start-2 min-w-0 sm:col-start-3 sm:row-start-1 sm:pt-2.5">
        <Margin view={view} />
        {view.kind === "unparseable" && view.detail && <p className="mt-0.5 text-sm text-warn">{view.detail}</p>}
        {view.kind === "wrong" && view.detail && <p className="mt-0.5 text-sm text-soft">{view.detail}</p>}
      </div>
    </li>
  );
}

interface Props {
  lines: Line[];
  focusId: number | null;
  variable: string;
  ready: boolean;
  views: LineView[];
  stale: boolean;
  onChange: (id: number, text: string) => void;
  onAddAfter: (id: number) => void;
  onAppend: () => void;
  onRemove: (id: number) => void;
  onMove: (id: number, dir: -1 | 1) => void;
  onClearFocus: () => void;
  onCheck: () => void;
  extraTools?: React.ReactNode;
}

export function StepEditor(props: Props) {
  const { lines, focusId, variable, ready, views, onChange, onAddAfter, onAppend, onRemove, onMove, onClearFocus, onCheck } = props;
  const refs = useRef(new Map<number, HTMLInputElement | null>());
  const [cheatOpen, setCheatOpen] = useState(false);

  const focusIdx = (i: number) => {
    const l = lines[i];
    if (l) refs.current.get(l.id)?.focus();
  };

  return (
    <section aria-labelledby="steps-heading">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="steps-heading" className="font-display text-xl font-semibold">
          Your work
        </h2>
        <div className="relative flex flex-wrap items-center gap-2">
          {props.extraTools}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-expanded={cheatOpen}
            aria-controls="cheatsheet"
            onClick={() => setCheatOpen((o) => !o)}
          >
            How to type math
          </button>
          {cheatOpen && (
            <div
              id="cheatsheet"
              role="region"
              aria-label="Syntax cheat sheet"
              className="sheet absolute right-0 top-full z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] p-4 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Escape") setCheatOpen(false);
              }}
            >
              <p className="mb-2 font-semibold">Plain text, one step per line</p>
              <ul className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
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
                    <span className="text-soft">{what}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setCheatOpen(false)}>
                Close
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="sheet overflow-hidden">
        <div className="notebook">
        <ol aria-label="Solution steps" className="m-0 list-none p-1 sm:p-2">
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
              onFocused={onClearFocus}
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
        <div className="flex flex-wrap items-center gap-3 border-t border-edge px-3 py-2.5 sm:px-4">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onAppend}>
            <PlusIcon width={16} height={16} /> Add line
          </button>
          <p className="text-xs text-soft">
            <kbd className="font-mono">Enter</kbd> new line · <kbd className="font-mono">Alt</kbd>+<kbd className="font-mono">↑↓</kbd> reorder ·{" "}
            <kbd className="font-mono">Ctrl</kbd>+<kbd className="font-mono">Enter</kbd> check
          </p>
        </div>
      </div>
    </section>
  );
}
