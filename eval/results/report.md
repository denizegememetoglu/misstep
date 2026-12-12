# Misstep benchmark report

Engine version `1.0.0` (SymPy 1.14.0); seed 20261212.

Two case sets are reported separately: **synthetic** (seeded by mutation operators, large, labels by construction) and **hand-written** (realistic student attempts written by hand, smaller, labels verified with SymPy). Headline claims should lean on the hand-written set for realism and on the synthetic set for breadth.

## Synthetic seeded-error benchmark

654 cases: 564 error, 49 correct, 41 incomplete.

| Metric | Misstep | Final-answer-only baseline |
|---|---|---|
| Wrong solutions detected | 100.0% | 100.0% |
| First wrong line located exactly | 100.0% | 80.0% |
| Mistake type named correctly | 60.5% | 0% (cannot diagnose) |
| Type correct given the line was found | 60.5% | n/a |
| Line and type both correct | 60.5% | 0% |
| False alarms on correct solutions | 2.0% | 0.0% |
| Unfinished answers recognised as incomplete | 100.0% | 0.0% |
| Hints that leak the answer (spoiler rate) | 0.00% (0 of 1734 hints) | n/a |
| Cases with a line the parser could not read | 0 | n/a |
| Engine exceptions | 0 | n/a |

### What diagnosis adds

With diagnosis switched off Misstep keeps the same localization (100.0%) but every case would read `unknown` (0% type accuracy). Always guessing the most frequent type (`invalid_equation_step`) scores 14.4%, the chance-level reference for the diagnosis row. The final-answer-only baseline cannot localize: it points at the last line, which is right only when the mistake is on the last line (100.0% of truncated cases, 0.0% of cases where the student kept going from the wrong line).

### Breakdowns (error cases)

**By topic**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| algebra | 159 | 100.0% | 62.3% |
| derivatives | 143 | 100.0% | 76.9% |
| equations | 183 | 100.0% | 41.5% |
| integrals | 79 | 100.0% | 70.9% |

**By solution style**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| continued | 113 | 100.0% | 53.1% |
| truncated | 451 | 100.0% | 62.3% |

**By position of the mistake**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| first line | 269 | 100.0% | 62.1% |
| later line | 295 | 100.0% | 59.0% |

### Per-type precision and recall

| Type | Support | Predicted | Precision | Recall | F1 |
|---|---|---|---|---|---|
| sign_error | 80 | 48 | 83.3% | 50.0% | 62.5 |
| arithmetic_slip | 80 | 73 | 54.8% | 50.0% | 52.3 |
| distribution_error | 27 | 17 | 64.7% | 40.7% | 50.0 |
| exponent_rule_error | 7 | 3 | 100.0% | 42.9% | 60.0 |
| fraction_error | 13 | 3 | 100.0% | 23.1% | 37.5 |
| dropped_term | 80 | 77 | 46.8% | 45.0% | 45.9 |
| power_rule_error | 42 | 36 | 100.0% | 85.7% | 92.3 |
| missing_chain_rule | 11 | 8 | 100.0% | 72.7% | 84.2 |
| product_rule_error | 15 | 26 | 57.7% | 100.0% | 73.2 |
| quotient_rule_error | 21 | 20 | 100.0% | 95.2% | 97.6 |
| trig_derivative_error | 18 | 14 | 100.0% | 77.8% | 87.5 |
| exp_log_error | 16 | 8 | 100.0% | 50.0% | 66.7 |
| integration_error | 61 | 72 | 77.8% | 91.8% | 84.2 |
| invalid_equation_step | 81 | 86 | 45.3% | 48.1% | 46.7 |
| lost_solution | 11 | 27 | 40.7% | 100.0% | 57.9 |
| extraneous_solution | 1 | 1 | 100.0% | 100.0% | 100.0 |

Precision counts predictions of a type over all error cases of this set; n/a means the type was never predicted or has no support.

### Diagnosis by mutation operator

| Operator | Label | n | Type correct |
|---|---|---|---|
| add_tops_and_bottoms | fraction_error | 9 | 33.3% |
| arithmetic_slip | arithmetic_slip | 80 | 50.0% |
| binomial_square_split | exponent_rule_error | 1 | 0.0% |
| derivative_exp_log | exp_log_error | 16 | 50.0% |
| derivative_missing_chain_rule | missing_chain_rule | 11 | 72.7% |
| derivative_power_rule | power_rule_error | 42 | 85.7% |
| derivative_product_rule | product_rule_error | 15 | 100.0% |
| derivative_quotient_rule | quotient_rule_error | 21 | 95.2% |
| derivative_trig_derivative | trig_derivative_error | 18 | 77.8% |
| distribute_first_only | distribution_error | 21 | 52.4% |
| divide_by_x | lost_solution | 11 | 100.0% |
| divide_first_term_only | fraction_error | 4 | 0.0% |
| divide_one_side | invalid_equation_step | 6 | 100.0% |
| drop_term | dropped_term | 80 | 45.0% |
| exponent_rule | exponent_rule_error | 6 | 50.0% |
| foil_skip_cross | distribution_error | 6 | 0.0% |
| integrate_differentiated | integration_error | 12 | 100.0% |
| integrate_divide_old_exponent | integration_error | 6 | 100.0% |
| integrate_forgot_divide | integration_error | 10 | 100.0% |
| integrate_ln_wrong | integration_error | 2 | 0.0% |
| integrate_scale_slip | integration_error | 25 | 100.0% |
| integrate_trig_sign | integration_error | 3 | 100.0% |
| integrate_trig_swap | integration_error | 3 | 0.0% |
| keep_extraneous_root | extraneous_solution | 1 | 100.0% |
| move_term_keep_sign | sign_error | 11 | 72.7% |
| multiply_one_side | invalid_equation_step | 8 | 75.0% |
| remove_term_one_side | invalid_equation_step | 67 | 40.3% |
| sign_flip | sign_error | 69 | 46.4% |

### Confusion matrix (rows: true type, columns: predicted)

| true \ predicted | sign_error | arithmetic_slip | distribution_error | exponent_rule_error | fraction_error | dropped_term | power_rule_error | missing_chain_rule | product_rule_error | quotient_rule_error | trig_derivative_error | exp_log_error | integration_error | invalid_equation_step | lost_solution | extraneous_solution | unknown |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sign_error | 40 | 9 | 5 |  |  |  |  |  |  |  |  |  |  | 11 | 6 |  | 9 |
| arithmetic_slip |  | 40 |  |  |  | 3 |  |  |  |  |  |  |  | 22 | 2 |  | 13 |
| distribution_error |  |  | 11 |  |  | 6 |  |  |  |  |  |  |  | 10 |  |  |  |
| exponent_rule_error |  |  | 1 | 3 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |
| fraction_error |  | 2 |  |  | 3 |  |  |  |  |  |  |  |  | 4 |  |  | 4 |
| dropped_term | 2 | 9 |  |  |  | 36 |  |  | 11 |  |  |  | 16 |  |  |  | 6 |
| power_rule_error | 1 | 4 |  |  |  | 1 | 36 |  |  |  |  |  |  |  |  |  |  |
| missing_chain_rule |  | 3 |  |  |  |  |  | 8 |  |  |  |  |  |  |  |  |  |
| product_rule_error |  |  |  |  |  |  |  |  | 15 |  |  |  |  |  |  |  |  |
| quotient_rule_error | 1 |  |  |  |  |  |  |  |  | 20 |  |  |  |  |  |  |  |
| trig_derivative_error | 4 |  |  |  |  |  |  |  |  |  | 14 |  |  |  |  |  |  |
| exp_log_error |  | 2 |  |  |  | 1 |  |  |  |  |  | 8 |  |  |  |  | 5 |
| integration_error |  |  |  |  |  |  |  |  |  |  |  |  | 56 |  |  |  | 5 |
| invalid_equation_step |  | 4 |  |  |  | 30 |  |  |  |  |  |  |  | 39 | 8 |  |  |
| lost_solution |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 11 |  |  |
| extraneous_solution |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |

`none` means the engine returned no diagnosis.

Most frequent confusions (true -> predicted): `invalid_equation_step` -> `dropped_term` (30); `arithmetic_slip` -> `invalid_equation_step` (22); `dropped_term` -> `integration_error` (16); `arithmetic_slip` -> `unknown` (13); `sign_error` -> `invalid_equation_step` (11); `dropped_term` -> `product_rule_error` (11).

Correct solutions the engine did not accept: case-0058 (alg-simplify-04).

### Examples of failures

**Right line, wrong diagnosis** (`case-0245`, problem `eq-linear-04`, operator `distribute_first_only`)

```
  0: 2(2x - 1) = 3x + 6
  1: 4x - 1 = 3x + 6
  2: x = 7
```
- ground truth: first error at line 1, type `distribution_error`
- engine said: status `incorrect`, first error at 1, type `invalid_equation_step`, hint: "Compare the solutions of this equation with the one before it. Did the step keep them the same?"

**False alarm or missed unfinished answer** (`case-0058`, problem `alg-simplify-04`, operator `None`)

```
  0: (x+1)/(x(x+1)) + x/(x(x+1))
  1: (2x+1)/(x(x+1))
```
- ground truth: first error at line None, type `None`
- engine said: status `incomplete`, first error at None, type `None`, hint: "Correct so far, but this can be simplified further."

## Latency

Wall-clock time of one `check_solution` call in native CPython (not Pyodide), over 654 calls: p50 33.8 ms, p95 97.9 ms, max 385.7 ms. The contract budget is 1500 ms per check in Pyodide, which is several times slower than native, so treat these as a lower bound.

## Charts

![localization](localization.png)

![per type](per_type.png)

![latency](latency.png)

![confusion](confusion.png)

## Threats to validity and honest caveats

- **Synthetic errors are not student errors.** Mutation operators produce clean, single-site slips. Real students make messier mistakes (several slips at once, nonstandard notation), so synthetic accuracy is an upper-bound style estimate; compare it with the hand-written set.
- **Same author for bank, mutations, hand-written cases and engine.** There is no independent annotator. Operator rules and engine heuristics may share blind spots, so agreement can be inflated.
- **Label ambiguity.** The same wrong line can come from different slips. Removing a term from one side of an equation is labelled `invalid_equation_step` here (an operation applied to one side only) but a diagnoser can defensibly call it `dropped_term`; likewise `x = 4 or x = -3` for `x^2 = 9` can be read as an arithmetic slip or an unbalanced step. The per-operator table shows where labels are most contestable. Sign flips are only seeded in algebra and equation lines because inside a derivative they are trig or exponent slips.
- **Small support for some types.** `lost_solution` and `extraneous_solution` come from three bank problems in total, so their per-type numbers have wide uncertainty and should not be read as precise.
- **Localization is easier than it looks.** Every case has exactly one seeded mistake and every earlier line is correct, so a perfect localizer is possible; multi-mistake solutions are not covered.
- **Latency** is measured on one laptop in native CPython, not in Pyodide in a browser.
- **Spoiler check** uses the engine's own `spoiler_check`; it measures leakage as the engine defines it, not as a human would judge it.
