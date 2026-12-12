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
| `edits.py` | single-edit search on the line as written (one number, one sign, one missing term) |
| `explain.py` | explanation sentence per (type, site) |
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

Order for algebra: whole-line sign, term sign, structural rewrites, dropped term, dropped factor, single-edit search, arithmetic fallbacks, two-slip fallback. Rule injection runs first when no evaluated previous line exists, otherwise algebra against the previous line runs first. Explanations (`diagnosis.explanation`) name the kind of mistake and where it is in general terms ("This line handles the outer function but loses something the chain rule needs from the inside."). They never print the exact piece or the corrected line; the exact piece (`diagnosis.focus`) first appears in hint level 3. A test checks that no explanation template contains the focus.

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
- Two slips in one line are reported as the dominant one (a sign before a number) with confidence 0.4; three or more slips are still `unknown`.
- Simplify "finished" is a heuristic; taste varies.
- Definite integrals, limits, inequalities and systems are not supported.


## Diagnosis in engine 1.1

Everything below is a general test on the written line, nothing refers to problems or exact strings.

| addition | what it does |
| --- | --- |
| single-edit search (`edits.py`) | the student's line is read as an unevaluated tree and compiled once with a parameter for every number, every term of every sum and every sum as a whole. For each parameter we ask whether one change (number replaced, term negated, term inserted) makes the line equal to the previous line (expressions) or keep every earlier root (equations). Sign beats number beats missing term. A missing term whose monomial is still present in the line is read as a wrong coefficient (arithmetic), not a lost term. |
| two slips | if no single edit explains the line, one candidate edit is undone and the search runs again; the dominant slip (sign before number) is reported with confidence 0.4 instead of `unknown`. |
| expansion slips | products of sums multiplied out with one product missing (dropped term) or only first and last multiplied (distribution); `(a+b)/c` written as `a/c + b` (distribution for a numeric `c`, fraction for an expression); `x^m / x^n` written as `x^(m/n)`. |
| derivative arbitration | the rule hypothesis (error injection against the original problem) and the algebra hypothesis (against the previous line) are both computed. A rule slip wins over a generic sign/arithmetic/structural explanation; if the previous line is half evaluated and the new line equals it minus one term, it is a dropped term. New variants: `u e^(u-1)` without the inner derivative, `ln` variants with inner derivative missing. |
| integral variants | constant multiple of the integrand (scale), a term copied without integrating it, sine and cosine swapped. |
| equation value slips | a solution list with one value wrong (sign flip or another number), a repeated value (a root that was changed into its neighbour), `a x = k` turned into `x = k` (one side divided), one term removed from one side, one side scaled by a whole number, one sign or number of an equation changed so that all earlier roots are kept. Lost solutions are only reported when no such one-sided slip explains the line. |
| `parse_solve_line` fix | `2x - 6 = x` is an equation, no longer the solution list `x = 2x - 6`. |

## Hint and explanation text in engine 1.1

Templates live in `hints.py` (three levels per diagnosis site) and `explain.py` (one explanation sentence per site). Lookup falls back from `(type, site)` to `(type, None)` to `unknown`. Level 1 notices, level 2 names the rule, level 3 points at the focus piece (printed in student notation) with a question. Every hint still goes through `spoiler_check`; a leaking one is replaced by the generic hint. 70 hint entries (45 before), 63 explanations; the sites that had no entry before (`arithmetic_slip/num`, `/value`, `fraction_error/div-first`, `sign_error/bracket`, ...) used to fall through to "Redo this step on 3x slowly".

Before and after, 12 examples (hint levels 1 / 2 / 3):

| student line | type | old | new |
| --- | --- | --- | --- |
| `(3x + 1)/((x*(x + 1)))` | arithmetic_slip | Compare this line with the one before it. Which part changed? / Apply one operation at a time and check that each one is allowed. / Redo this step on 3x slowly, writing each small operation on its own line. | The structure of this line looks right, but a number inside it is off. / Redo the arithmetic with plain numbers in this step, one operation at a time. / Recompute the numbers in 3x. Do they match what the line before gives? |
| `3(x + 2) - (2x - 1)` (one term not multiplied) | distribution_error | Look at how you multiplied out the brackets. / When a factor multiplies a sum, it has to multiply every term inside the brackets (distributive law). / In 2(x - 1), what does the outside factor multiply, and how many terms are inside the brackets? | Look at the place where you multiplied out or divided a sum. Was every term treated the same way? / A factor outside a bracket has to multiply every term inside it (distributive law). / In 2(x - 1), which terms does the outside factor have to reach, and did it reach all of them? |
| `-x` | dropped_term | Count the terms: does this line have as many as the line before it? / A term from the previous line has vanished without a reason. Compare the two lines term by term. / Where did 4x^3/(2x) from the previous line go? | Count the terms in this line and in the one before it. Are they all still there? / A term from the previous line has disappeared, and no step removes it. / Look for 4x^3/(2x) from the previous line in your new line. Where did it go? |
| `x^(5/4)` (from `x^5/x^4`) | exponent_rule_error | Check the exponents in this step. / Recall the exponent rules: multiplying powers of the same base does one thing to the exponents, and raising a power to a power does another. / In x^5/x^4, which rule applies, and what does it do to the exponents? | Look at the exponent of the result when you divided these powers. / The exponents of a quotient of powers are not divided by each other. / In x^5/x^4, which operation on the two exponents gives the exponent of the result? |
| `C + cos(x^2)` | integration_error | Differentiate your line in your head. Do you get the original function back? / Check the antiderivative rule you used. The derivative of a correct antiderivative is the integrand. / What is an antiderivative of 2x cos(x^2)? Check it by differentiating. | Check the trig function in your antiderivative. Does its derivative bring back the integrand? / The antiderivatives of sin and cos involve each other, and one of them carries a minus. / Which function has 2x cos(x^2) as its derivative? Is it sin or cos, and with which sign? |
| `cos(3x^2)` | missing_chain_rule | The outer function looks right, but something is missing from this line. What else does the chain rule ask for? / Chain rule: differentiate the outer function, keep the inside as it is, then multiply by the derivative of the inside. / What is the derivative of 3x^2, and where does it belong in your line? | The outer function is differentiated, but something is still missing from this line. / The chain rule asks you to multiply by the derivative of whatever sits inside the function. / Look at 3x^2, the part inside. What is its derivative, and where does it go? |
| `(-2x^3 + x^2 + 1)/(x^2 + 1)^2` | power_rule_error | Look at how you differentiated one of the powers. Does it follow the power rule? / The power rule: bring the exponent down as a factor, then lower the exponent by one. / What is d/dx of x^2, and where does it belong in your line? | Look at the exponents after you differentiated. Did each power change the way it should? / Power rule: the exponent comes down as a factor, and the new exponent is one lower. / In d/dx of x^2, what happens to the exponent in the result? |
| `1/x` (for `x ln(x)`) | product_rule_error | Two functions are multiplied here. Is differentiating each one and multiplying the results enough? / Product rule: the derivative of f times g is f' times g plus f times g'. / In x ln(x), name f and g. What are f' and g', and how many terms should the result have? | Two functions are multiplied here. Is multiplying their derivatives enough? / Product rule: the derivative of a product is f' g + f g', not f' times g'. / In x ln(x), name f and g. How many terms should the derivative have, and what is in each? |
| `d/dx(sin(x))/d/dx(x)` | quotient_rule_error | A fraction of two functions needs a special rule. Which one, and did you follow it exactly? / Quotient rule: (f/g)' = (f' g - f g') / g^2. Check the order in the numerator and the denominator. / In sin(x)/x, which part is f and which is g? Which one comes first in the numerator, and what happens to the denominator? | A fraction of two functions needs a special rule. Does your line follow it? / Quotient rule: (f/g)' = (f' g - f g') / g^2. Check the order in the numerator and the denominator. / In sin(x)/x, which part is f and which is g? What do you get in the numerator and in the denominator? |
| `2x^2 + x` | sign_error | Look at the signs in this line. Did one of them change on the way from the previous line? / Signs flip easily when a minus meets brackets or when a term moves across the equals sign. Re-check each sign. / What happens to the sign of -2x^2/(2x) in this step, and does your new line keep it? | Something went wrong with a sign in this step. Can you spot where? / A minus can flip when it meets a bracket or when a term moves across the equals sign. / Look at -2x^2/(2x). Which sign should it carry after this step, and which one does your line have? |
| `4sec(4x)` | trig_derivative_error | Check the derivative of the trig function in this line. / Recall the derivatives of sin, cos and tan, and watch the signs: one of them carries a minus. / What is the derivative of tan? Compare it with what you wrote. | Check the derivative of the trig function in this line, including any powers. / The derivative of tan and of the reciprocal trig functions involves a different function, sometimes squared. / In tan(4x), what is the derivative of tan? Does a power belong in it? |
| `d/dx(x^2 + 1)` (for `ln(x^2 + 1)`) | exp_log_error | Check the rule you used for the exponential or the logarithm. / d/dx of e^u is e^u times u', and d/dx of ln(u) is u'/u. / What is the derivative of ln(x^2 + 1)? Which rule gives it? | Check the rule you used for the exponential or the logarithm. / The derivative of e^u is e^u times u', and the derivative of ln(u) is u'/u. / What is the derivative of ln(x^2 + 1), and which rule did you use for it? |
