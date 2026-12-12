"""Socratic hints: three levels per diagnosis, never the corrected line or the answer."""
from __future__ import annotations

from typing import Dict, Optional, Tuple

from .diagnose import Diag

H = Dict[Tuple[str, Optional[str]], Tuple[str, str, str]]

HINTS: H = {
    ("sign_error", "whole"): (
        "Compare this line with the one before it. Does the overall sign match?",
        "Check what happened to the minus signs when you carried the line forward. Did the whole expression flip?",
        "Look at the whole line again: starting from {focus}, should the sign of everything really change?"),
    ("sign_error", None): (
        "Look at the signs in this line. Did one of them change on the way from the previous line?",
        "Signs flip easily when a minus meets brackets or when a term moves across the equals sign. Re-check each sign.",
        "What happens to the sign of {focus} in this step, and does your new line keep it?"),
    ("sign_error", "dsign"): (
        "One of the derivatives seems to have the wrong sign. Which term could it be?",
        "Differentiate each term separately and keep its own sign in front of its derivative.",
        "What is the derivative of {focus}, and which sign should it carry in your line?"),
    ("dropped_term", None): (
        "Count the terms: does this line have as many as the line before it?",
        "A term from the previous line has vanished without a reason. Compare the two lines term by term.",
        "Where did {focus} from the previous line go?"),
    ("dropped_term", "factor"): (
        "Compare the factors of this line with the line before it. Is everything still there?",
        "A factor from the previous line is missing, and nothing in the step justifies removing it.",
        "Is the factor {focus} from the previous line still in your new line? Why or why not?"),
    ("arithmetic_slip", "const"): (
        "The structure of this line looks right, but one of the numbers is off.",
        "Redo each addition, subtraction and multiplication of plain numbers in this step, one at a time.",
        "Recompute the numbers around {focus} slowly. What do you get?"),
    ("arithmetic_slip", "coeff"): (
        "The structure of this line looks right, but a coefficient seems off.",
        "Redo the arithmetic that produces the numbers in front of the variable terms.",
        "Re-check the coefficient of {focus}: what do you get when you do that arithmetic again?"),
    ("arithmetic_slip", "scale"): (
        "The shape of your line is right, but a constant factor seems off.",
        "Check every number you multiplied or divided by in this step.",
        "Which numeric factors did you apply to {focus}? Recompute them one by one."),
    ("sign_error", "factor"): (
        "Multiply your factors back out. Do you get the previous line?",
        "Check the signs inside each bracket: they decide which numbers multiply and which add.",
        "Multiply out {focus} with the other factor. Which sign has to change for the result to match?"),
    ("sign_error", "quad"): (
        "The values on this line do not come from the equation before it. Check the signs in your formula or factors.",
        "Re-check each sign when you substitute the coefficients, especially for minus signs and the discriminant.",
        "Look at {focus} in the equation: which sign does it carry in your calculation?"),
    ("arithmetic_slip", "quad"): (
        "The values on this line do not come from the equation before it. Check the numbers you substituted.",
        "Redo the arithmetic under the root and in the denominator step by step.",
        "Recompute the numbers that involve {focus}. What do you get?"),
    ("exponent_rule_error", "div-drop"): (
        "Check the exponents when you divide.",
        "Dividing powers of the same base changes the exponent: the denominator's exponent does something to the top one.",
        "In {focus}, what happens to the exponent of x on top when you divide by x?"),
    ("exponent_rule_error", "div-add"): (
        "Check the exponents when you divide.",
        "When you divide powers with the same base, you do not add the exponents.",
        "In {focus}, how do the exponents of x combine when dividing?"),
    ("distribution_error", None): (
        "Look at how you multiplied out the brackets.",
        "When a factor multiplies a sum, it has to multiply every term inside the brackets (distributive law).",
        "In {focus}, what does the outside factor multiply, and how many terms are inside the brackets?"),
    ("distribution_error", "power"): (
        "Look at how you handled the power of the bracket.",
        "A power of a sum is not the sum of the powers: (a + b)^2 means (a + b) times (a + b).",
        "Write {focus} as a product of copies of itself, then multiply every term by every term."),
    ("exponent_rule_error", None): (
        "Check the exponents in this step.",
        "Recall the exponent rules: multiplying powers of the same base does one thing to the exponents, and raising a power to a power does another.",
        "In {focus}, which rule applies, and what does it do to the exponents?"),
    ("exponent_rule_error", "power"): (
        "Check the exponents in this step.",
        "Recall what happens to the exponents when you raise a power to a power.",
        "In {focus}, how do the two exponents combine?"),
    ("exponent_rule_error", "add"): (
        "Check how the powers were combined.",
        "Exponent rules apply to products and quotients of powers, not to sums of powers.",
        "Can {focus} be merged into a single power? What operation joins the two powers?"),
    ("fraction_error", "add"): (
        "Look at how the fractions were combined.",
        "Fractions can only be added after rewriting them over a common denominator; numerators and denominators are not added separately.",
        "What common denominator do the fractions in {focus} share, and what does each numerator become?"),
    ("fraction_error", "cancel"): (
        "Look at what was cancelled in this fraction.",
        "You can only cancel a factor that multiplies the whole numerator and the whole denominator.",
        "In {focus}, is the thing you cancelled a factor of every term on top?"),
    ("power_rule_error", None): (
        "Look at how you differentiated one of the powers. Does it follow the power rule?",
        "The power rule: bring the exponent down as a factor, then lower the exponent by one.",
        "What is d/dx of {focus}, and where does it belong in your line?"),
    ("missing_chain_rule", None): (
        "The outer function looks right, but something is missing from this line. What else does the chain rule ask for?",
        "Chain rule: differentiate the outer function, keep the inside as it is, then multiply by the derivative of the inside.",
        "What is the derivative of {focus}, and where does it belong in your line?"),
    ("product_rule_error", None): (
        "Two functions are multiplied here. Is differentiating each one and multiplying the results enough?",
        "Product rule: the derivative of f times g is f' times g plus f times g'.",
        "In {focus}, name f and g. What are f' and g', and how many terms should the result have?"),
    ("quotient_rule_error", None): (
        "A fraction of two functions needs a special rule. Which one, and did you follow it exactly?",
        "Quotient rule: (f/g)' = (f' g - f g') / g^2. Check the order in the numerator and the denominator.",
        "In {focus}, which part is f and which is g? Which one comes first in the numerator, and what happens to the denominator?"),
    ("trig_derivative_error", None): (
        "Check the derivative of the trig function in this line.",
        "Recall the derivatives of sin, cos and tan, and watch the signs: one of them carries a minus.",
        "What is the derivative of {outer}? Compare it with what you wrote."),
    ("exp_log_error", None): (
        "Check the rule you used for the exponential or the logarithm.",
        "d/dx of e^u is e^u times u', and d/dx of ln(u) is u'/u.",
        "What is the derivative of {focus}? Which rule gives it?"),
    ("exp_log_error", "chain"): (
        "The exp/log part looks familiar, but something is missing. What does the chain rule add?",
        "For e^u and ln(u), the derivative of the inside u must also appear.",
        "What is the derivative of {focus}, and where does it belong in your line?"),
    ("integration_error", None): (
        "Differentiate your line in your head. Do you get the original function back?",
        "Check the antiderivative rule you used. The derivative of a correct antiderivative is the integrand.",
        "What is an antiderivative of {focus}? Check it by differentiating."),
    ("integration_error", "chain"): (
        "Differentiate your line in your head. Do you get the original function back?",
        "When the inside is linear, differentiating multiplies by a constant. What must you do to compensate when integrating?",
        "What constant factor appears when you differentiate the inside of {focus}, and how do you undo it?"),
    ("integration_error", "const"): (
        "Differentiate your line in your head. Do you get the original function back?",
        "An antiderivative of a constant is not a constant.",
        "What function has {focus} as its derivative?"),
    ("integration_error", "int-sign"): (
        "Differentiate your line and compare with the integrand. Do the signs agree?",
        "The derivative of your line should give back the integrand exactly, including signs.",
        "Differentiate the part of your line that comes from {focus}. Which sign do you get?"),
    ("integration_error", "int-dropped"): (
        "Differentiate your line and compare with the integrand. Is every part there?",
        "Every term of the integrand needs its own antiderivative.",
        "Did you integrate {focus}? What is its antiderivative?"),
    ("integration_error", "int-arith"): (
        "Differentiate your line and compare with the integrand. Do the numbers agree?",
        "A numeric factor in your antiderivative is off.",
        "Differentiate the part of your line that comes from {focus}. Do the numbers match?"),
    ("integration_error", "scale"): (
        "Differentiate your line and compare with the integrand. Is it a constant multiple off?",
        "The derivative of your line is a constant multiple of the integrand. Check the constants you divided or multiplied by.",
        "Which constant factors did you use when integrating? Differentiate to test them."),
    ("integration_error", "is-integrand"): (
        "A line should be an antiderivative, not the integrand itself.",
        "An antiderivative is a function whose derivative equals the integrand.",
        "Which function has {focus} as its derivative?"),
    ("invalid_equation_step", "oneside"): (
        "Compare the two sides of this line with the equation before it. Did both sides change in the same way?",
        "Whatever you do to one side of an equation, you must do to the other side, and to every term of it.",
        "Starting from {focus}, which operation did you apply? Did the other side get the same operation?"),
    ("sign_error", "roots"): (
        "Check the signs of the values you listed. Try putting one back into the equation.",
        "If a factor looks like (x - a), which value of x makes that factor zero?",
        "Look at {focus}: for each factor, which value of x makes it equal to zero?"),
    ("sign_error", "int-sign"): (
        "Differentiate your line and compare with the integrand. Do the signs agree?",
        "The derivative of your line should give back the integrand exactly, including signs.",
        "Differentiate the part of your line that comes from {focus}. Which sign do you get?"),
    ("dropped_term", "int-dropped"): (
        "Differentiate your line and compare with the integrand. Is every part there?",
        "Every term of the integrand needs its own antiderivative.",
        "Did you integrate {focus}? What is its antiderivative?"),
    ("arithmetic_slip", "int-arith"): (
        "Differentiate your line and compare with the integrand. Do the numbers agree?",
        "A numeric factor in your antiderivative is off.",
        "Differentiate the part of your line that comes from {focus}. Do the numbers match?"),
    ("integration_error", "usub"): (
        "Look at the factors of the integrand. Is one of them related to the derivative of another part?",
        "When a factor is the derivative of the inside of another function, a substitution u = (inside) absorbs it. It should not stay as a factor.",
        "In {focus}, what is the derivative of the inside function, and what does it do to the integral?"),
    ("invalid_equation_step", None): (
        "Compare the solutions of this equation with the one before it. Did the step keep them the same?",
        "Whatever you do to one side of an equation, you must do to the other side.",
        "Starting from {focus}, which operation did you apply, and did you apply it to both sides completely?"),
    ("lost_solution", None): (
        "This line seems to have fewer solutions than the one before it. Did a step throw one away?",
        "Dividing both sides by an expression that can be zero, or taking a square root, can lose solutions.",
        "Look at {focus}. Did you divide by something that could be zero, or take a square root? Could another value also work?"),
    ("extraneous_solution", None): (
        "One of the values you listed may not belong.",
        "Squaring, or multiplying by an expression with x in it, can create values that fail in the original equation. Always check roots in the original.",
        "Substitute {focus} into the original equation. Does it hold?"),
    ("unknown", None): (
        "Compare this line with the one before it. Which part changed?",
        "Apply one operation at a time and check that each one is allowed.",
        "Redo this step on {focus} slowly, writing each small operation on its own line."),
}

GENERIC = (
    "Compare this line with the one before it. Which part changed in a way you did not intend?",
    "Redo this step one small operation at a time and check each operation.",
    "Choose the part of the line that looks least certain and redo just that part slowly.",
)

INCOMPLETE = {
    "unevaluated": (
        "Your lines are correct so far, but the derivative is not finished yet.",
        "Your last line still contains an unevaluated d/dx. Which part can you still work out?",
        "Work out {focus}. What do you get?"),
    "restated": (
        "You have restated the problem. Now take the first real step.",
        "Which differentiation rule fits the shape of the expression?",
        "Start with the outermost operation of the expression. What rule does it call for?"),
    "not_expanded": (
        "Correct so far, but the answer is not fully expanded yet.",
        "Is there still a product of brackets or a power of a sum in your last line? Have you combined like terms?",
        "Multiply out {focus}, then collect like terms."),
    "not_factored": (
        "Correct so far, but the answer is not fully factored yet.",
        "Can any bracket or term in your last line still be factored? Is there a common factor?",
        "Try factoring {focus} further."),
    "not_simplified": (
        "Correct so far, but this can be simplified further.",
        "Look for like terms to combine, common factors to cancel, or identities to use.",
        "Which part of {focus} can still be simplified?"),
    "not_isolated": (
        "Correct so far, but x is not alone yet.",
        "Keep going until your last line has the form x = a number (or several numbers).",
        "Which operation gets x alone in {focus}?"),
    "roots_unsimplified": (
        "Your roots are right, but they are not in simplest form yet.",
        "Look for a radical that contains a perfect square, or a fraction whose top and bottom share a factor.",
        "Can the radical or the fraction in your last line be simplified further?"),
    "empty": (
        "Write your first step on the first line.",
        "Each line should be one small step that keeps the value the same.",
        "Start by restating the problem or by applying the first rule you need.",
    ),
}

FORMAT_EXAMPLES = "`2x^2 + 3x`, `sin(3x)`, `d/dx(x^2)`, or for equations `x = 2 or x = -3`"

UNPARSEABLE = (
    "I could not read this line as math. Check the brackets and the operators.",
    "Write plain text math: powers with ^, products like 2x or 2*x, functions with brackets. Examples: " + FORMAT_EXAMPLES + ".",
    "Details: {err}. Examples of accepted input: " + FORMAT_EXAMPLES + ".",
)


def _fill(tpl: str, **kw) -> str:
    for k, v in kw.items():
        tpl = tpl.replace("{" + k + "}", str(v))
    return tpl


def clamp_level(level) -> int:
    try:
        return max(1, min(3, int(level)))
    except Exception:
        return 1


def diag_hint(d: Diag, level: int) -> str:
    level = clamp_level(level)
    tpl = HINTS.get((d.type, d.site)) or HINTS.get((d.type, None)) or HINTS[("unknown", None)]
    # sites like 'fn', 'pow' fall back to the default for the type
    return _fill(tpl[level - 1], focus=d.focus or "this part", outer=d.ctx.get("outer") or d.focus or "this function")


def generic_hint(level: int) -> str:
    return GENERIC[clamp_level(level) - 1]


def incomplete_hint(reason: str, level: int, focus: str = "") -> str:
    tpl = INCOMPLETE.get(reason, INCOMPLETE["not_simplified"])
    return _fill(tpl[clamp_level(level) - 1], focus=focus or "your last line")


def unparseable_hint(level: int, err: str = "") -> str:
    return _fill(UNPARSEABLE[clamp_level(level) - 1], err=err or "the line could not be read")
