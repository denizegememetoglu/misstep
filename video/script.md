# Misstep demo video

Source of truth: `shots.json` (narration text and recorder actions). This file explains the structure; the narration
text lives only in `shots.json` so the two cannot drift. Placeholders such as `{loc}` are filled at render time from
`eval/results/summary.json` by `evalnums.py`, never hard-coded.

Length: the hackathon limits are in `docs/hackathons.md` (GenHacks: up to 3 minutes, YouTube or Vimeo with embedding on;
SLAY HACKS recommends 2 to 4 minutes; ConstructEd has no limit). The pipeline fails if the video exceeds 2:55 (GenHacks hard limit 3:00); aim for 2:50 or less.
Voice: Kokoro `af_heart`, speed 1.0, first person, no music. Captions are burned in and also written to `misstep-demo.srt`.

| Scene | Kind | What is on screen |
| --- | --- | --- |
| hook | Manim (`manim/hook.py`) | A notebook solution of d/dx sin(3x^2) is written line by line, the red pen circles line 2 with the note "chain rule?", then the wordmark and tagline. Fallback: `slides/title.html`. |
| open | app | The empty editor and the Check button. |
| type-wrong | app | Pick Derivatives and the chain-rule problem, type the correct first line and the wrong second line. |
| check | app | Check my work: line 1 green, line 2 red pen, diagnosis card. |
| hints | app | Show another hint twice. |
| fix | app | Correct line 2, check again, success card. |
| equations | app | Solve x^2 = 5x, write the "divide by x" line, Misstep points at it. |
| evaluation | slide (`slides/eval.html`) | `eval/results/localization.png` plus four cards (lowest localization of the three sets, held-out and hand-written diagnosis, worst false-alarm rate), each labelled with its set. Numbers come from `eval/results/summary.json` and `eval/heldout/results/summary.json`. |
| how | Manim (`manim/how.py`) | Lines, web worker with Pyodide and SymPy, green check and red X at the first break, a hint that asks a question. Fallback: `slides/how.html` (architecture diagram). |
| ai-chat | app | The optional AI settings dialog only (no key, no model reply is ever shown or faked). |
| guard | slide (`slides/guard.html`) | `eval/guard/results/guard.png`, "92 of 98 leaks blocked on the first run" (fixed history from `eval/guard/README.md`) next to the current numbers read from `eval/guard/results/summary.json`. |
| close | slide (`slides/end.html`) | Live link, repository link, "Built by Deniz Ege Memetoğlu". |

## Rules

- No chatbot is named or imitated on screen.
- The app footage is a real screen recording of the running app; the engine is fully loaded before capture starts.
- Do not claim anything the benchmark does not show. The eval slide prints the diagnosis accuracy next to the localization accuracy.
- Upload (manually, later) to YouTube or Vimeo with embedding on; public or unlisted, not private.

## How to re-render

```bash
nice -n 15 /var/tmp/heavy-slots/heavy timeout 1500 ./video/render.sh     # on the shared laptop; plain ./video/render.sh elsewhere
# -> video/build/misstep-demo.mp4 and video/build/misstep-demo.srt
```

1. `narrate.py` speaks `shots.json` with Kokoro `af_heart` (cached per text under `build/audio/cache/`, so only changed scenes are regenerated) and copies the three eval summaries (main, held-out, guard) to `build/summary_snapshot.json`, so the spoken numbers and the eval slide always match.
2. `manim/hook.py` and `manim/how.py` are rendered to `build/manim/*.mp4` (1080p30, cached by source and narration). If a render fails the recorder falls back to `slides/title.html` and `slides/how.html`.
3. `record.mjs` serves a private copy of `web/dist` (or `BASE=<url>`), waits for the math engine, then records the app scenes and the HTML slides as screencast frames (JPEG quality 92) and writes the scene start times.
4. `assemble.py` builds constant 30 fps segments, places the narration at the recorded starts, normalizes loudness to -16 LUFS, burns in captions and writes the sidecar `.srt`. It exits with an error if the video is longer than 2:45.

Useful switches: `SKIP_RECORD=1` (re-assemble only), `BASE=https://denizegememetoglu.github.io/misstep/` (record the deployed site), `SPEED=1.05`.
After the app UI changes, check the log for `MISSING UI` lines: those are controls the recorder could not find (edit the actions in `shots.json`).
