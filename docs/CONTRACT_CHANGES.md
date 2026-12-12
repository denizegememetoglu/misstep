# Contract changes requested by the engine

No breaking changes. Informational additions:

- `notes[].type` values emitted: `missing_constant`, `check_roots` (intermediate equation line gained roots, check at the end), `unverified` (line could not be verified, e.g. trig equations), `internal_error`, `bad_problem`.
- A step is `restatement` for every problem type when a leading line has exactly the problem's written form; for derivatives also `d/dx(expr)`.
- `diagnosis.type` for a derivative where the student wrote the problem itself as the final answer is evaluated as a normal wrong answer.
