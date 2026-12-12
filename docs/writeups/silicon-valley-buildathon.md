# Misstep: Silicon Valley Buildathon write-up

**Event:** Silicon Valley Buildathon (any category) | **Entrant:** Deniz Ege Memetoğlu, master's student at Izmir Institute of Technology, Turkey (solo)

## Tagline (max 200 characters)

Misstep checks your step-by-step math with SymPy in the browser, finds the first wrong line, names the likely mistake and asks a Socratic question. It never shows the answer.

## Elevator pitch

Students paste homework into chatbots that either give away the answer or grade the work with confidence and get it wrong. Misstep does the one thing a good tutor does: it reads your steps, says "line 3 is where it went wrong", names the likely mistake and asks a question that helps you see it. The checking is deterministic SymPy running in your browser, so it needs no account, no key and sends nothing anywhere.

## Inspiration

I wanted a feedback tool for the moment after you have done most of a problem and it still comes out wrong. A chatbot rewrites the solution, which feels helpful and teaches little. What I would want from a patient friend is "your first three lines are fine, look at line 4". That needs a reliable way to decide which line is wrong, and a language model is not reliable at that.

## What it does

You pick a problem, such as "Differentiate f(x) = sin(3x^2)", and type your solution one step per line. Press "Check my work". Each line is compared with the one before it. The first line that does not follow is marked with a red pen, the likely mistake is named ("Missing chain rule") and a hint appears. "Show another hint" gives three levels: a nudge, the name of the rule, then the exact sub-expression. No level contains the corrected line or the final answer.

### Follow the demo

1. Open https://denizegememetoglu.github.io/misstep/ and wait for the engine to load (a few seconds the first time).
2. Pick the topic "Derivatives" and the problem "Differentiate f(x) = sin(3x^2)".
3. Type `d/dx(sin(3x^2))` as line 1 and `cos(3x^2)` as line 2 (the factor from the inner function is missing), then press "Check my work".
4. Line 2 is marked with the red pen and the label "Missing chain rule", with a question about the inner function.
5. Press "Show another hint" twice to see the level 2 and level 3 hints.
6. Fix the line, check again and watch every line turn green.
7. Switch to "Equations", pick "Solve x^2 = 5x" and write `x = 5` after dividing both sides by x. Misstep reports "Lost a solution".
8. Open "Custom problem" to try your own.

## How I built it

- **Engine:** pure Python with SymPy (`engine/misstep_engine`). It parses plain-text math, tests each line for equivalence with its predecessor using random sample points first and symbolic confirmation second, finds the first break, ranks likely mistakes from a list of 17 types and generates hints.
- **In the browser:** Pyodide runs the engine inside a Web Worker, so there is no server. The React and TypeScript front end sends lines to the worker and draws the result.
- **Spoiler guard:** every hint is checked by SymPy against the correct answer and the corrected line before it is shown. If a hint would give it away, it is replaced by a safer one.
- **Optional AI layer:** with your own API key, "Talk it through" gives a conversational hint and "Scan handwritten work" transcribes a photo. Both go through the same spoiler guard. Without a key everything else works.

## What I tested

- Engine unit tests (`cd engine && .venv/bin/python -m pytest -q`): {{N_ENGINE_TESTS}} tests passing.
- A seeded-error benchmark: I inject a known mistake of each type into verified solutions and check what Misstep reports. Results from `eval/results/summary.json`: first-wrong-line localization {{LOCALIZATION_ACC}}, mistake diagnosis {{DIAGNOSIS_ACC}}, false alarms on correct solutions {{FALSE_ALARM_RATE}}, hints that leaked the answer {{SPOILER_RATE}}, median check time {{LATENCY_MEDIAN}} ms.
- End-to-end browser tests of the demo path above: {{E2E_NOTES}}.

## How testing changed the build

{{ITERATION_NOTES}}

Example to fill in from the real log: the benchmark showed which mistake types were being confused with each other, and I changed the diagnosis ranking and added hint wording for those cases; the before and after numbers are in the eval folder.

## Challenges I ran into

- Deciding "is this line equal to the last one" for expressions that are only equal on part of the real line, such as dividing both sides by x. I check equations as solution sets, not just as expressions.
- Keeping a check under about 1.5 seconds in Pyodide. Unbounded `simplify` is too slow, so equivalence uses sampling and symbolic work only to confirm.
- Writing hints that help without giving the answer. I had to define "spoiler" precisely enough for SymPy to test it.

## Accomplishments that I'm proud of

- The verdict never comes from a model. Same input, same answer, and it works offline.
- A measured evaluation instead of a few cherry-picked demos, including how often the guard lets a spoiler through.
- It runs as a static web page with no backend.

## What I learned

Most of the value is in being exact about what counts as the first wrong line. Once that was solid, diagnosis and hints became pattern matching on the difference between two lines, and a deterministic check meant nobody has to trust a model.

## What's next

- A small classroom pilot to see whether students fix their own mistakes faster with hints than with answers.
- More topics (trig identities, limits) and more real student mistakes in the benchmark.

## Credits and contributions

I built this alone. Reused tools: SymPy, Pyodide, React, Vite, KaTeX. The code was written with the help of AI coding agents (Claude Code), and I directed the design, reviewed the output and ran the tests. Everything was built during the event period; the repository was created on 12 December 2026. The math checking is deterministic SymPy, not an LLM. The optional LLM features are bring-your-own-key and every reply passes through the SymPy spoiler guard.

## Built with

python, sympy, pyodide, webassembly, react, typescript, vite, web-workers, katex, github-pages, claude-code

## Links

- Try it: https://denizegememetoglu.github.io/misstep/
- Code: https://github.com/denizegememetoglu/misstep
- Video: {{VIDEO_URL}}
