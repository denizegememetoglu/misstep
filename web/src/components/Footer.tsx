export function Footer() {
  return (
    <footer className="shell mt-6 pb-12 text-sm text-ink3">
      <div className="border-t border-rule pt-5">
        <p>
          Built by Deniz Ege Memetoğlu{" · "}
          <a className="underline underline-offset-2" href="https://github.com/denizegememetoglu/misstep" target="_blank" rel="noreferrer">
            GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        <p className="mt-1 max-w-2xl">
          Built with the help of AI coding agents. The math checking itself is deterministic SymPy, not an LLM.
        </p>
      </div>
    </footer>
  );
}
