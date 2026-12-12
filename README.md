# Misstep

Paste your step-by-step math solution and Misstep finds the first wrong line, names the likely mistake and asks a question that points at it. It never shows the answer.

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
- Every hint, and every optional LLM reply, goes through a spoiler guard that rejects text containing the corrected line or the final answer in any equivalent form.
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

I did not want to claim it works from a handful of demos, so there is a seeded-error benchmark. It takes the verified reference solutions in `data/problems.json`, injects one known mistake of each type into a step, and checks what Misstep reports. A second set of untouched correct solutions measures false alarms.

Numbers below come from `eval/results/summary.json` (run `eval/.venv/bin/python eval/run_eval.py`).

| Metric | Result |
| --- | --- |
| Seeded wrong solutions | {{N_WRONG}} |
| Correct solutions (false-alarm set) | {{N_CORRECT}} |
| First-wrong-line localization accuracy | {{LOCALIZATION_ACC}} |
| Mistake-type diagnosis accuracy | {{DIAGNOSIS_ACC}} |
| False alarms on correct solutions | {{FALSE_ALARM_RATE}} |
| Hints containing the answer (spoiler rate) | {{SPOILER_RATE}} |
| Median / p95 check latency in Pyodide | {{LATENCY_MEDIAN}} / {{LATENCY_P95}} |

Charts: `eval/results/` ({{CHART_LOCALIZATION}}, {{CHART_CONFUSION}}).

The benchmark is synthetic. The errors are injected by rules I wrote, so it tests whether the engine recognizes the patterns I thought of, not whether it recognizes every mistake real students make. A classroom pilot is the next step and the plan is in `docs/writeups/constructed.md`.

## Privacy

The core needs no account, no API key and no network after the page and Pyodide have loaded. Your work is checked in the tab and is not sent anywhere. If you turn on the optional AI layer, your key stays in your browser and the text you send goes to the provider you chose, and only then.

## Accessibility

The red pen is never the only signal: each result also has a text label ("Line 2: Missing chain rule"). Controls are labeled for keyboard and screen-reader use and the layout is meant to work on a phone. {{A11Y_NOTES}} I have not had a formal accessibility audit.

## Run it locally

Engine tests:

```bash
cd engine && .venv/bin/python -m pytest -q
```

Web app (Node 20+):

```bash
cd web && npm i && npm run dev
```

Evaluation:

```bash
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
