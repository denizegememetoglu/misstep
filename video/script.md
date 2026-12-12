# Misstep demo video script

Target length 2:45 or less (about 345 words at 140 words per minute, plus pauses). Screen recording at 1920x1080, calm voice-over, first person. The machine-readable version is `shots.json`; keep the two in sync.

Before recording: load the live site once so Pyodide is cached, fill `eval/results/localization.png` from the real run, check the problem ids in `shots.json` against `data/problems.json` (deriv-chain-02 is fixed by the contract; the equations id is a guess), and replace `{{...}}` numbers in the captions.

| Time | Scene |
| --- | --- |
| 0:00-0:20 | hook |
| 0:20-0:29 | open |
| 0:29-0:43 | type-wrong |
| 0:43-0:57 | check |
| 0:57-1:11 | hints |
| 1:11-1:22 | fix |
| 1:22-1:41 | equations |
| 1:41-1:59 | evaluation |
| 1:59-2:17 | how |
| 2:17-2:32 | ai-chat |
| 2:32-2:45 | close |

## 0:00-0:20  hook

**Narration:** You finish a derivative, the answer is wrong, and you paste it into a chatbot. It hands you the answer, or tells you a correct line is wrong. What you want is someone to say: this is the line where it broke.

**On screen:** Title card: `docs/assets/cover.png` for the first 3 seconds, then cut to a screen recording of a chatbot reply that is a full worked answer (mock it, do not name a product), then a red cross over a green-checked line.

**Caption:** Chatbots hand out answers or grade confidently wrong.

## 0:20-0:29  open

**Narration:** This is Misstep. It checks your steps with SymPy, and it runs entirely in this browser tab.

**On screen:** Open the live site. Show the engine-loading state once, then the empty editor and the buttons.

**Caption:** No account. No key. Runs in the browser.

## 0:29-0:43  type-wrong

**Narration:** I pick Derivatives and the problem: differentiate sine of three x squared. I restate it, then write the derivative as cosine of three x squared. I forgot the inner function.

**On screen:** Click `Derivatives`, select `Differentiate f(x) = sin(3x^2)` (id `deriv-chain-02`). Type line 1 `d/dx(sin(3x^2))`, add a line, type line 2 `cos(3x^2)`. Show the live LaTeX preview of each line.

## 0:43-0:57  check

**Narration:** I press Check my work. Line two gets the red pen, and Misstep names the likely mistake: missing chain rule. It does not tell me what the line should be.

**On screen:** Click `Check my work`. Line 1 turns green, line 2 gets the red pen and the label `Missing chain rule`. Hold on the red pen.

**Caption:** First wrong line: line 2. Likely mistake: Missing chain rule.

## 0:57-1:11  hints

**Narration:** The first hint is a question about the inner function. Another hint names the rule. A third points at the exact piece. None of them contain the answer.

**On screen:** Show hint level 1, click `Show another hint` for level 2, again for level 3. Zoom slightly on the hint text.

**Caption:** Three hint levels. Never the corrected line.

## 1:11-1:22  fix

**Narration:** Now I see it: the derivative of three x squared is missing. I fix line two, check again, and everything turns green.

**On screen:** Replace line 2 with `cos(3x^2) * 6x`. Click `Check my work`. Both lines green, status `Correct`.

## 1:22-1:41  equations

**Narration:** A different mistake. Solve x squared equals five x. Divide both sides by x and write x equals five, and the line looks fine, but I lost a solution. Misstep catches it and asks what happens when x is zero.

**On screen:** Click `Equations`, pick `Solve x^2 = 5x`. Type `x = 5`. Click `Check my work`. Show `Lost a solution` and the hint.

**Caption:** Dividing by x loses x = 0.

## 1:41-1:59  evaluation

**Narration:** I did not want to trust a few demos, so I built a benchmark. It injects known mistakes into correct solutions and measures how often Misstep finds the right line, names the mistake, or complains about correct work.

**On screen:** Cut to the evaluation chart (`eval/results/localization.png`), then the diagnosis confusion chart if there is time. Overlay the real numbers as captions.

**Caption:** Seeded-error benchmark: localization, diagnosis, false alarms, spoilers.

## 1:59-2:17  how

**Narration:** Your lines go to a web worker running Python and SymPy through Pyodide. SymPy decides which line is wrong. It is not a language model, so the same input gives the same answer, and nothing leaves your device.

**On screen:** Click `How it works` and show the architecture diagram (`docs/assets/architecture.png`). Trace worker, Pyodide and SymPy with the cursor.

## 2:17-2:32  ai-chat

**Narration:** With your own API key there is an optional chat and a handwriting scan. Every reply from the model is checked by SymPy first, so it cannot give you the answer.

**On screen:** Show the settings panel where a key goes (leave it empty), then the `Talk it through` panel with one pre-recorded exchange in which the guard replaces a leaky reply. Keep this to 10 seconds.

**Caption:** Optional. Bring your own key. Replies pass the spoiler guard.

## 2:32-2:45  close

**Narration:** Misstep is open source under the MIT license. Try it at the link on screen. I built it with AI coding agents; the checking is SymPy, not a model.

**On screen:** Cover image, then the repo and live URLs large on screen. Fade out.

**Caption:** denizegememetoglu.github.io/misstep  |  github.com/denizegememetoglu/misstep

## Recording notes

- Record the voice-over first, then cut the screen capture to it. Leave half a second of silence between scenes.
- Type at a readable pace. In the final cut, speed up typing, not results.
- No music over the narration. Keep captions to one line.
- Upload to YouTube or Vimeo with embedding turned on (GenHacks requires it). Visibility: public or unlisted, not private.
- Do not name any commercial chatbot on screen.
