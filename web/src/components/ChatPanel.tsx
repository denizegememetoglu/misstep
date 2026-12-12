import { useEffect, useRef, useState } from "react";
import type { CheckResult, Problem } from "../engine/types";
import { AiError, complete, isConfigured, type AiSettings, type ChatMessage } from "../ai/provider";
import { tutorSystemPrompt } from "../ai/prompts";
import { getEngine } from "../lib/engine";

interface Props {
  settings: AiSettings;
  problem: Problem;
  lines: string[];
  result: CheckResult;
  onOpenSettings: () => void;
}

const SPOILER_NOTICE = "That reply gave too much away, so here is a hint instead:";

interface Shown extends ChatMessage {
  replaced?: boolean;
}

export function ChatPanel({ settings, problem, lines, result, onOpenSettings }: Props) {
  const [msgs, setMsgs] = useState<Shown[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // A fresh check means a fresh conversation.
  useEffect(() => {
    setMsgs([]);
    setError(null);
  }, [result]);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [msgs]);

  if (!isConfigured(settings)) {
    return (
      <div className="rounded-[10px] border border-rule bg-surface p-4">
        <p className="m-0 font-semibold">Talk it through <span className="text-sm font-normal text-ink2">(optional, bring your own key)</span></p>
        <p className="mt-1 text-sm text-soft">Chat with a Socratic tutor that is not allowed to give the answer. Off until you add a key.</p>
        <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={onOpenSettings}>
          Set up AI
        </button>
      </div>
    );
  }

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setError(null);
    const history: Shown[] = [...msgs, { role: "user", text }];
    setMsgs(history);
    setInput("");
    setBusy(true);
    try {
      const chat: ChatMessage[] = history.filter((m) => !m.replaced).map((m) => ({ role: m.role, text: m.text }));
      const reply = await complete(settings, tutorSystemPrompt(problem, lines, result), chat);
      let flagged = false;
      try {
        flagged = (await getEngine().spoiler(problem, reply)).spoiler;
      } catch {
        flagged = true; // if we cannot verify, do not show it
      }
      if (flagged) {
        const hint = result.hint ?? "Look again at the first line the checker circled and ask yourself what rule you used.";
        setMsgs([...history, { role: "assistant", text: `${SPOILER_NOTICE} ${hint}`, replaced: true }]);
      } else {
        setMsgs([...history, { role: "assistant", text: reply }]);
      }
    } catch (e) {
      setError(e instanceof AiError ? e.message : "Something went wrong talking to the model.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[10px] border border-rule bg-surface p-4" data-testid="chat-panel">
      <p className="font-semibold">
        Talk it through <span className="text-sm font-normal text-soft">(optional, uses your key)</span>
      </p>
      <p className="mt-0.5 text-xs text-soft">Every reply is checked by the engine first. Replies that give the answer away are replaced by a hint.</p>
      <div className="mt-3 max-h-72 space-y-2 overflow-y-auto" role="log" aria-label="Conversation" aria-live="polite">
        {msgs.map((m, i) => (
          <p key={i} className={`rounded-xl px-3 py-2 text-[0.95rem] ${m.role === "user" ? "ml-8 bg-paper" : "mr-8 border border-edge"}`}>
            <span className="sr-only">{m.role === "user" ? "You: " : "Tutor: "}</span>
            {m.text}
          </p>
        ))}
        {busy && <p className="text-sm text-soft">Tutor is thinking…</p>}
        <div ref={endRef} />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-warn">
          {error}
        </p>
      )}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label className="sr-only" htmlFor="chat-input">
          Message to the tutor
        </label>
        <input id="chat-input" className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Why is this line wrong?" autoComplete="off" />
        <button type="submit" className="btn" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
