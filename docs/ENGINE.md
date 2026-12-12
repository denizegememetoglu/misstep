# Misstep engine

Pure Python (stdlib + SymPy + mpmath), runs unchanged in CPython 3.12 and Pyodide 314.0.8 (SymPy 1.14.0).
Public API: `engine/misstep_engine/api.py`, shapes in `docs/CONTRACT.md`. The API never raises.

## Modules

| file | role |
| --- | --- |
| `parse.py` | canonical student-notation parser |
| `numeric.py` | sample points, mpmath evaluation, vector helpers, `equal()` |
| `forms.py` | expanded / factored / simplified form checks |
| `problem.py` | problem loading, "is the last line a finished answer" |
| `equations.py` | solution lists (`x = 2 or x = -3`, `±`, `no solution`), real solution sets |
| `diagnose.py` | error injection (derivative, integral) and algebra hypotheses |
| `hints.py`, `spoiler.py`, `printer.py` | hints, spoiler guard, student-notation printer |
| `check.py` | step loop and result assembly |

## Input conventions added by the engine (parse.py)

- Names are split before parsing, longest match first: `6xcos(3x^2)` is `6 x cos(3x^2)`, `xsinx` is `x sin(x)`, `2sinxcosx` is `2 sin(x) cos(x)`, `arcsinx` is `asin(x)`, `lnx`, `sqrtx`, `expx`. Upper case function names are accepted.
- A function name without brackets takes the number/variable/power run right after it and stops at `+`, `-`, `*`, `/` or the next function: `sin2x` and `sin 2x` are `sin(2x)`, `sin3x^2` is `sin(3x^2)` (so `sinx^2` is `sin(x^2)`; write `sin^2 x` or `sin(x)^2` for the square), `sin x cos x` is `sin(x) cos(x)`, `ln x^2` is `ln(x^2)`.
- Unknown words are rejected instead of multiplied letter by letter: `I don't recognize 'wrong'. Use x as the variable.`; a single foreign letter gives `This problem only uses the variable x, not 'y'.`
- `|u|` is `abs(u)` (`3ln|x|`); in integral problems a lowercase `c` is the constant.
- Line prefixes are stripped (check.py): a leading `=`, labels such as `f'(x) =`, `y' =`, `dy/dx =`, `F(x) =`, `∫...dx =`, and a left side that restates the problem (`d/dx(sin(3x^2)) =` for derivatives, the problem expression for simplify/expand/factor). Any other equation inside a non-solve line is an input error.
- Solution lines: `x = 2 or x = -3`, `x = 2, 3`, `x = ±3`, `no solution`, and zero-product lines such as `x - 1 = 0 or x + 2 = 0`. Final roots with an unsimplified radical or reducible fraction (`(4 ± √12)/2`) are `incomplete`; reducible integer coefficients in a correct integral (`6x^3/3`) give the note `simplify_coefficients`.

## Checking per type

- simplify / expand / factor: every line must equal the problem expression. Last line must be in the asked form, otherwise `incomplete`. Expanded: no product or power of a sum, like terms combined. Factored: every base irreducible over the rationals, no content left inside brackets, factor multiset equal to `sympy.factor`. Simplified: not more complex than the input, no obvious like terms or cancellation, within 1.5x the best of cancel/trigsimp/factor (lenient on taste).
- derivative: leading lines equal to the expression or `d/dx(expr)` are `restatement`. Every other line must equal `diff(expr)` after `doit()`, so unevaluated pieces are fine. A bare restatement as the final line is checked as an answer (it is wrong). Final line with a `d/dx` left is `incomplete`.
- integral: each line is a candidate antiderivative, valid if its derivative equals the integrand (`C` is a constant). A line equal to the integrand is invalid. Missing `+ C` on the last line gives the note `missing_constant`, status stays `correct`.
- solve: each line is an equation or a solution list. Real solution sets (`solveset` over the reals, poles excluded) are compared with the original equation's. Equation lines that are a constant multiple of the original skip solving. Lost roots: `lost_solution`. A listed value that is not a solution: `extraneous_solution`. Anything else: `invalid_equation_step`, refined to sign/dropped/arithmetic/distribution slips when one algebra slip explains it. Design choice: an intermediate equation line that only gains roots (squaring, clearing denominators) is accepted with the note `check_roots`; only a solution list can be flagged extraneous. Last line must be a solution list (or `no solution`), else `incomplete`. Solving is only attempted for polynomial, rational, radical and simple transcendental equations (arguments linear in x, no mixing with polynomial parts); otherwise the line is accepted with an `unverified` note.

Blank lines are ignored (`not_checked`). Lines after the first error are `not_checked`. A line like `f'(x) = 2x` or `= 2x` is read as its right side.

## Equivalence

`numeric.equal`: deterministic sample points (24 candidates across several ranges, positive-biased when log/sqrt/fractional powers occur), evaluated with mpmath, complex or non-finite points skipped, at least 4 usable points, relative tolerance 1e-7. A clear counterexample on fewer points still returns "different". If too few points are usable, bounded symbolic fallbacks (expand, cancel, trigsimp, simplify on small expressions). `simplify` is never run on big expressions. Unevaluated derivatives are evaluated with a real variable so `abs` works.

## Diagnosis heuristics

| type | test |
| --- | --- |
| power_rule_error, missing_chain_rule, product_rule_error, quotient_rule_error, trig_derivative_error, exp_log_error | error injection: a small differentiator returns the correct derivative plus every variant with exactly one slip (exponent kept, coefficient dropped, inner derivative missing, f'g', one product term, swapped or unsquared quotient, wrong trig sign, e^u without u', ln' variants); the line is matched numerically against the variants |
| integration_error | same for antiderivatives, compared up to a constant (no division by n+1, missing 1/a, sign of sin/cos, constant not integrated); fallback: differentiate the line and apply the algebra tests to the integrand |
| sign_error | whole line negated, or one additive term negated (difference equals minus twice the term) |
| dropped_term | difference equals minus one term, or a factor missing |
| distribution_error | factor distributed to one term only, `(a+b)^n` as `a^n+b^n` |
| exponent_rule_error | `x^a x^b` as `x^(ab)`, `(x^a)^b` as `x^(a+b)`, `x^a + x^b` as `x^(a+b)` |
| fraction_error | `a/b + c/d` as `(a+c)/(b+d)`, cancelling a term across a sum |
| arithmetic_slip | difference is a nonzero constant, one coefficient off, or a constant factor off |
| equation types | solution-set comparison, see above |
| unknown | nothing matched |

Order for algebra: whole-line sign, structural rewrites, term sign, dropped term, arithmetic. Rule injection runs first when no evaluated previous line exists, otherwise algebra against the previous line runs first. Explanations name the rule and the place and never print the corrected expression.

## Hint policy

Three levels per diagnosis site (nudge, name the rule, point at the exact piece with a question). Also hints for `incomplete` (what is unfinished) and `unparseable` (input examples). Hints never contain the corrected line or the final answer. Every hint goes through `spoiler_check`; a leaking template is replaced by a generic hint.

## Spoiler guard

`spoiler_check(problem, text)` extracts candidates from backticks, `$...$` and runs of math-looking tokens (with `or`/`and` joiners), parses them and flags: derivative equal to the full derivative, an antiderivative of the integrand, a finished-form expression equal to the answer (not the problem's own form), a solution list equal to the full solution set. Fragments such as `6x` or `x = 2` for a two-root problem are not spoilers.

## Performance

CPython warm: typically 10 to 120 ms per check, up to about 400 ms for radical equations. Pyodide 314.0.8 (Python 3.14.2) loads SymPy 1.14.0 and gives identical results to CPython on all tested cases; warm checks 20 to 70 ms (up to about 1.3 s for a radical solve on a loaded laptop), first check about 0.9 s, cold start 22 to 27 s (engine import about 13 s, mostly SymPy).

## Known limitations

- Trig equations with infinitely many solutions are not compared; such lines are accepted with an `unverified` note.
- Numeric equivalence can in principle accept expressions that agree at all samples but differ elsewhere (pathological only). Branch-cut differences (`ln(x^2)` vs `2 ln(x)`) are decided on the real points where both sides are defined.
- Integration by substitution or by parts is checked (derivative test) but has no rule-level diagnosis; it falls back to algebra tests or `unknown`.
- Two slips in one line are reported as `unknown`.
- Simplify "finished" is a heuristic; taste varies.
- Definite integrals, limits, inequalities and systems are not supported.
