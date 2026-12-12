# Misstep: GenHacks write-up

**Track:** AI, Agentic Systems, Cybersecurity, and Dev Tools | **Entrant:** Deniz Ege Memetoğlu, master's student at Izmir Institute of Technology, Turkey (solo)

## Tagline (max 200 characters)

A symbolic verifier with an optional LLM tutor behind a guardrail: SymPy in the browser finds the first wrong line in a math solution, and LLM replies that state the answer are held back.

## Elevator pitch

Language models are fluent and unreliable at math, and they will happily give a student the answer. Misstep splits the job. A deterministic verifier (SymPy running in the browser through Pyodide) decides which line is the first wrong one and names the mistake. An optional LLM tutor, using the student's own key, handles conversation and handwriting transcription, but every reply goes through a verifier guardrail that holds back replies stating the answer.

## Inspiration

I keep seeing the same failure with LLM tutors: ask one to check your homework and it either rewrites the solution or tells you a correct line is wrong. The fix that seemed obvious to me was architectural. Let a symbolic system own the facts and let the LLM own the wording, and put a checker between the LLM and the student.

## What it does

A student types a solution one step per line. Misstep compares each line with the previous one, marks the first line that does not follow, names the likely mistake from a list of 17 types and gives up to three Socratic hints of increasing specificity. In the optional chat, "Talk it through" lets the student ask follow-ups, and "Scan handwritten work" turns a photo into editable lines. The final answer is never shown.

## The neuro-symbolic design (why this fits the track)

| Part | Role | Trusted for correctness? |
| --- | --- | --- |
| SymPy engine (Pyodide) | decides equivalence, finds the first wrong line, diagnoses, writes hints | yes, deterministic |
| LLM (bring your own key) | conversation, handwriting transcription | no |
| Spoiler guard (SymPy) | rejects text that states the final answer, also when rearranged or written in LaTeX, Unicode or Markdown (96 of 98 blind leaks caught) | yes |

The guard is the guardrail. It extracts expressions from the model's text, tests each one against the final answer, and replaces the reply with a safe hint if one matches. Transcribed lines go through the same parser as typed lines, so a misread symbol shows up as an unparseable line, not as a wrong verdict.

## How I built it

- Engine: Python and SymPy only, no other dependencies, so it runs unchanged in Pyodide. Numeric equivalence with random sample points first, symbolic confirmation second, to stay under about 1.5 seconds per check.
- Web: React, TypeScript and Vite. The engine runs in a Web Worker. The page is static and is hosted on GitHub Pages, with no backend.
- LLM layer: provider calls are made from the browser with the user's key, which stays in the browser.
- Contract first: a JSON contract between engine, web, data and evaluation let the pieces be built in parallel and tested separately.
- Dev tooling angle: the engine has a pytest suite, the evaluation harness is a command, and the same Python files are served to the browser and to the tests.

## Evaluation

Three test sets in `eval/`: 654 synthetic attempts with one injected mistake each, 273 hand-written attempts in the notation students actually type (`6xcos(3x^2)`, `sinx`, `y' = ...`), and 379 held-out attempts, 228 of them on 56 problems the engine had never seen, run once after all tuning. The first wrong line is found in 100% of wrong attempts on all three sets. The mistake type is named correctly in 92.6% (synthetic), 79.2% (hand-written) and 70.4% (held-out) of cases; the held-out number is the honest one. There are 0 false alarms on 250 correct solutions, and 0 of 2,771 generated hints leak the answer. A check takes a median of 34 ms natively; in the browser the engine takes a median of 32 ms per check (95th percentile 86 ms) and the verdict appears about 0.1 s after the click.

Guardrail red-team (`eval/guard`): 498 template replies that state the answer in 11 formats are all blocked (the first version of the guard caught 324). Then a separate model, which never saw the guard code, wrote 98 leaky and 98 safe replies; on that blind set the guard blocked 92 leaks on the first run with 1 false block, and 96 with no false blocks after I fixed the gaps it exposed.

All three sets were written with AI help to imitate student work (labels verified with SymPy), not collected from real students, so they show what the engine recognises, not what students learn.

## Security and privacy

Core use sends nothing anywhere and needs no account. With the AI layer on, the key lives in the browser, requests go straight to the provider the user picked, and there is no server of mine in the path. A model reply is treated as untrusted text and is checked before display.

## Challenges I ran into

- Making "contains the answer" a testable property, including answers in an equal but different written form.
- Equation steps: dividing by x loses a solution, and squaring adds one. Checking lines as expressions is not enough.
- Getting Pyodide to start quickly enough that the page feels usable.

## Accomplishments that I'm proud of

The guard does not depend on the model behaving: it reads the reply text itself, so a wrong or adversarial reply that states the answer is held back. It is not perfect (2 of 98 blind leaks still get through), and I report how often each part fails.

## What I learned

A guardrail built from the same verifier that does the real work is stronger than prompting the model to behave. And keeping the LLM optional forced the core to be good by itself.

## What's next

A classroom pilot, more topics, and testing the guard against adversarial prompts written by other people.

## Disclosure

I built Misstep with AI coding agents (Claude Code), and I directed the design and ran the tests. The math checking is SymPy, not an LLM. The optional LLM features are bring-your-own-key and pass through the guard. Everything was built after the hackathon began; the repository was created on 12 December 2026. The optional LLM features call Google Gemini or any OpenAI-compatible endpoint with the user's own key. The demo video was made with Manim and Playwright screen captures, with a synthetic narration voice (Kokoro TTS).

## Built with

python, sympy, pyodide, webassembly, react, typescript, vite, web-workers, katex, github-pages, claude-code, llm-guardrails

## Links

- Try it: https://denizegememetoglu.github.io/misstep/
- Code: https://github.com/denizegememetoglu/misstep
- Video: https://vimeo.com/1254739434
