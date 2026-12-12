"""Explanation templates: one sentence per (type, site) naming the rule and the place, never the corrected line.

Explanations name the kind of mistake and where it is in general terms. They never print the exact piece ({focus}) or the corrected line: the exact piece first appears at hint level 3.
Lookup falls back from (type, site) to (type, None) and then to ("unknown", None).
"""
from typing import Dict, Optional, Tuple

EXPLAIN: Dict[Tuple[str, Optional[str]], str] = {
    # sign slips
    ("sign_error", "whole"): "The whole line has the opposite sign of the line before it.",
    ("sign_error", None): "A sign changed somewhere in this step, so this line no longer matches the one before it.",
    ("sign_error", "dsign"): "One of the derivatives in this line ended up with the wrong sign.",
    ("sign_error", "bracket"): "The signs inside one of the brackets are the opposite of what the line before gives.",
    ("sign_error", "factor"): "A sign inside one of the factors is off, because multiplying the factors back out does not give the line before.",
    ("sign_error", "quad"): "A sign was not carried correctly into the formula or equation these values come from.",
    ("sign_error", "roots"): "The signs of the values on this line do not match the zeros of the equation before it.",
    ("sign_error", "value"): "The sign of one of the listed values does not match what the line before gives.",
    ("sign_error", "int-sign"): "Differentiating this line gives a wrong sign somewhere in the integrand.",
    # dropped terms
    ("dropped_term", None): "A term from the line before is missing here.",
    ("dropped_term", "factor"): "A factor from the line before is missing here.",
    ("dropped_term", "int-dropped"): "Differentiating this line shows that part of the integrand has no antiderivative in the line.",
    # arithmetic
    ("arithmetic_slip", None): "A number in this line does not match the arithmetic of the line before.",
    ("arithmetic_slip", "const"): "A number in this line is off by a fixed amount, so check the arithmetic.",
    ("arithmetic_slip", "coeff"): "A coefficient in this line does not match what the step should give.",
    ("arithmetic_slip", "scale"): "The whole line is off by a constant numeric factor.",
    ("arithmetic_slip", "num"): "One of the numbers in this line is off, so it no longer matches the one before.",
    ("arithmetic_slip", "value"): "One of the listed values does not match what the line before gives.",
    ("arithmetic_slip", "quad"): "A number inside the formula these values come from is off.",
    ("arithmetic_slip", "int-arith"): "Differentiating this line gives a number that is off somewhere in the integrand.",
    # algebra rules
    ("distribution_error", None): "When this line multiplied out the brackets, the outside factor did not reach every term inside.",
    ("distribution_error", "power"): "A power of a sum was treated as the sum of the powers, which is not the same thing.",
    ("distribution_error", "div"): "When a sum is divided by a number, every term of the sum has to be divided, not only the first.",
    ("exponent_rule_error", None): "The exponents in this line were combined with a rule that does not apply here.",
    ("exponent_rule_error", "power"): "A power of a power was simplified with the wrong exponent rule.",
    ("exponent_rule_error", "add"): "Powers that are added were treated as if they were multiplied, so their exponents cannot simply be combined.",
    ("exponent_rule_error", "div-ratio"): "When powers are divided, the exponents are combined with a different operation than the one used here.",
    ("exponent_rule_error", "div-drop"): "When powers are divided, the exponent of the denominator has to change the exponent on top.",
    ("exponent_rule_error", "div-add"): "When powers are divided, the exponents are not combined by adding.",
    ("fraction_error", None): "A fraction rule was not followed in this step.",
    ("fraction_error", "add"): "Fractions were added without bringing them to a common denominator first.",
    ("fraction_error", "cancel"): "Something was cancelled that is not a common factor of the whole numerator.",
    ("fraction_error", "div-first"): "The division by the denominator has to reach every term of the numerator, not only the first.",
    # derivative rules
    ("power_rule_error", None): "One of the powers in this line was differentiated without following the power rule.",
    ("power_rule_error", "wrote"): "One of the powers in this line was differentiated without following the power rule.",
    ("missing_chain_rule", None): "This line handles the outer function but loses something the chain rule needs from the inside.",
    ("product_rule_error", None): "The product rule was not applied correctly in this line.",
    ("product_rule_error", "primes"): "The derivatives of the two factors were just multiplied, but the product rule is built differently.",
    ("product_rule_error", "one"): "The product rule needs two terms, and only one of them is in this line.",
    ("product_rule_error", "minus"): "In the product rule the two terms are combined with a different sign than the one used here.",
    ("quotient_rule_error", None): "The quotient rule was not applied correctly in this line.",
    ("trig_derivative_error", None): "The derivative of a trig function was written with the wrong sign or the wrong trig function.",
    ("trig_derivative_error", "square"): "The derivative of a trig function was written with the wrong trig function or power.",
    ("exp_log_error", None): "An exponential or logarithm was differentiated without following the exp/log rule.",
    ("exp_log_error", "chain"): "This line handles the exp/log part but loses something the chain rule needs from the inside.",
    ("exp_log_error", "nolog"): "The derivative of an exponential with a base other than e carries an extra factor that is missing here.",
    ("exp_log_error", "power"): "A power with x in the exponent was differentiated with the power rule, which does not apply to it.",
    # integration
    ("integration_error", None): "One of the antiderivatives in this line does not follow the integration rule.",
    ("integration_error", "const"): "The antiderivative of a constant needs something that is missing in this line.",
    ("integration_error", "chain"): "An antiderivative in this line is missing a factor for the inner linear part.",
    ("integration_error", "scale"): "Differentiating this line gives a constant multiple of the integrand, so check the constant factors.",
    ("integration_error", "swap"): "An antiderivative in this line has the wrong trig function: sine and cosine were swapped.",
    ("integration_error", "unintegrated"): "One term was copied over without being integrated.",
    ("integration_error", "usub"): "A factor that is the derivative of the inside function was left in the antiderivative instead of being absorbed by the substitution.",
    ("integration_error", "is-integrand"): "This line is the integrand itself, and an antiderivative has to be a different function.",
    ("integration_error", "int-sign"): "Differentiating this line gives a wrong sign somewhere in the integrand.",
    ("integration_error", "int-dropped"): "Differentiating this line shows that part of the integrand has no antiderivative in the line.",
    ("integration_error", "int-arith"): "Differentiating this line gives a constant factor that is off somewhere.",
    # equations
    ("invalid_equation_step", None): "This step changed the equation: the new line does not have the same solutions as the one before it.",
    ("invalid_equation_step", "oneside"): "One side of the equation was changed in a way the other side was not, so the two sides are no longer balanced.",
    ("lost_solution", None): "This line has fewer solutions than the equation before it, so a solution was lost in this step.",
    ("extraneous_solution", None): "One of the listed values does not satisfy the original equation.",
    ("unknown", None): "This line is not equivalent to the one before, but no single familiar slip explains it.",
}
