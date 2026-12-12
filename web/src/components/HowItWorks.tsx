import { Dialog } from "./Dialog";

const PANELS = [
  { n: "1", title: "You write your lines", body: "Type your solution one step per line, the way you would on paper. Plain text like 2x^2 or sin(3x) is fine." },
  { n: "2", title: "SymPy checks every move", body: "Each line is compared with the one before it using exact computer algebra. The first line that is not equivalent is the one circled in red." },
  { n: "3", title: "A hint, not a spoiler", body: "You get the likely mistake and a question to think about. Up to three hint levels, and none of them contain the corrected line." },
];

export function HowItWorks({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="How it works" wide>
      <ol className="m-0 grid list-none gap-5 p-0 sm:grid-cols-3">
        {PANELS.map((p) => (
          <li key={p.n} className="border-t border-rule pt-3">
            <span className="hand text-3xl text-red" aria-hidden="true">
              {p.n}
            </span>
            <h3 className="mt-1 font-display text-lg font-semibold">
              <span className="sr-only">Step {p.n}: </span>
              {p.title}
            </h3>
            <p className="mt-1 text-[0.95rem] text-soft">{p.body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-soft">
        Everything runs in your browser: Python and SymPy are loaded once, then your work never leaves the page. The core checker needs no account and no
        key. The optional AI helpers are off until you add your own key.
      </p>
    </Dialog>
  );
}
