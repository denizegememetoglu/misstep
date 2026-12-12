# Misstep

Paste your step-by-step math solution and Misstep finds the first wrong line, names the likely mistake and asks a question that points at it instead of showing the answer.

![Misstep checking a chain-rule solution](docs/assets/screenshot.png)

<!-- screenshot.png is added after the UI is final -->

**Try it:** https://denizegememetoglu.github.io/misstep/

![Cover](docs/assets/cover.png)

## The problem

Students paste homework into chatbots. The chatbot either hands over the finished answer, which teaches nothing, or it grades the work with total confidence and gets it wrong. Neither helps someone who has already done most of the work and just needs to see where it broke.

The most useful feedback is short: "line 3 is where it went wrong, and here is a question to help you see why." Misstep gives exactly that, and the part that decides which line is wrong is not a language model. It is SymPy, so the same input gives the same verdict every time.

## How it works

You pick a problem (or type your own) and write your solution one step per line. Misstep checks each line against the one before it with a computer algebra system. The first line that is not equivalent to its predecessor is marked with a red pen. The engine then looks at how the two lines differ and names the most likely mistake from a fixed list, then offers up to three hints that get more specific but never contain the corrected line or the final answer.

![Architecture](docs/assets/architecture.svg)

- The engine is plain Python with SymPy (`engine/misstep_engine`). It runs in the browser through Pyodide, inside a Web Worker so the page stays responsive.
- Equivalence checks use random sample points first and symbolic confirmation second, so a check stays inside the time budget (target 1.5 s per check on bank problems).
- Every hint, and every optional LLM reply, goes through a spoiler guard that rejects text stating the final answer, including LaTeX, Unicode, Markdown and rearranged forms (red-team numbers below). Hints are also written so they never print the corrected line.
- The optional AI layer ("Talk it through" and "Scan handwritten work") uses your own API key. The LLM never decides whether a line is right. It only talks, and the guard checks what it says.

## What it catches

| Area | Mistakes named |
| --- | --- |
| Algebra | sign slip, arithmetic slip, distribution error, exponent rule error, fraction error, dropped term |
| Derivatives | power rule slip, missing chain rule, product rule error, quotient rule error, trig derivative slip, exp/log rule slip |
| Integrals | antiderivative error |
| Equations | unbalanced step, lost solution (dividing by x), extra solution (squaring without checking) |
| Anything else | "something changed", with the first changed line still marked |

The full list of 17 types is in [docs/CONTRACT.md](docs/CONTRACT.md).

## Evaluation

I did not want to claim it works from a handful of demos, so there are three test sets and a red-team of the spoiler guard. Everything is reproducible from `eval/`.

| Set | Attempts | What it is |
| --- | --- | --- |
| Synthetic | 654 (564 wrong, 49 correct, 41 unfinished) | one known mistake of each type injected into the 49 verified reference solutions in `data/problems.json` |
| Hand-written | 273 (168 wrong, 78 correct, 27 unfinished) | attempts in the notation students actually type (`6xcos(3x^2)`, `sinx`, `y' = ...`); used while improving the engine |
| Held-out | 379 (199 wrong, 123 correct, 57 unfinished) | written by an author who could not see the engine code, 228 attempts on 56 problems the engine never saw; labels verified with SymPy; run once at the end |

| Metric | Synthetic | Hand-written | Held-out |
| --- | --- | --- | --- |
| First wrong line found | 100% | 100% | 100% |
| Mistake type named correctly | 92.6% | 79.2% | 70.4% (82.9% counting labelled alternatives) |
| False alarms on correct solutions | 0 of 49 | 0 of 78 | 0 of 123 |
| Unfinished work recognised | 100% | 96.3% | 96.5% |
| Hints that state the answer | 0 of 1,733 | 0 of 530 | 0 of 508 |
| Check time, median / p95 (native CPython) | 34 / 100 ms | 16 / 45 ms | 27 / 85 ms |

In the browser (Pyodide), once the engine has loaded, a check takes a median of 32 ms of engine time (95th percentile 86 ms, 12 checks of the demo attempts) and the verdict appears about 0.1 s after the click; the very first check after loading can take up to about a second while SymPy warms up. The first visit takes 17 to 20 seconds on a 2019 laptop (Core i5-8265U) until the first verdict, mostly downloading and starting Python and SymPy; you can type while it loads. Measured with `web/scripts/perf.mjs` against a local copy of the built site, served under `/misstep/` like GitHub Pages.

Baselines: a checker that only looks at the final answer finds the first wrong line in 80.0% of synthetic and 76.8% of hand-written wrong attempts (only when the mistake is on the last line) and cannot name a mistake; always guessing the most common mistake type scores 14.4% and 23.2%.

Why localization is 100%: every line is checked for equivalence with the line before it by a computer algebra system, so finding the first line that does not follow is close to exact by construction. The hard parts are naming the mistake, where the held-out set shows real room to improve, and never raising a false alarm on correct work.

Spoiler guard (`eval/guard`): of 498 template replies that state the answer in 11 formats (plain text, three LaTeX delimiters, Unicode, Markdown, rearranged and prefixed forms), the first version of the guard blocked 324; it now blocks all 498. A separate model that never saw the guard code wrote two blind sets of 98 leaky and 98 safe replies. On the second set the guard blocked 92 leaks on the first run, with 1 false block; after fixing the gaps it exposed, 96 of 98 with none. Details in [eval/guard/README.md](eval/guard/README.md).

Charts: [eval/results/localization.png](eval/results/localization.png), [eval/results/per_type.png](eval/results/per_type.png), [eval/results/confusion.png](eval/results/confusion.png), [eval/guard/results/guard.png](eval/guard/results/guard.png). Full reports: `eval/results/report.md`, `eval/heldout/results/report.md`, `eval/guard/results/report.md`.

Limits: all three sets were written with AI help to imitate student work rather than collected from students, and a mistake label is a judgement about what the student probably did. The sets show what the engine recognises, not whether students learn more. A classroom pilot is the next step; the plan is in `docs/writeups/constructed.md`.

Reproduce:

```bash
eval/.venv/bin/python eval/run_eval.py            # synthetic + hand-written -> eval/results/
eval/.venv/bin/python eval/heldout/run_heldout.py # held-out -> eval/heldout/results/
eval/.venv/bin/python eval/guard/run_guard.py     # spoiler guard red-team -> eval/guard/results/
```

## Privacy

The core needs no account, no API key and no network after the page and Pyodide have loaded. Your work is checked in the tab and is not sent anywhere. If you turn on the optional AI layer, your key stays in your browser and the text you send goes to the provider you chose, and only then.

## Accessibility

The red pen is never the only signal: each result also has a text label ("Line 2: Missing chain rule"). Controls are labeled for keyboard and screen-reader use and the layout is meant to work on a phone. Automated axe-core checks (Playwright) report zero violations in the light and dark themes on the main page, the problem sheet and the mistake journal. I have not had a formal accessibility audit.

## Run it locally

Engine tests (Python 3.11+):

```bash
cd engine
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest -q
```

Web app (Node 20+):

```bash
cd web && npm i && npm run dev
```

Evaluation (from the repository root):

```bash
python -m venv eval/.venv && eval/.venv/bin/pip install -r eval/requirements.txt
eval/.venv/bin/python eval/run_eval.py
```

The web build copies the engine and data files into `web/public/` first, so there is a single source for the Python code.

## Project structure

```
engine/misstep_engine/   parser, step checker, diagnosis, hints, spoiler guard (Python + SymPy)
engine/tests/            pytest suite
data/                    problem bank and curated wrong solutions
web/                     Vite + React + TypeScript app, Pyodide worker, optional LLM layer
eval/                    seeded-error benchmark and results
docs/                    contract, write-ups, assets, submission checklist
video/                   demo video script and shot list
```

## Limitations

- It checks equivalence of lines, not whether a line is a sensible move. A correct but pointless step passes.
- The problem bank covers algebra, equations, derivatives and integrals at first-year level. Custom problems work for the same families, but a step outside what the parser understands is reported as unreadable.
- Diagnosis is a ranked guess from a fixed list. When nothing matches it says "something changed" rather than inventing a reason.
- Free-form word problems and proofs are out of scope.
- Handwriting transcription depends on the LLM you connect and can misread symbols. You can edit the transcribed lines before checking.
- Pyodide needs a modern browser and a one-time download of a few tens of MB.

## AI disclosure

I built Misstep with the help of AI coding agents (Claude Code). The math checking is deterministic SymPy, not a language model. The optional LLM layer only handles conversational hints and photo transcription, and every reply passes through the SymPy spoiler guard. The repository was created on 12 December 2026, during the hackathon period, and the work was done during the events.

Author: Deniz Ege Memetoğlu, master's student at Izmir Institute of Technology (IYTE), Turkey. Solo entry.

## License

MIT, see [LICENSE](LICENSE).
