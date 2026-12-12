import { useEffect, useRef, useState } from "react";
import { BookIcon, GearIcon, InfoIcon, MoonIcon, MoreIcon, SunIcon, TypeIcon } from "./Icons";

interface Props {
  theme: "light" | "dark";
  easy: boolean;
  dueCount: number;
  onToggleTheme: () => void;
  onToggleEasy: () => void;
  onHow: () => void;
  onSettings: () => void;
  onJournal: () => void;
}

export function TopBar({ theme, easy, dueCount, onToggleTheme, onToggleEasy, onHow, onSettings, onJournal }: Props) {
  const [menu, setMenu] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [menu]);

  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <h1 className="wordmark">
          mis<span className="pen-underline">step</span>
        </h1>
        <nav aria-label="Site" className="flex items-center gap-1">
          <button type="button" className="btn btn-text btn-sm hidden sm:inline-flex" onClick={onHow}>
            How it works
          </button>
          <button type="button" className="btn btn-text btn-sm" onClick={onJournal} aria-label={dueCount > 0 ? `Mistake journal, ${dueCount} ready to retry` : "Mistake journal"}>
            <BookIcon width={18} height={18} />
            <span className="hidden sm:inline">Journal</span>
            {dueCount > 0 && (
              <span className="ml-0.5 text-[0.8125rem] font-semibold text-ink2" aria-hidden="true">
                {dueCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className="btn btn-text btn-sm btn-icon"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {theme === "dark" ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
          </button>
          <div ref={wrap} className="relative" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
            <button type="button" className="btn btn-text btn-sm btn-icon" aria-expanded={menu} aria-controls="topbar-menu" aria-label="More options" onClick={() => setMenu((m) => !m)}>
              <MoreIcon width={18} height={18} />
            </button>
            {menu && (
              <div id="topbar-menu" className="sheet absolute right-0 top-full z-40 mt-2 w-64 p-2">
                <button type="button" className="btn btn-text w-full !justify-start sm:hidden" onClick={() => (setMenu(false), onHow())}>
                  <InfoIcon width={18} height={18} /> How it works
                </button>
                <button type="button" className="btn btn-text w-full !justify-start" aria-pressed={easy} onClick={onToggleEasy}>
                  <TypeIcon width={18} height={18} /> Easier reading: {easy ? "on" : "off"}
                </button>
                <button type="button" className="btn btn-text w-full !justify-start" onClick={() => (setMenu(false), onSettings())}>
                  <GearIcon width={18} height={18} /> AI helpers (optional)
                </button>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
