# Misstep: Silicon Valley Buildathon write-up

**Event:** Silicon Valley Buildathon (any category) | **Entrant:** Deniz Ege Memetoğlu, master's student at Izmir Institute of Technology, Turkey (solo)

## Tagline (max 200 characters)

Misstep checks your step-by-step math with SymPy in the browser, finds the first wrong line, names the likely mistake and asks a Socratic question instead of showing the answer.

## Elevator pitch

Students paste homework into chatbots that either give away the answer or grade the work with confidence and get it wrong. Misstep does the one thing a good tutor does: it reads your steps, says "line 3 is where it went wrong", names the likely mistake and asks a question that helps you see it. The checking is deterministic SymPy running in your browser, so it needs no account, no key and sends nothing anywhere.

## Inspiration

I wanted a feedback tool for the moment after you have done most of a problem and it still comes out wrong. A chatbot rewrites the solution, which feels helpful and teaches little. What I would want from a patient friend is "your first three lines are fine, look at line 4". That needs a reliable way to decide which line is wrong, and a language model is not reliable at that.

## What it does

You pick a problem, such as "Differentiate f(x) = sin(3x^2)", and type your solution one step per line. Press "Check my work". Each line is compared with the one before it. The first line that does not follow is marked with a red pen, the likely mistake is named ("Missing chain rule") and a hint appears. "Show another hint" gives three levels: a nudge, the name of the rule, then the exact sub-expression. No level contains the corrected line or the final answer.

### Follow the demo

1. Open https://denizegememetoglu.github.io/misstep/. The math engine loads in the background, 10 to 20 seconds on the first visit; you can type while it loads.
2. The default problem is "Differentiate f(x) = sin(3x^2)". Under it, press the classic mistake "Forgot the inner derivative", or type `cos(3x^2) * d/dx(3x^2)` as line 1 and `cos(3x^2)` as line 2 yourself.
3. Press "Check my work" (or Ctrl+Enter). Line 2 is circled with the red pen and labelled "Missing chain rule", with a question about the inner function.
4. Press "Show another hint" twice to see the level 2 and level 3 hints.
5. Change line 2 to `6x cos(3x^2)` and check again: "Every line holds up."
6. Press "Change problem", open "Classic mistakes" and pick "Divided both sides by x" (x^2 = 5x, then x = 5). Misstep reports "Lost a solution".
7. "Change problem" also has the full problem bank and "Write your own" for any expression or equation.

## How I built it

- **Engine:** pure Python with SymPy (`engine/misstep_engine`). It parses plain-text math, tests each line for equivalence with its predecessor using random sample points first and symbolic confirmation second, finds the first break, ranks likely mistakes from a list of 17 types and generates hints.
- **In the browser:** Pyodide runs the engine inside a Web Worker, so there is no server. The React and TypeScript front end sends lines to the worker and draws the result.
- **Spoiler guard:** every hint, and every reply from the optional chat tutor, is checked before it is shown. The guard pulls every expression out of the text (plain text, LaTeX, Unicode, Markdown), and SymPy tests whether any of them states the final answer. If one does, the text is replaced by a safer hint. Hints and explanations are also written so they never print the corrected line.
- **Optional AI layer:** with your own API key, "Talk it through" gives a conversational hint and "Scan handwritten work" transcribes a photo. Both go through the same spoiler guard. Without a key everything else works.

## What I tested

- **Engine unit tests:** 691 passing (`cd engine && python -m pytest -q`), including 30 regression tests for the spoiler guard.
- **Three evaluation sets** (`eval/`):
  - Synthetic: 654 attempts made by injecting one known mistake of each type into the 49 verified reference solutions, plus correct and unfinished ones.
  - Hand-written: 273 attempts in the notation students actually type (`6xcos(3x^2)`, `sinx`, `y' = ...`). I used this set to improve the engine.
  - Held-out: 379 fresh attempts, 228 of them on 56 problems the engine had never seen, written by an author who could not see the engine code and run once at the end.
- **Results:** the first wrong line was found in 100% of wrong attempts on all three sets. A checker that only looks at the final answer gets 80% on the synthetic set, and only because many mistakes sit on the last line. The mistake type was named correctly in 92.6% (synthetic), 79.2% (hand-written) and 70.4% (held-out) of cases; always guessing the most common type would score 14% to 23%. There were 0 false alarms on 250 correct solutions, and 0 of 2,771 generated hints leaked the answer. Median check time: 34 ms natively; in the browser, 32 ms of engine time (95th percentile 86 ms) and about 0.1 s from click to verdict.
- **Spoiler guard red-team** (`eval/guard`): 498 template replies that state the answer in 11 formats, and 196 replies written blind by a separate model. Numbers below.
- **End-to-end browser tests** of the demo path: 20 Playwright tests in Chromium and the same suite in Firefox (18 run there, 2 need Chromium-only clipboard permissions), covering checking, the red pen, share links, the problem sheet, the math keys, the mistake journal, phone sizing and axe accessibility checks in both themes. All pass.

All three sets were written with AI help to imitate student work, with every label verified by SymPy. They were not collected from students, so they measure what the engine recognises, not what students learn.

## How testing changed the build

1. **Real notation broke the parser.** The first hand-written attempts (`6xcos(3x^2)`, `sinx`, `f'(x) = ...`) raised false alarms on correct lines, because a run of letters like `xcos` was read as x·c·o·s. I rewrote the tokenizer to find function names inside letter runs and to accept line prefixes such as `f'(x) =`. Since then there have been no false alarms on correct hand-written or held-out solutions.
2. **The held-out set showed diagnosis was weaker than the synthetic number suggested.** On the 379 fresh attempts the first wrong line was always found, but the mistake was named correctly only 65.8% of the time. I added a single-edit search (does one changed number, sign or dropped term explain the line?), FOIL and exponent-rule patterns, and one-sided equation slips. Diagnosis rose from 70.9% to 92.6% on the synthetic set and from 76.8% to 79.2% on the hand-written set; on the held-out set, measured once after the change, it went from 65.8% to 70.4%. Most of the synthetic gain is fitted to how that generator makes mistakes, which is why I quote the held-out number.
3. **A red-team found real leaks in the spoiler guard.** Of 498 replies that state the answer in 11 formats, the first guard blocked 324: it could not read LaTeX in `\(...\)` or `\[...\]`, Unicode such as `x²`, or "the answer is 5". After the fix it blocks all 498. A separate model, which never saw the guard code, then wrote leaky and safe replies. On the second of those blind sets the guard blocked 92 of 98 leaks on the first run, with 1 false block among 98 safe replies; after fixing the gaps it exposed, 96 of 98 with none.
4. **The first interface looked generic.** I rebuilt it from a written design brief (`docs/DESIGN.md`): a red pen and margin notes taken from paper marking, a three-step hint ladder with visible progress, a math-key bar for phones, keyboard shortcuts and dark mode, then tested it in Chromium and Firefox with automated accessibility checks.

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

I built this alone. Reused tools: SymPy, Pyodide, React, Vite, KaTeX. The code was written with the help of AI coding agents (Claude Code), and I directed the design, reviewed the output and ran the tests. Everything was built during the event period; the repository was created on 12 December 2026. The math checking is deterministic SymPy, not an LLM. The optional LLM features are bring-your-own-key and every reply passes through the SymPy spoiler guard. The optional LLM features call Google Gemini or any OpenAI-compatible endpoint with the user's own key. The demo video was made with Manim and Playwright screen captures, with a synthetic narration voice (Kokoro TTS).

## Built with

python, sympy, pyodide, webassembly, react, typescript, vite, web-workers, katex, github-pages, claude-code

## Links

- Try it: https://denizegememetoglu.github.io/misstep/
- Code: https://github.com/denizegememetoglu/misstep
- Video: https://vimeo.com/1254739434
