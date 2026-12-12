# Held-out evaluation report

Engine: `misstep-engine` version `1.1.0`, sympy `1.14.0`. Cases: 379 (151 on bank problems, 228 on new problems). Wall time 13.1 s with 2 workers.

Definitions: detection = wrong attempt gets final_status `incorrect`; locate = detected and first_error_index equals the label; diagnosis exact / +alt are over all wrong attempts (a miss anywhere before counts as a miss); false alarm = correct attempt not reported `correct`; incomplete = incomplete attempt reported `incomplete`; spoiler = `api.spoiler_check` flags a returned hint (level 1 and level 3 hints).

### Overall and bank vs new

| group | n | detect% | locate% | diag exact% | diag +alt% | false alarm% | incomplete% | unparse | spoiler L1% | spoiler L3% | p50 ms | p95 ms | max ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ALL | 379 | 100.0 | 100.0 | 70.4 | 82.9 | 0.0 | 96.5 | 0 | 0.0 | 0.0 | 27.0 | 84.7 | 384.0 |
| bank | 151 | 100.0 | 100.0 | 69.8 | 84.9 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 29.7 | 106.8 | 384.0 |
| new | 228 | 100.0 | 100.0 | 70.8 | 81.4 | 0.0 | 95.2 | 0 | 0.0 | 0.0 | 25.5 | 73.8 | 181.9 |

### By problem type

| group | n | detect% | locate% | diag exact% | diag +alt% | false alarm% | incomplete% | unparse | spoiler L1% | spoiler L3% | p50 ms | p95 ms | max ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| simplify | 47 | 100.0 | 100.0 | 66.7 | 70.8 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 32.1 | 172.8 | 384.0 |
| expand | 41 | 100.0 | 100.0 | 57.1 | 76.2 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 19.2 | 55.4 | 66.4 |
| factor | 45 | 100.0 | 100.0 | 68.4 | 89.5 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 21.4 | 37.4 | 54.5 |
| solve | 93 | 100.0 | 100.0 | 84.4 | 91.1 | 0.0 | 88.9 | 0 | 0.0 | 0.0 | 32.7 | 94.4 | 149.0 |
| derivative | 102 | 100.0 | 100.0 | 75.0 | 86.7 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 28.3 | 65.7 | 181.9 |
| integral | 51 | 100.0 | 100.0 | 53.3 | 73.3 | 0.0 | None | 0 | 0.0 | 0.0 | 25.5 | 84.7 | 106.8 |

### By source and type

| group | n | detect% | locate% | diag exact% | diag +alt% | false alarm% | incomplete% | unparse | spoiler L1% | spoiler L3% | p50 ms | p95 ms | max ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| bank/simplify | 19 | 100.0 | 100.0 | 72.7 | 72.7 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 33.1 | 384.0 | 384.0 |
| bank/expand | 16 | 100.0 | 100.0 | 44.4 | 66.7 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 19.3 | 66.4 | 66.4 |
| bank/factor | 17 | 100.0 | 100.0 | 57.1 | 85.7 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 21.4 | 32.1 | 32.1 |
| bank/solve | 37 | 100.0 | 100.0 | 84.2 | 94.7 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 42.2 | 145.3 | 149.0 |
| bank/derivative | 42 | 100.0 | 100.0 | 75.0 | 92.9 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 30.4 | 77.3 | 114.0 |
| bank/integral | 20 | 100.0 | 100.0 | 58.3 | 75.0 | 0.0 | None | 0 | 0.0 | 0.0 | 30.8 | 106.8 | 106.8 |
| new/simplify | 28 | 100.0 | 100.0 | 61.5 | 69.2 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 32.1 | 124.6 | 172.8 |
| new/expand | 25 | 100.0 | 100.0 | 66.7 | 83.3 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 19.1 | 55.4 | 57.4 |
| new/factor | 28 | 100.0 | 100.0 | 75.0 | 91.7 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 21.5 | 37.5 | 54.5 |
| new/solve | 56 | 100.0 | 100.0 | 84.6 | 88.5 | 0.0 | 83.3 | 0 | 0.0 | 0.0 | 31.9 | 76.6 | 119.3 |
| new/derivative | 60 | 100.0 | 100.0 | 75.0 | 81.2 | 0.0 | 100.0 | 0 | 0.0 | 0.0 | 26.5 | 65.7 | 181.9 |
| new/integral | 31 | 100.0 | 100.0 | 50.0 | 72.2 | 0.0 | None | 0 | 0.0 | 0.0 | 21.7 | 74.2 | 75.4 |

Conditional rates (overall): locate given detected 100.0%, diagnosis exact given localized 70.4%, with alt 82.9%. Engine exceptions: 0.

Per-case results are in `cases.jsonl` (same directory).
