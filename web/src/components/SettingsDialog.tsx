import { useEffect, useState } from "react";
import { clearSettings, DEFAULT_SETTINGS, saveSettings, type AiSettings } from "../ai/provider";
import { Dialog } from "./Dialog";

interface Props {
  open: boolean;
  settings: AiSettings;
  onClose: () => void;
  onSave: (s: AiSettings) => void;
}

export function SettingsDialog({ open, settings, onClose, onSave }: Props) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);
  const set = <K extends keyof AiSettings>(k: K, v: AiSettings[K]) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <Dialog open={open} onClose={onClose} title="AI helpers (optional)">
      <p className="text-sm text-soft">
        The checker works without any of this. Add your own key to unlock "Talk it through" and "Scan handwritten work". The key is stored in this browser only and
        sent only to the provider you choose below.
      </p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          saveSettings(draft);
          onSave(draft);
          onClose();
        }}
      >
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Provider</legend>
          <div className="flex flex-wrap gap-4">
            {(
              [
                ["gemini", "Google Gemini"],
                ["openai", "OpenAI-compatible endpoint"],
              ] as const
            ).map(([v, label]) => (
              <label key={v} className="flex min-h-11 items-center gap-2">
                <input type="radio" name="provider" checked={draft.provider === v} onChange={() => set("provider", v)} className="h-4 w-4" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {draft.provider === "gemini" ? (
          <>
            <Field label="Gemini API key" type="password" value={draft.geminiKey} onChange={(v) => set("geminiKey", v)} autoComplete="off" />
            <Field label="Model" value={draft.geminiModel} onChange={(v) => set("geminiModel", v)} mono />
          </>
        ) : (
          <>
            <Field label="Base URL" value={draft.openaiBase} onChange={(v) => set("openaiBase", v)} mono />
            <Field label="API key" type="password" value={draft.openaiKey} onChange={(v) => set("openaiKey", v)} autoComplete="off" />
            <Field label="Model" value={draft.openaiModel} onChange={(v) => set("openaiModel", v)} mono />
            <p className="text-xs text-soft">The endpoint must allow requests from a browser (CORS). Handwriting scan needs a vision-capable model.</p>
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn">
            Save
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              clearSettings();
              setDraft({ ...DEFAULT_SETTINGS });
              onSave({ ...DEFAULT_SETTINGS });
            }}
          >
            Remove my key
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Field({ label, value, onChange, type = "text", mono, autoComplete }: { label: string; value: string; onChange: (v: string) => void; type?: string; mono?: boolean; autoComplete?: string }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        className={`field mt-1 font-normal ${mono ? "font-mono text-sm" : ""}`}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoComplete={autoComplete ?? "off"}
        autoCapitalize="off"
      />
    </label>
  );
}
