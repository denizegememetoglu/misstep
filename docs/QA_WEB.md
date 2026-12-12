# Web QA log

Judge-style walkthrough of the built app (headless Chromium, 1440x900 and 390x844, light and dark),
done with `web/scripts/qa-walkthrough.mjs` (screenshots) and `web/scripts/qa-sweep.mjs` (functional sweep).
Screenshots: `web/test-results/qa/`. Status: FIXED, OPEN (needs another owner), NOTE.

Numbers: engine ready after about 13 s on desktop and about 21 s on a mobile profile (cold, CDN download).
All 49 bank problems with their `reference_steps` go green except one; all 23 demo chips produce a red
diagnosis and a hint; every custom problem type works; Ctrl+Enter x8 never produced duplicate results.

## Functional and accessibility findings

1. FIXED: "Open the syntax guide" on unparseable results only scrolled. It now opens the cheat sheet and moves focus into it.
2. FIXED: keyboard users had to Tab through all 49 problem buttons before reaching the editor, and the skip link
   only jumped to `<main>`. The problem list is now one tab stop (arrow keys, Home and End move between items) and the
   skip link focuses the first line input.
3. FIXED: sticky left panel is taller than the viewport on short windows, so its lower half was unreachable. It is
   sticky only when the viewport is at least 780 px tall (the odd "shifted" look in full-page screenshots is a
   Playwright artifact of sticky elements and does not happen in real viewports).
4. FIXED: when Pyodide fails to load (offline, CDN blocked) the only action was a page reload. There is now a
   "Try again" button that restarts the worker, a 150 s watchdog for a hung download, and clearer copy.
5. FIXED: no share links. Added "Copy link to this attempt" (see docs/WEB.md).
6. FIXED: no favicon file, thin meta. Added `favicon.svg`, description, theme-color, Open Graph and Twitter tags, `og.png`.
7. FIXED: KaTeX (about 260 kB of JS) was in the first-paint bundle. It is now lazy-loaded; until it arrives the plain text is shown.
8. OPEN (engine agent): typing prose such as `6x cos(3x^2) wrong` previews as the nonsense `6 g n o r w x cos(...)` and
   `sinx` / `lnx` preview as `insx` / `lnx`. The custom-problem form accepts "wrong" as an expression. Parser fix is in progress;
   the UI already renders preview errors in the amber state, re-run the sweep after the engine lands.
9. OPEN (engine agent): LaTeX preview reorders what the student typed: `2x + 3x - x` previews as `-x + 2x + 3x`. A faithful preview
   would keep the written order.
10. OPEN (engine/data agent): `alg-simplify-04` reference steps end as "incomplete" instead of "correct".
11. OPEN (engine agent): unparseable messages are raw (`could not read 'sin('`, lower case, no full stop). Unparseable results
    also show a "Hint 1 of 3" card that says "check the brackets", with a "Show another hint" button that has little to add.
12. NOTE: clicking "Scan handwritten work" without a key opens the generic "AI helpers" dialog. It works, but a one-line
    reason ("Scanning needs a vision model key") at the top would explain why the dialog appeared.
13. NOTE: the cheat sheet does not mention `sinx`, `f'(x) = ...` or `6xcos(...)`; update it once the parser lands.
14. NOTE: after emptying all lines, "Check my work" shows the nudge and the old result stays on screen, marked stale (covered by an e2e test).

## For the design agent (visual and interaction observations, not fixed by the QA agent)

A. First load: the loading banner pushes the whole page down about 90 px and removes it when ready, so everything jumps.
   Reserve the space or overlay the status. The wait is 13 to 21 s, so a calmer, more explanatory loading state would help
   (what is happening, why it is only the first time).
B. Mobile (390x844): the first screen is header, "Change problem", prompt, chips; the editor is below the fold. The primary
   action (write your lines) should be visible without scrolling. Demo chips wrap into three full-width rows.
C. Mobile header: the AI settings gear icon is easy to confuse with the sun (theme) icon; the labels are hidden.
D. The wrong line is announced three times: red circle, margin note ("first wrong line: Missing chain rule") and the diagnosis card.
E. The prompt card keeps a tall empty area before the engine renders the LaTeX preview (layout shift when it arrives).
F. Math preview under every line doubles each row's height; with 15+ lines the editor becomes very long. Consider a more compact row
   or showing the preview only for the focused line.
G. The step action buttons (up, down, delete) are always visible on every row and visually heavy; the margin note column is narrow.
H. Success, incomplete and hint cards share the same structure and weight; the success state has little celebration.
I. "Talk it through" dashed card and "Checked in 96 ms" / engine info lines are low-contrast filler at the end of the page.
J. The cheat sheet is an absolutely positioned popover that can overlap the first rows; on mobile it covers the editor.
K. Settings dialog: the API key field looks like a plain text field with no hint about format or privacy beyond the intro paragraph.
L. Dark theme: red text on the dark red card is readable but flat; check the handwritten label contrast on small screens.
