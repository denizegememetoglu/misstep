import { GearIcon, InfoIcon, MoonIcon, SunIcon } from "./Icons";

interface Props {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onHow: () => void;
  onSettings: () => void;
}

export function Header({ theme, onToggleTheme, onHow, onSettings }: Props) {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pb-4 pt-6 sm:px-6">
      <div className="min-w-0">
        <h1 className="font-display text-4xl font-semibold leading-none tracking-tight sm:text-5xl">
          mis<span className="redpen-underline">step</span>
        </h1>
        <p className="mt-2 max-w-md text-[0.95rem] text-soft">finds the first wrong line in your math. never the answer.</p>
      </div>
      <nav aria-label="Site" className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onHow}>
          <InfoIcon width={18} height={18} /> How it works
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onSettings} aria-label="AI settings (optional)">
          <GearIcon width={18} height={18} /> <span className="hidden sm:inline">AI settings</span>
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === "dark" ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
          <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
        </button>
      </nav>
    </header>
  );
}
