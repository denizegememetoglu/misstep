# Submission checklist

Entrant: Deniz Ege Memetoğlu, master's student at Izmir Institute of Technology (IYTE), Turkey. Solo. Status on 12 December 2026: submitted to the Silicon Valley Buildathon, SLAY HACKS 2026 and GenHacks; ConstructEd 2026 is not submitted. Below is what was pasted where.

## Deadlines (Turkey time, UTC+3)

Devpost shows EST (UTC-5) on these pages. Turkey is 8 hours ahead of EST.

| Order | Hackathon | Deadline (Devpost) | Deadline (Turkey) |
| --- | --- | --- | --- |
| 1 | Silicon Valley Buildathon | Tue 15 Dec 23:45 EST | Wed 16 Dec 07:45 |
| 2 | SLAY HACKS 2026 | Fri 25 Dec 17:00 EST | Sat 26 Dec 01:00 |
| 3 | GenHacks | Sat 26 Dec 17:00 EST | Sun 27 Dec 01:00 |
| 4 | ConstructEd 2026 | Mon 28 Dec 23:45 EST | Tue 29 Dec 07:45 |

Aim to submit at least 12 hours before each deadline, which means the evening before in Turkey. Watch two things on the pages themselves:

- The SLAY HACKS rules text still says "development begins November 7, submit by December 7" while the page header says Dec 25. Check the live Devpost page and use the later date only if it is shown there.
- The ConstructEd rules text says 11:45 PM Central Time, the header says EST. Using EST (earlier) is the safe choice.

## Before any submission

- [x] Live site works from a clean browser profile: https://denizegememetoglu.github.io/misstep/
- [x] Public GitHub repo with README, LICENSE and run instructions: https://github.com/denizegememetoglu/misstep
- [x] `docs/assets/screenshot.png` exists (README links it) and the gallery screenshots are exported (`docs/assets/gallery/`)
- [x] Demo video (2:42) uploaded to Vimeo with embedding on: https://vimeo.com/1254739434, linked in all four write-ups
- [x] Every `{{...}}` placeholder replaced from `eval/results/summary.json`: `grep -rn "{{" README.md docs/writeups`
- [x] Reread the AI-disclosure paragraph in each write-up. It must stay in the final text

## Common assets

| Asset | File | Use |
| --- | --- | --- |
| Cover / banner | `docs/assets/cover.png` (1200x630) | social image, README |
| Thumbnail (3:2) | `docs/assets/thumbnail.png` (1500x1000) | Devpost project thumbnail (Devpost wants 3:2) |
| Architecture diagram | `docs/assets/architecture.png` | gallery image, write-up |
| Screenshots | `docs/assets/screenshot.png` + 3 to 5 more | gallery |
| Eval charts | `eval/results/*.png` | gallery |
| Video | URL from YouTube/Vimeo | video field |

Suggested gallery order: UI with red pen on a wrong line, hint panel, all-green result, lost-solution example, evaluation chart, architecture diagram.

## 1. Silicon Valley Buildathon

URL: https://silicon-valley-buildathon.devpost.com/ | Source file: `docs/writeups/silicon-valley-buildathon.md`

| Devpost field | Paste | From |
| --- | --- | --- |
| Project name | Misstep | |
| Tagline | the Tagline section | write-up, "Tagline" |
| Category | any category (open); pick the closest education or developer option if a list appears | |
| About the project | Inspiration through What's next, including "Follow the demo" and "What I tested" | write-up body |
| Built with | tags from the "Built with" section | write-up |
| Try it out links | live site, GitHub repo | |
| Video demo link | YouTube/Vimeo URL | video |
| Image gallery | cover, screenshots, architecture, eval chart | assets |
| Team | solo; contribution statement is in "Credits and contributions" | write-up |
| Reused tools and assets | SymPy, Pyodide, React, Vite, KaTeX; fonts used in the cover image | "Credits" |
| Eligibility | student: yes (IYTE master's); country: Turkey | |
| Judging fit | execution (working demo), originality (symbolic verifier), value to users, demo and iteration (fill `{{ITERATION_NOTES}}` with real before/after) | |

## 2. SLAY HACKS 2026

URL: https://slayy-hacks.devpost.com/ | Source file: `docs/writeups/slay-hacks.md`

| Devpost field | Paste | From |
| --- | --- | --- |
| 1. Project name and overview | Misstep + tagline + elevator pitch | write-up |
| 2. Problem and solution | "Problem and solution" section | write-up |
| 3. AI implementation | "AI implementation" section (SymPy engine, optional LLM, spoiler guard) | write-up |
| 4. Working demo link | live site; access note: "no sign-up, works in any modern browser, AI chat is optional and needs your own key" | |
| 5. Screenshots | gallery images | assets |
| 6. Source code | GitHub repo URL, README has setup | |
| 7. Demo video (2 to 4 min) | video URL | video |
| Built with | tags | write-up |
| Team | solo | |
| Eligibility | student: yes; country: Turkey | |
| Judging fit | innovation and originality 25, technical implementation 25, real-world impact 20, AI integration and responsible use 15, user experience and presentation 15 | |

SLAY HACKS is an AI event: make clear in the first lines that the AI part is the optional LLM tutor plus the SymPy-guarded design, and that the core decision-making is symbolic.

## 3. GenHacks

URL: https://genhacks-open.devpost.com/ | Source file: `docs/writeups/genhacks.md`

| Devpost field | Paste | From |
| --- | --- | --- |
| Project name | Misstep | |
| Track | AI, Agentic Systems, Cybersecurity, and Dev Tools | |
| Tagline | write-up "Tagline" | |
| Project page (what it does, how built, tools) | write-up body | |
| Built with | tags | |
| Demo video | YouTube or Vimeo, 3 minutes or less, embedding on | video |
| Code link | public GitHub repo | |
| Team | solo, add yourself on Devpost | |
| Eligibility | student age 13+: yes; country: Turkey is allowed | |
| Tools and AI disclosure | must be listed in the project description; included | write-up "Disclosure" |
| Started after the hackathon began | repo created 12 Dec 2026, which is after 1 Nov; state it | write-up |

Late submissions are not judged; the 3-minute video cap is strict.

## 4. ConstructEd 2026

URL: https://constructed-2026.devpost.com/ | Source file: `docs/writeups/constructed.md`

| Devpost field | Paste | From |
| --- | --- | --- |
| Project name | Misstep | |
| Tagline | write-up "Tagline" | |
| Project write-up (the only required item) | the whole write-up; it covers the educational problem, inspiration, solution, process, challenges, future plans, evaluation and the pilot plan | write-up |
| Suggested track | App/Software Development, with ML/AI workflow elements | |
| Thematic track | Understand and Diagnose | |
| GitHub repository | public repo URL | |
| Prototype link | live site | |
| Demonstration video | video URL (no length limit) | video |
| Built with | tags | |
| Team | solo | |
| Eligibility | student: yes; country: Turkey | |

Judging weights to keep in view: clarity and significance of the educational problem 30, creativity 25, quality of prototype 25, depth of evaluation and planning 20. Before submitting, fill the metric table and make sure the pilot section still says plainly that the pilot has not been run.

## After submitting

- [ ] Open each project page in a private window and check the video plays, the live link loads and the images show
- [ ] Save the confirmation email or project URL for each submission
- [ ] Do not edit a submission after its deadline
