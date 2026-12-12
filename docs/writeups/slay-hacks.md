# Misstep: SLAY HACKS 2026 write-up

**Entrant:** Deniz Ege Memetoğlu, master's student at Izmir Institute of Technology, Turkey (solo)

## Tagline (max 200 characters)

A math tutor that checks your steps with SymPy in the browser, finds the first wrong line and asks a hint question. An optional LLM chats, and a symbolic guard screens its replies for the answer.

## Elevator pitch

Chatbots grade math homework with confidence and are often wrong, or they just give the answer. Misstep uses a symbolic engine (SymPy in the browser) to decide which line is the first wrong one, names the likely mistake and gives a three-level Socratic hint. An optional LLM, with your own key, handles conversation and handwriting transcription, and every reply is checked by the engine and held back if it states the final answer.

## Problem and solution

**Problem.** A student who has worked a derivative or an equation and gets a wrong result has two poor options: ask a chatbot, which may hand over the answer or wrongly approve the work, or wait for a teacher. Fixing your own mistake is where the learning happens, and neither option protects that.

**Who it is for.** First-year university and late high-school students in algebra, equations, derivatives and integrals, and teachers who want to hand students a tool that will not do the homework for them.

**How it helps.** Misstep marks the first wrong line, names the likely mistake (17 types, such as "Missing chain rule" or "Lost a solution") and gives up to three hints that get more specific but never contain the corrected line or the answer.

## AI implementation

This is a neuro-symbolic design where the symbolic part makes every decision about correctness.

- **Symbolic core (no model):** SymPy 1.14 running in Pyodide inside a Web Worker. It parses the lines, tests equivalence between consecutive lines (random sample points, then symbolic confirmation), locates the first break and ranks likely mistakes by comparing the wrong line with what the rule would have produced. This is a deterministic algorithm and the verdict is reproducible.
- **LLM layer (optional, bring your own key):** two features. "Talk it through" is a conversational tutor that sees the problem, the first wrong line and the diagnosis, not the answer. "Scan handwritten work" sends a photo to a vision model and returns lines the student can edit before checking.
- **Spoiler guard:** every LLM reply and every canned hint is passed to SymPy. It extracts mathematical expressions from the text (plain text, LaTeX, Unicode, Markdown) and tests whether any of them states the final answer, also when rearranged: for an equation the full solution set, for an integral any antiderivative. If so, the reply is discarded and replaced with a safe hint. This is how I get the benefit of a language model without trusting it with the answer.
- **Frameworks:** Python, SymPy, Pyodide, React, TypeScript, Vite, KaTeX.

## What it does and the working demo

Live demo: https://denizegememetoglu.github.io/misstep/ (no sign-up). The default problem is "Differentiate f(x) = sin(3x^2)". Press the classic mistake "Forgot the inner derivative" under it (or type `cos(3x^2) * d/dx(3x^2)` and `cos(3x^2)` on two lines) and press "Check my work". Line 2 is circled in red as "Missing chain rule". "Show another hint" reveals levels 2 and 3. For the second example, press "Change problem", open "Classic mistakes" and pick "Divided both sides by x" (x^2 = 5x, then x = 5): Misstep reports "Lost a solution".

Screenshots are in the image gallery (sources in `docs/assets/`), and the demo video, under three minutes, is at the top of this page.

## How I built it

I started with the contract: the engine's JSON interface, the error taxonomy and the problem schema, so the engine, the web app, the data set and the evaluation could be built in parallel. The engine came first, then the Pyodide worker, then the UI, then the evaluation harness, then the optional LLM layer last, so the product never depended on it.

## Evaluation

Three test sets in `eval/`: 654 synthetic attempts with one injected mistake each, 273 hand-written attempts in the notation students actually type (`6xcos(3x^2)`, `sinx`, `y' = ...`), and 379 held-out attempts, 228 of them on 56 problems the engine had never seen, run once after all tuning. The first wrong line is found in 100% of wrong attempts on all three sets. The mistake type is named correctly in 92.6% (synthetic), 79.2% (hand-written) and 70.4% (held-out) of cases; the held-out number is the honest one. There are 0 false alarms on 250 correct solutions, and 0 of 2,771 generated hints leak the answer. A check takes a median of 34 ms natively; in the browser the engine takes a median of 32 ms per check (95th percentile 86 ms) and the verdict appears about 0.1 s after the click. All three sets were written with AI help to imitate student work (labels verified with SymPy), not collected from real students, so they show what the engine recognises, not what students learn.

I also red-teamed the guard (`eval/guard`). 498 template replies that state the answer in 11 formats are all blocked; the first version of the guard caught only 324 of them, because it did not read LaTeX in `\(...\)` or `\[...\]`, Unicode such as `x²`, or "the answer is 5". Then a separate model that never saw the guard code wrote 98 leaky and 98 safe replies. On that blind set the guard blocked 92 leaks on the first run, with 1 false block; after I fixed the gaps it exposed, 96 of 98 with none.

## Challenges I ran into

- Equivalence is not simply simplify-and-compare. Equations need solution-set reasoning so that dividing by x, which loses x = 0, is caught.
- Pyodide startup and per-check time. I kept checks fast with numeric sampling and lazy loading.
- Defining "spoiler" precisely enough to test, including answers written in a different but equal form.

## Accomplishments that I'm proud of

A tutor where the part that can be wrong (the LLM) cannot decide correctness, and the part that decides correctness is testable. Also a static site with no backend and a benchmark that measures its own failure modes.

## What I learned

How much of "AI for education" is deciding where not to use a model. Using the model for conversation and the solver for truth made both easier to build and easier to trust.

## What's next

A classroom pilot, more topics, and a teacher view that shows which mistake types a class makes most.

## Disclosure

I used AI coding agents (Claude Code) to help write the code, and I directed the design and ran the tests. The math checking is deterministic SymPy, not an LLM. The LLM features are optional and bring your own key, and all replies pass through the SymPy guard. Everything was built during the event period; the repository was created on 12 December 2026. The optional LLM features call Google Gemini or any OpenAI-compatible endpoint with the user's own key. The demo video was made with Manim and Playwright screen captures, with a synthetic narration voice (Kokoro TTS).

## Built with

python, sympy, pyodide, webassembly, react, typescript, vite, web-workers, katex, github-pages, claude-code, neuro-symbolic-ai

## Links

- Try it: https://denizegememetoglu.github.io/misstep/
- Code: https://github.com/denizegememetoglu/misstep
- Video: https://vimeo.com/1254739434
