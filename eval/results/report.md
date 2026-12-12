# Misstep benchmark report

Engine version `1.0.0` (SymPy 1.14.0); seed 20261212.

Two case sets are reported separately: **synthetic** (seeded by mutation operators, large, labels by construction) and **hand-written** (realistic student attempts written by hand, smaller, labels verified with SymPy). Headline claims should lean on the hand-written set for realism and on the synthetic set for breadth.

## Synthetic seeded-error benchmark

654 cases: 564 error, 49 correct, 41 incomplete.

| Metric | Misstep | Final-answer-only baseline |
|---|---|---|
| Wrong solutions detected | 100.0% | 100.0% |
| First wrong line located exactly | 100.0% | 80.0% |
| Mistake type named correctly | 70.9% | 0% (cannot diagnose) |
| Type correct given the line was found | 70.9% | n/a |
| Line and type both correct | 70.9% | 0% |
| False alarms on correct solutions | 0.0% | 0.0% |
| Unfinished answers recognised as incomplete | 100.0% | 0.0% |
| Hints that leak the answer (spoiler rate) | 0.00% (0 of 1733 hints) | n/a |
| Cases with a line the parser could not read | 0 | n/a |
| Engine exceptions | 0 | n/a |

### What diagnosis adds

With diagnosis switched off Misstep keeps the same localization (100.0%) but every case would read `unknown` (0% type accuracy). Always guessing the most frequent type (`invalid_equation_step`) scores 14.4%, the chance-level reference for the diagnosis row. The final-answer-only baseline cannot localize: it points at the last line, which is right only when the mistake is on the last line (100.0% of truncated cases, 0.0% of cases where the student kept going from the wrong line).

### Breakdowns (error cases)

**By topic**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| algebra | 159 | 100.0% | 68.6% |
| derivatives | 143 | 100.0% | 76.2% |
| equations | 183 | 100.0% | 67.8% |
| integrals | 79 | 100.0% | 73.4% |

**By solution style**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| continued | 113 | 100.0% | 76.1% |
| truncated | 451 | 100.0% | 69.6% |

**By position of the mistake**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| first line | 269 | 100.0% | 76.6% |
| later line | 295 | 100.0% | 65.8% |

### Per-type precision and recall

| Type | Support | Predicted | Precision | Recall | F1 |
|---|---|---|---|---|---|
| sign_error | 80 | 73 | 83.6% | 76.2% | 79.7 |
| arithmetic_slip | 80 | 92 | 51.1% | 58.8% | 54.7 |
| distribution_error | 27 | 17 | 94.1% | 59.3% | 72.7 |
| exponent_rule_error | 7 | 4 | 75.0% | 42.9% | 54.5 |
| fraction_error | 13 | 7 | 100.0% | 53.8% | 70.0 |
| dropped_term | 80 | 68 | 80.9% | 68.8% | 74.3 |
| power_rule_error | 42 | 36 | 100.0% | 85.7% | 92.3 |
| missing_chain_rule | 11 | 8 | 100.0% | 72.7% | 84.2 |
| product_rule_error | 15 | 26 | 57.7% | 100.0% | 73.2 |
| quotient_rule_error | 21 | 20 | 100.0% | 95.2% | 97.6 |
| trig_derivative_error | 18 | 14 | 100.0% | 77.8% | 87.5 |
| exp_log_error | 16 | 7 | 100.0% | 43.8% | 60.9 |
| integration_error | 61 | 42 | 100.0% | 68.9% | 81.6 |
| invalid_equation_step | 81 | 84 | 67.9% | 70.4% | 69.1 |
| lost_solution | 11 | 26 | 42.3% | 100.0% | 59.5 |
| extraneous_solution | 1 | 1 | 100.0% | 100.0% | 100.0 |

Precision counts predictions of a type over all error cases of this set; n/a means the type was never predicted or has no support.

### Diagnosis by mutation operator

| Operator | Label | n | Type correct |
|---|---|---|---|
| add_tops_and_bottoms | fraction_error | 9 | 77.8% |
| arithmetic_slip | arithmetic_slip | 80 | 58.8% |
| binomial_square_split | exponent_rule_error | 1 | 0.0% |
| derivative_exp_log | exp_log_error | 16 | 43.8% |
| derivative_missing_chain_rule | missing_chain_rule | 11 | 72.7% |
| derivative_power_rule | power_rule_error | 42 | 85.7% |
| derivative_product_rule | product_rule_error | 15 | 100.0% |
| derivative_quotient_rule | quotient_rule_error | 21 | 95.2% |
| derivative_trig_derivative | trig_derivative_error | 18 | 77.8% |
| distribute_first_only | distribution_error | 21 | 76.2% |
| divide_by_x | lost_solution | 11 | 100.0% |
| divide_first_term_only | fraction_error | 4 | 0.0% |
| divide_one_side | invalid_equation_step | 6 | 0.0% |
| drop_term | dropped_term | 80 | 68.8% |
| exponent_rule | exponent_rule_error | 6 | 50.0% |
| foil_skip_cross | distribution_error | 6 | 0.0% |
| integrate_differentiated | integration_error | 12 | 83.3% |
| integrate_divide_old_exponent | integration_error | 6 | 100.0% |
| integrate_forgot_divide | integration_error | 10 | 100.0% |
| integrate_ln_wrong | integration_error | 2 | 0.0% |
| integrate_scale_slip | integration_error | 25 | 56.0% |
| integrate_trig_sign | integration_error | 3 | 66.7% |
| integrate_trig_swap | integration_error | 3 | 0.0% |
| keep_extraneous_root | extraneous_solution | 1 | 100.0% |
| move_term_keep_sign | sign_error | 11 | 100.0% |
| multiply_one_side | invalid_equation_step | 8 | 50.0% |
| remove_term_one_side | invalid_equation_step | 67 | 79.1% |
| sign_flip | sign_error | 69 | 72.5% |

### Confusion matrix (rows: true type, columns: predicted)

| true \ predicted | sign_error | arithmetic_slip | distribution_error | exponent_rule_error | fraction_error | dropped_term | power_rule_error | missing_chain_rule | product_rule_error | quotient_rule_error | trig_derivative_error | exp_log_error | integration_error | invalid_equation_step | lost_solution | extraneous_solution | unknown |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sign_error | 61 | 7 |  |  |  |  |  |  |  |  |  |  |  | 4 | 5 |  | 3 |
| arithmetic_slip |  | 47 |  |  |  | 3 |  |  |  |  |  |  |  | 15 | 2 |  | 13 |
| distribution_error | 1 |  | 16 |  |  | 2 |  |  |  |  |  |  |  | 8 |  |  |  |
| exponent_rule_error |  |  | 1 | 3 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |
| fraction_error |  | 2 |  |  | 7 |  |  |  |  |  |  |  |  |  |  |  | 4 |
| dropped_term | 2 | 6 |  |  |  | 55 |  |  | 11 |  |  |  |  |  |  |  | 6 |
| power_rule_error | 1 | 4 |  |  |  | 1 | 36 |  |  |  |  |  |  |  |  |  |  |
| missing_chain_rule |  | 3 |  |  |  |  |  | 8 |  |  |  |  |  |  |  |  |  |
| product_rule_error |  |  |  |  |  |  |  |  | 15 |  |  |  |  |  |  |  |  |
| quotient_rule_error | 1 |  |  |  |  |  |  |  |  | 20 |  |  |  |  |  |  |  |
| trig_derivative_error | 4 |  |  |  |  |  |  |  |  |  | 14 |  |  |  |  |  |  |
| exp_log_error |  | 2 |  | 1 |  | 1 |  |  |  |  |  | 7 |  |  |  |  | 5 |
| integration_error | 1 | 11 |  |  |  | 2 |  |  |  |  |  |  | 42 |  |  |  | 5 |
| invalid_equation_step | 2 | 10 |  |  |  | 4 |  |  |  |  |  |  |  | 57 | 8 |  |  |
| lost_solution |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 11 |  |  |
| extraneous_solution |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |

`none` means the engine returned no diagnosis.

Most frequent confusions (true -> predicted): `arithmetic_slip` -> `invalid_equation_step` (15); `arithmetic_slip` -> `unknown` (13); `integration_error` -> `arithmetic_slip` (11); `dropped_term` -> `product_rule_error` (11); `invalid_equation_step` -> `arithmetic_slip` (10); `invalid_equation_step` -> `lost_solution` (8).

### Examples of failures

**Right line, wrong diagnosis** (`case-0347`, problem `deriv-quotient-01`, operator `derivative_quotient_rule`)

```
  0: (d/dx(x)(x^2 + 1) - x d/dx(x^2 + 1))/(x^2 + 1)^2
  1: ((x^2 + 1) - x * 2x)/(x^2 + 1)^2
  2: (x^2 - 1)/(x^2 + 1)^2
```
- ground truth: first error at line 2, type `quotient_rule_error`
- engine said: status `incorrect`, first error at 2, type `sign_error`, hint: "Compare this line with the one before it. Does the overall sign match?"

## Hand-written realistic attempts

273 cases: 168 error, 78 correct, 27 incomplete.

| Metric | Misstep | Final-answer-only baseline |
|---|---|---|
| Wrong solutions detected | 100.0% | 100.0% |
| First wrong line located exactly | 100.0% | 76.8% |
| Mistake type named correctly | 76.8% | 0% (cannot diagnose) |
| Type correct given the line was found | 76.8% | n/a |
| Line and type both correct | 76.8% | 0% |
| False alarms on correct solutions | 0.0% | 11.5% |
| Unfinished answers recognised as incomplete | 96.3% | 0.0% |
| Hints that leak the answer (spoiler rate) | 0.00% (0 of 530 hints) | n/a |
| Cases with a line the parser could not read | 0 | n/a |
| Engine exceptions | 0 | n/a |

### What diagnosis adds

With diagnosis switched off Misstep keeps the same localization (100.0%) but every case would read `unknown` (0% type accuracy). Always guessing the most frequent type (`sign_error`) scores 23.2%, the chance-level reference for the diagnosis row. The final-answer-only baseline cannot localize: it points at the last line, which is right only when the mistake is on the last line (n/a% of truncated cases, n/a% of cases where the student kept going from the wrong line).

### Breakdowns (error cases)

**By topic**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| algebra | 42 | 100.0% | 76.2% |
| derivatives | 58 | 100.0% | 81.0% |
| equations | 43 | 100.0% | 83.7% |
| integrals | 25 | 100.0% | 56.0% |

**By solution style**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| hand-written | 168 | 100.0% | 76.8% |

**By position of the mistake**

| Group | n | Localization | Diagnosis |
|---|---|---|---|
| first line | 118 | 100.0% | 75.4% |
| later line | 50 | 100.0% | 80.0% |

### Per-type precision and recall

| Type | Support | Predicted | Precision | Recall | F1 |
|---|---|---|---|---|---|
| sign_error | 39 | 35 | 91.4% | 82.1% | 86.5 |
| arithmetic_slip | 15 | 12 | 66.7% | 53.3% | 59.3 |
| distribution_error | 7 | 6 | 83.3% | 71.4% | 76.9 |
| exponent_rule_error | 7 | 6 | 100.0% | 85.7% | 92.3 |
| fraction_error | 7 | 3 | 100.0% | 42.9% | 60.0 |
| dropped_term | 9 | 8 | 75.0% | 66.7% | 70.6 |
| power_rule_error | 7 | 9 | 77.8% | 100.0% | 87.5 |
| missing_chain_rule | 12 | 9 | 100.0% | 75.0% | 85.7 |
| product_rule_error | 7 | 8 | 75.0% | 85.7% | 80.0 |
| quotient_rule_error | 8 | 7 | 100.0% | 87.5% | 93.3 |
| trig_derivative_error | 7 | 8 | 87.5% | 100.0% | 93.3 |
| exp_log_error | 6 | 7 | 57.1% | 66.7% | 61.5 |
| integration_error | 18 | 16 | 75.0% | 66.7% | 70.6 |
| invalid_equation_step | 4 | 5 | 40.0% | 50.0% | 44.4 |
| lost_solution | 10 | 10 | 100.0% | 100.0% | 100.0 |
| extraneous_solution | 5 | 5 | 100.0% | 100.0% | 100.0 |

Precision counts predictions of a type over all error cases of this set; n/a means the type was never predicted or has no support.

### Confusion matrix (rows: true type, columns: predicted)

| true \ predicted | sign_error | arithmetic_slip | distribution_error | exponent_rule_error | fraction_error | dropped_term | power_rule_error | missing_chain_rule | product_rule_error | quotient_rule_error | trig_derivative_error | exp_log_error | integration_error | invalid_equation_step | lost_solution | extraneous_solution | unknown |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sign_error | 32 |  |  |  |  |  | 2 |  |  |  | 1 |  | 3 |  |  |  | 1 |
| arithmetic_slip | 1 | 8 |  |  |  | 2 |  |  |  |  |  |  | 1 | 2 |  |  | 1 |
| distribution_error | 1 | 1 | 5 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| exponent_rule_error |  |  |  | 6 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |
| fraction_error |  | 1 | 1 |  | 3 |  |  |  |  |  |  |  |  | 1 |  |  | 1 |
| dropped_term |  |  |  |  |  | 6 |  |  | 2 |  |  |  |  |  |  |  | 1 |
| power_rule_error |  |  |  |  |  |  | 7 |  |  |  |  |  |  |  |  |  |  |
| missing_chain_rule |  |  |  |  |  |  |  | 9 |  |  |  | 3 |  |  |  |  |  |
| product_rule_error |  |  |  |  |  |  |  |  | 6 |  |  |  |  |  |  |  | 1 |
| quotient_rule_error | 1 |  |  |  |  |  |  |  |  | 7 |  |  |  |  |  |  |  |
| trig_derivative_error |  |  |  |  |  |  |  |  |  |  | 7 |  |  |  |  |  |  |
| exp_log_error |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  | 2 |
| integration_error |  |  |  |  |  |  |  |  |  |  |  |  | 12 |  |  |  | 6 |
| invalid_equation_step |  | 2 |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |
| lost_solution |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 10 |  |  |
| extraneous_solution |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 5 |  |

`none` means the engine returned no diagnosis.

Most frequent confusions (true -> predicted): `integration_error` -> `unknown` (6); `sign_error` -> `integration_error` (3); `missing_chain_rule` -> `exp_log_error` (3); `sign_error` -> `power_rule_error` (2); `invalid_equation_step` -> `arithmetic_slip` (2); `exp_log_error` -> `unknown` (2).

### Examples of failures

**Right line, wrong diagnosis** (`real-133`, problem `deriv-chain-03`, operator `None`)

```
  0: 1/(x^2 + 1)
```
- ground truth: first error at line 0, type `missing_chain_rule`
- engine said: status `incorrect`, first error at 0, type `exp_log_error`, hint: "The exp/log part looks familiar, but something is missing. What does the chain rule add?"

**False alarm or missed unfinished answer** (`rn-097`, problem `int-power-01`, operator `None`)

```
  0: 6x³/3 − 4x²/2 + 5x + C
```
- ground truth: first error at line None, type `None`
- engine said: status `correct`, first error at None, type `None`

## Latency

Wall-clock time of one `check_solution` call in native CPython (not Pyodide), over 927 calls: p50 33.1 ms, p95 112.3 ms, max 422.4 ms. The contract budget is 1500 ms per check in Pyodide, which is several times slower than native, so treat these as a lower bound.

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
