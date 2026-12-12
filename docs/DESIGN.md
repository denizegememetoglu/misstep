# Misstep design

Research notes, design system and the ranked change list for the web app redesign (2026-12-12).
The verdict on the first version was "looks ok but still vibe coded". The diagnosis, after reading the old
screenshots: five font families on one screen, a graph-paper body background behind everything, a bordered
card for every thing (problem, hints, diagnosis, chat, demo chips, filters), pill chips used as filters,
tabs and examples at once, a problem bank that out-shouts the student's own work, and a feedback block that
sits below the work instead of at the wrong line. It had a nice idea (paper, ink, one red pen) and no hierarchy.

## 1. Principles (each tied to a source)

1. **One focal point per state.** While typing the student's lines are the hero; after a check the first wrong
   line and one note about it are. The problem bank, settings and journal recede into a sheet or a quiet link.
   Source: cognitive load and progressive disclosure (Nielsen, https://uxtigers.com/post/progressive-disclosure),
   Desmos "fewer, flexible features" (https://desmos.com/design-principles?lang=cs).
2. **Judge the step, not the answer.** Lines before the error say "looks right", the first wrong line is marked,
   later lines are quietly "not checked" (they cascade from the error). VanLehn 2011 found step-based tutoring
   (about 0.76 SD) far closer to a human tutor (0.79) than answer-based (0.31)
   (https://eric.ed.gov/?id=EJ946764).
3. **Hints are a ladder you climb, never a spoiler.** Three rungs, each on demand, each needing a deliberate
   click, the last one still only points at a sub-expression. Hint abuse and "gaming the system" cost learning
   (https://learnlab.org/research/wiki/index.php/Help_abuse, https://www.cs.cmu.edu/~rsbaker/gaming.html), so the
   ladder shows its length (1 of 3), never auto-advances and never ends in a bottom-out line. Brilliant fades
   scaffolds the same way (https://brilliant.org/help/why-brilliant/brilliant-vs-khan-academy/).
4. **Every message ends in a next move.** Hattie and Timperley's feed up / feed back / feed forward: where am I
   going, how am I going, what next (https://education.nsw.gov.au/teaching-and-learning/professional-learning/teacher-quality-and-accreditation/strong-start-great-teachers/refining-practice/feedback-to-students).
   Notes are short, specific to the line, about the work and not the person. No scores, no streak pressure
   (Duolingo Math's anxiety goal, https://blog.duolingo.com/duolingo-launches-math-app/); the mindset evidence is
   weak (https://pubmed.ncbi.nlm.nih.gov/29505339/), so no "you can do it" banners.
5. **Mistakes are material, so keep them.** A local mistake journal records the diagnosed type and brings a
   similar problem back later on an expanding schedule: spaced retrieval beats massed practice (Cepeda 2006,
   https://pubmed.ncbi.nlm.nih.gov/16719566/; d = 0.54 in classrooms, https://pmc.ncbi.nlm.nih.gov/articles/PMC12189222/).
   The user's own ders-motoru plan used FSRS for this; Misstep uses a 4-box Leitner schedule instead (see section 6).
6. **Group with space, not boxes.** Duolingo's core-tabs redesign moved from boxed containers to whitespace and
   a minimal set of type styles (https://blog.duolingo.com/core-tabs-redesign). Linear derives a whole theme from
   base, accent and contrast (https://linear.app/now/how-we-redesigned-the-linear-ui). Misstep: one surface (the
   notebook page), hairlines instead of borders, one accent (the red pen), few type styles.
7. **Never color alone, never under 44 px on a phone.** Every state has an icon and words (WCAG 1.4.1,
   https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), text 4.5:1 and UI 3:1
   (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), targets 44 pt (Apple HIG buttons) with the
   WCAG 2.5.8 floor of 24 px (https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), focus ring
   2 px at 3:1 (https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), motion only under
   `prefers-reduced-motion: no-preference` (https://web.dev/articles/prefers-reduced-motion).

## 2. What is taken from where

| Product | Taken | Left out |
| --- | --- | --- |
| Desmos (https://desmos.com/accessibility) | restraint, helpful parse errors ("missing bracket"), keyboard-first editing, feedback about the work | graph canvas |
| Brilliant | hints that fade, practice without scaffolds, calm focused lesson screen | gamified XP |
| Khanmigo (second-hand) | the "never reveals the answer" contract, said in the UI copy | open chat as the main surface |
| Duolingo (https://blog.duolingo.com/core-tabs-redesign) | whitespace over boxes, consistent header sizes, a small celebratory moment | streaks, hearts, XP |
| Photomath (https://support.google.com/photomath/answer/14328660) | the opposite on purpose: it shows the answer path, Misstep shows the student's own lines | animated solution |
| MathLive (https://mathlive.io/mathfield/guides/virtual-keyboard/) | touch-only keys, keyboard that must not cover the field | full virtual keyboard, WYSIWYG field |
| Linear (https://linear.app/now/how-we-redesigned-the-linear-ui) | few tokens, perceptual lightness, one accent, Inter for UI | dense layouts |
| Apple HIG | 44 pt targets, 17 pt body feel (kept 16 px on the web), generous line height | |
| ders-motoru PLAN.md section 6 | wrong answers are free, spaced repetition across topics, engaged-time honesty, "quiet slack" instead of nagging | XP, levels, locked modules |
| Things, Notion, Arc, GeoGebra, Quizlet | not verified in research, no claims made | |

## 3. Design system

### Identity

"Margin notes." A page of notebook paper with one red margin rule, ink-blue text and a single red pen that is
used only for the first wrong line and its note. The student writes on the page; Misstep writes in the margin
in a handwriting face (Caveat, one use only). The body has no grid background any more.

### Type (self-hosted, latin subset, `font-display: swap`, 172 KB total)

| Role | Family | Size / line height | Weight |
| --- | --- | --- | --- |
| Problem statement | Fraunces | 1.75rem to 2.125rem / 1.2 | 560 |
| Section title | Fraunces | 1.25rem / 1.3 | 600 |
| Note title (mistake name) | Caveat | 1.625rem / 1.15 | 600 |
| Body | Inter | 1rem / 1.5 | 400 |
| UI label, buttons | Inter | 0.875rem / 1.25 | 550 |
| Caption, kbd | Inter | 0.8125rem / 1.2 | 450 |
| Input text | JetBrains Mono | 1rem / 1.4 | 450 |
| Rendered math | KaTeX | 1.3em of body | n/a |

Scale ratio about 1.2 (13, 14, 16, 20, 28, 34). Four families, but each has one job. Dyslexia: plain sans body,
16 px, 1.5 line height, no justified text, and an "Easier reading" toggle in the top bar (letter-spacing
0.03em, word-spacing 0.12em, line height 1.7). No dyslexia-specific font: the evidence is weak
(https://pmc.ncbi.nlm.nih.gov/articles/PMC7188700), spacing is the part with support.

### Spacing, radius, elevation, motion

- 4 px base. Steps 4, 8, 12, 16, 24, 32, 48, 64. Page gutters 16 (phone), 24 (tablet), 32 (desktop).
- Radius: 6 px controls, 10 px surfaces, 999 px only for the difficulty dots and the progress bar.
- Elevation: e0 hairline only (default), e1 `0 1px 2px rgb(27 32 48 / .06)` for the page, e2
  `0 12px 32px -12px rgb(27 32 48 / .28)` for sheets and popovers. No inner shadows, no glows.
- Motion: 120 ms micro (hover, press), 220 ms state (note slides in 6 px), 520 ms moment (the success check draws
  itself). Easing `cubic-bezier(.2, .7, .2, 1)`. Under `prefers-reduced-motion: reduce` all of it becomes instant;
  the success state keeps its words and icon.

### Color tokens (WCAG 2.2 ratios, computed with `web/scripts/contrast.mjs`)

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| paper | #F5F1E8 | #13151B | page background |
| surface | #FFFEFB | #1B1E26 | the notebook page, sheets |
| ink | #1B2030 | #EDE9DF | text, primary button |
| ink-2 | #474C5C | #BABECA | secondary text |
| ink-3 | #646A7A | #9096A6 | captions, placeholders |
| edge | #847D6D | #6B7286 | control borders (UI contrast) |
| rule | #E6DFD0 | #2A2E3A | hairlines |
| red | #B3261E | #FF9C92 | wrong line, note, margin rule (tinted) |
| red-wash | #FBEDEA | #3A2125 | note background |
| green | #16693A | #82DBA3 | looks right, success |
| green-wash | #E7F3EA | #17301F | success background |
| amber | #7F5208 | #F0C66E | "can't read this line" (never red) |
| amber-wash | #FAF0D6 | #33290F | |
| focus | #2457D6 | #8DB4FF | focus ring 2 px + 2 px offset |

Ratios (light / dark): ink on surface 16.07 / 13.74; ink-2 8.48 / 8.97; ink-3 5.36 / 5.63 (4.80 / 6.17 on paper);
red on surface 6.48 / 8.27; red on red-wash 5.73 / 7.32; green on surface 6.68 / 10.01; amber on surface
6.69 / 10.32; edge on surface 4.05 / 3.47 (needs 3:1); focus on surface 6.11 / 8.02. All text pairs are at least
4.80, so AA holds with margin. Parse trouble uses amber with a warning icon so it never reads as a math mistake.
Colour-blind safety: the three states differ in icon shape (check, circled cross, triangle) and in words.

## 4. Layout

- **Phone, 360 to 599.** One column. Top bar 52 px: wordmark, journal, menu. The problem is a block with a
  "Change" text button (opens a bottom sheet). The notebook fills the width; each row is number, input, rendered
  math; the margin note slides under the row, never beside it. Math keys dock above the soft keyboard
  (visualViewport-aware) with a compact "Check" at the right end. 44 px targets. Check button is full width at
  the page end.
- **Tablet, 600 to 1023.** Same column, max 640 px centred, notes under rows.
- **Desktop, 1024 and up.** One 760 px page centred, not a 3-column app. The picker is a right-hand sheet. The status
  label of each row sits in a 9 rem margin gutter at the right of the page, so it reads as a teacher's tick. Keyboard
  keys bar is inline under the notebook and appears on focus.

## 5. Changes, ranked

By impact on a student (S) and on a judge (J):

1. Feedback at the line: the mistake note (name in handwriting, explanation, hint ladder 1/2/3 with a visible
   count) sits directly under the first wrong line. Replaces the diagnosis card and hint card below the fold. S high, J high.
2. One surface, one hero: the notebook page; problem statement gets real typographic weight; bank and settings
   recede into a sheet. S high, J high.
3. Math keys bar (^, fractions, sqrt, trig, ln, e^, parentheses, =, pi) that works on phones and inserts at the
   caret, plus forgiving notation (unicode minus, times, divide, superscripts, pi, sqrt are rewritten as you
   type). S high, J high (usability).
4. Mistake journal (localStorage, 4-box schedule) with "practice a similar problem", surfaced as a quiet link and as
   one line after a success. S high, J high (educational value, innovation).
5. A real success moment: drawn check, plain words, what you fixed, next problem; reduced-motion safe. S medium, J high.
6. Design tokens: two-theme palette with ratios, 4 px grid, one type scale, self-hosted fonts (also removes the Google
   Fonts request, a privacy and performance win). J high.
7. Mobile as a first-class layout: bottom sheet picker, keys above the keyboard, notes under rows, 44 px targets,
   nothing sticky that covers the focused line (WCAG 2.4.11). S high.
8. Problem picker: search, topic as underlined tabs, difficulty as dots, solved marker; classic-mistake examples
   as a quiet row of text buttons. S medium.
9. "Easier reading" toggle, skip link kept, aria-live kept, focus rings 2 px. S medium for those who need it.
10. Items from the QA agent's "For the design agent" list in docs/QA_WEB.md (see section 7).

## 6. Mistake journal (the learning-science feature)

Key: `misstep.journal.v1` in localStorage, never leaves the device, one button to clear it.

- On every check with an `incorrect` result that has a diagnosis, one entry per diagnosis type is created or
  bumped (once per problem attempt, canned demo solutions are not recorded).
- Each entry: type, label, count, firstSeen, lastSeen, box (0 to 3), due, skills, problem ids it happened on.
- Schedule: due = now + [1, 3, 7, 14] days by box. A correct solve of a different problem that trains the same skill
  moves the box up; the same mistake again moves it back to box 0. Fixing the mistake in the same attempt counts
  as "repaired" and shows in the success note but does not advance the box, because the test of learning is
  transfer to a new problem.
- Why Leitner and not FSRS: FSRS (open-spaced-repetition) needs per-item review histories and a trained
  parameter set; with a handful of mistake types per student a 4-box ladder is transparent, tiny and explainable
  to a judge. The key is stable, so FSRS can replace the scheduler later.
- Surfacing: a "Journal" link in the top bar (a count only when something is due, no red badge, no
  notification), one line under a success ("Chain rule slips came up twice. A similar one is ready when you are."),
  and the journal dialog with "Practice a similar problem". Never modal, never interrupts typing.

## 7. QA items for the design agent (docs/QA_WEB.md, items A to L)

| Item | Handled by |
| --- | --- |
| A loading banner shifts the page | engine status lives in a reserved 52 px slot under the Check button; copy explains the one-time download |
| B mobile editor below the fold | chips collapse to one "Try a classic mistake" line on phones, the picker is a sheet, problem header is compact |
| C gear icon looks like the sun | theme keeps the sun/moon, menu uses a three-dot icon |
| D wrong line announced three times | circle on the line, a short gutter label ("first wrong line"), and one note with the mistake name; the diagnosis card is gone |
| E prompt card layout shift | the math slot has a reserved 3.75 rem height |
| F preview doubles row height | rows are tighter (smaller preview, no per-row tool bar until the row has focus) |
| G heavy step buttons | up, down, delete show only for the row that has focus; margin column is a plain status label |
| H success has little weight | drawn check, serif headline, what you fixed, next problem |
| I low-contrast filler | "Checked in" and engine info are plain captions at 5.36:1 or better, the dashed chat card is a hairline block |
| J cheat sheet overlaps the editor | it is a dialog now ("How to type math", also `?` on the math keys) |
| K settings dialog key field | unchanged except for the new tokens; the intro paragraph keeps the privacy statement |
| L dark theme red flat | note text is ink on a red wash (12:1), only the title and rule use the pen colour (8.3:1) |

## 8. Dependencies added

- `@fontsource-variable/fraunces`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`,
  `@fontsource/caveat`: self-hosted fonts replacing Google Fonts (privacy, offline, no render-blocking CDN
  request). Only the latin files are referenced, 172 KB.
- No other dependencies. Math keys, journal and sheet are plain React.

## 9. Outcome

- Before/after screenshots (desktop and phone, light and dark; idle, red-pen with hint 2 of 3, all correct) are in
  `web/test-results/design/` (`before-*`, `after-*`), made with `web/scripts/design-shots.mjs`. The red-pen and
  all-correct states use a deterministic fake verdict so the shots do not depend on the engine.
- A fresh-eyes critic pass on the first "after" set found: a parse warning clashing with the diagnosis (fixture artifact,
  fixed in the script), a hint button that read as disabled (now ink border, cooldown bar kept), a key bar with no scroll
  cue and no grouping (edge fade, gaps between operators, functions and calculus), a tall first phone screen (math slot
  shorter, chips collapsed). Still open: a ghost example line in the empty first row, marking the corrected line as
  "fixed" after a repair, and a sharper use of the ruled-paper idea.
- Tests: `npm test` 34 passed, `npm run e2e` Chromium and Firefox green, axe zero violations in light and dark
  (main page, problem sheet, journal dialog).
- Size: first-paint JS 291 kB (90 kB gzip), KaTeX stays lazy, fonts 172 kB.
