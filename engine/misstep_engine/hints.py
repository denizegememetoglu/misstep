"""Socratic hints: three levels per diagnosis, never the corrected line or the answer."""
from __future__ import annotations

from typing import Dict, Optional, Tuple

from .diagnose import Diag

H = Dict[Tuple[str, Optional[str]], Tuple[str, str, str]]

HINTS: H = {
    # ---- sign slips -------------------------------------------------------
    ("sign_error", "whole"): (
        "The line looks like the one before it, but something about it feels flipped. Does the overall sign match?",
        "This looks like a sign slip that touches the whole line, not just one term.",
        "Compare the sign in front of {focus} with the line before it. Should it have changed?"),
    ("sign_error", None): (
        "Something went wrong with a sign in this step. Can you spot where?",
        "A minus can flip when it meets a bracket or when a term moves across the equals sign.",
        "Look at {focus}. Which sign should it carry after this step, and which one does your line have?"),
    ("sign_error", "dsign"): (
        "One of your derivatives seems to have the wrong sign. Which term could it be?",
        "Differentiate each term separately and keep its own sign in front of its derivative.",
        "What is the derivative of {focus}, and which sign goes in front of it in your line?"),
    ("sign_error", "bracket"): (
        "The pieces of this line look right, but a bracket seems to carry the wrong signs.",
        "When a bracket gets a minus or a factor from outside, every sign inside it is affected.",
        "Look at the signs inside {focus}. Does each one match what the line before gives?"),
    ("sign_error", "factor"): (
        "Multiply your factors back out in your head. Do you get the line before?",
        "The signs inside each bracket decide which numbers multiply and which add.",
        "Multiply out {focus} with the other factor. Do all the signs match the line before?"),
    ("sign_error", "quad"): (
        "The values on this line do not match the equation before it. Check the signs you used.",
        "Signs are easy to lose when you substitute coefficients into a formula, especially minus signs and the discriminant.",
        "Which sign does {focus} carry in the equation, and did you use that same sign in your calculation?"),
    ("sign_error", "roots"): (
        "Put one of your values back into the equation. Does it work?",
        "A factor like (x - a) is zero at a value whose sign is the opposite of the number you see in the bracket.",
        "Look at {focus}. For each factor, which value of x makes it equal to zero?"),
    ("sign_error", "value"): (
        "One value on this line does not fit the line before it. Try putting each one back.",
        "A sign slipped, maybe when a number moved across the equals sign or when you divided by a negative.",
        "Check {focus} against the line before. Does its sign work out?"),
    ("sign_error", "int-sign"): (
        "Differentiate your line and compare it with the integrand. Do the signs agree?",
        "The derivative of a correct antiderivative gives back the integrand exactly, signs included.",
        "Differentiate the part of your line that comes from {focus}. Which sign do you get?"),
    # ---- dropped terms ----------------------------------------------------
    ("dropped_term", None): (
        "Count the terms in this line and in the one before it. Are they all still there?",
        "A term from the previous line has disappeared, and no step removes it.",
        "Look for {focus} from the previous line in your new line. Where did it go?"),
    ("dropped_term", "factor"): (
        "Compare the factors of this line with the line before it. Is every one still there?",
        "A factor has vanished, and nothing in the step justifies removing it.",
        "Is the factor {focus} still in your new line? If not, what happened to it?"),
    ("dropped_term", "int-dropped"): (
        "Differentiate your line and compare it with the integrand. Is every term there?",
        "Every term of the integrand needs its own antiderivative, and one of them has no counterpart in your line.",
        "Did you integrate {focus}? What antiderivative does it need?"),
    # ---- arithmetic slips -------------------------------------------------
    ("arithmetic_slip", None): (
        "The shape of this line looks right, but one of the numbers seems off.",
        "This looks like an arithmetic slip. Redo each plain addition, subtraction, multiplication and division in this step.",
        "Recompute the numbers around {focus}. What do you get?"),
    ("arithmetic_slip", "const"): (
        "The structure of this line looks right, but one of the plain numbers is off.",
        "Redo each addition, subtraction and multiplication of plain numbers in this step, one at a time.",
        "Recompute the numbers near {focus}. What do you get this time?"),
    ("arithmetic_slip", "coeff"): (
        "The structure of this line looks right, but a coefficient seems off.",
        "Redo the arithmetic that produces the number in front of each variable term.",
        "Re-check the coefficient of {focus}. What do you get when you redo that arithmetic?"),
    ("arithmetic_slip", "scale"): (
        "The shape of your line is right, but everything seems to be off by the same constant factor.",
        "Check every number you multiplied or divided by in this step.",
        "Which numeric factors did you apply to {focus}? Recompute them one by one."),
    ("arithmetic_slip", "num"): (
        "The structure of this line looks right, but a number inside it is off.",
        "Redo the arithmetic with plain numbers in this step, one operation at a time.",
        "Recompute the numbers in {focus}. Do they match what the line before gives?"),
    ("arithmetic_slip", "value"): (
        "One value on this line does not match the line before it. Try putting it back in.",
        "This looks like an arithmetic slip while solving for the value. Redo the last calculation one operation at a time.",
        "Check {focus}. What do you get when you redo the calculation that leads to it?"),
    ("arithmetic_slip", "quad"): (
        "The values on this line do not match the equation before it. Check the numbers you substituted.",
        "Redo the arithmetic under the root and in the denominator step by step.",
        "Recompute the numbers that involve {focus}. What do you get?"),
    ("arithmetic_slip", "int-arith"): (
        "Differentiate your line and compare it with the integrand. Do the numbers agree?",
        "A numeric factor in your antiderivative is off.",
        "Differentiate the part of your line that comes from {focus}. Do the numbers match?"),
    # ---- algebra rules ----------------------------------------------------
    ("distribution_error", None): (
        "Look at the place where you multiplied out or divided a sum. Was every term treated the same way?",
        "A factor outside a bracket has to multiply every term inside it (distributive law).",
        "In {focus}, which terms does the outside factor have to reach, and did it reach all of them?"),
    ("distribution_error", "power"): (
        "Look at how you handled the power of a bracket.",
        "A power of a sum is not the sum of the powers: (a + b)^2 means (a + b) times (a + b).",
        "What do you get when you write {focus} as copies of itself and multiply every term by every term?"),
    ("distribution_error", "div"): (
        "Look at how the division reached the terms on top.",
        "When you divide a sum by a number, every term of the sum gets divided, not only the first.",
        "In {focus}, which terms did the division reach, and which did it miss?"),
    ("exponent_rule_error", None): (
        "Check how the exponents were combined in this step.",
        "Multiplying powers of the same base and raising a power to a power follow different exponent rules.",
        "In {focus}, which exponent rule applies, and what does it do to the exponents?"),
    ("exponent_rule_error", "power"): (
        "Check the exponents where a power is raised to another power.",
        "Raising a power to a power combines the exponents with one specific operation. Recall which one.",
        "In {focus}, how do the two exponents combine?"),
    ("exponent_rule_error", "add"): (
        "Check how these powers were merged into one.",
        "Exponent rules work for products and quotients of powers, not for sums of powers.",
        "In {focus}, what joins the two powers, and can they become a single power?"),
    ("exponent_rule_error", "div-drop"): (
        "Check what happened to the exponents when you divided.",
        "When you divide powers of the same base, the exponent of the denominator has to change the exponent on top.",
        "In {focus}, what happens to the exponent on top when you divide?"),
    ("exponent_rule_error", "div-add"): (
        "Check what happened to the exponents when you divided.",
        "When you divide powers of the same base, the exponents are not added.",
        "In {focus}, how do the exponents combine when you divide?"),
    ("exponent_rule_error", "div-ratio"): (
        "Look at the exponent of the result when you divided these powers.",
        "The exponents of a quotient of powers are not divided by each other.",
        "In {focus}, which operation on the two exponents gives the exponent of the result?"),
    ("fraction_error", None): (
        "Look at how the fractions in this step were handled.",
        "Fraction rules are strict: adding needs a common denominator, and cancelling needs a common factor.",
        "Look at {focus}. Which fraction rule applies, and did your step follow it exactly?"),
    ("fraction_error", "add"): (
        "Look at how the fractions were combined.",
        "Fractions can only be added over a common denominator. You do not add numerators and denominators separately.",
        "What common denominator do the fractions in {focus} share, and what does each numerator become?"),
    ("fraction_error", "cancel"): (
        "Look at what was cancelled in this fraction.",
        "You can only cancel a factor that multiplies the whole numerator and the whole denominator.",
        "In {focus}, is the part you cancelled a factor of every term on top?"),
    ("fraction_error", "div-first"): (
        "Look at how the denominator was applied to the top of the fraction.",
        "When you divide a sum by something, every term of the sum is divided, not just the first.",
        "In {focus}, which terms on top did the denominator reach?"),
    # ---- derivative rules -------------------------------------------------
    ("power_rule_error", None): (
        "Look at how one of the powers was differentiated.",
        "Power rule: bring the exponent down as a factor, then lower the exponent by one.",
        "What do you get for d/dx of {focus}, and does your line agree?"),
    ("power_rule_error", "exp"): (
        "Look at the exponents after you differentiated. Did each power change the way it should?",
        "Power rule: the exponent comes down as a factor, and the new exponent is one lower.",
        "In d/dx of {focus}, what happens to the exponent in the result?"),
    ("power_rule_error", "coef"): (
        "Look at the numbers in front of the differentiated powers. Is each one there?",
        "Power rule: the old exponent comes down in front as a factor.",
        "What factor does d/dx of {focus} bring down in front?"),
    ("power_rule_error", "raised"): (
        "Look at what happened to the exponents when you differentiated.",
        "In the power rule the new exponent is one lower than the old one, not one higher.",
        "In d/dx of {focus}, which way does the exponent move, up or down?"),
    ("power_rule_error", "integrated"): (
        "One of your derivatives looks like it went the other way.",
        "Differentiating lowers the exponent by one. Raising it and dividing belongs to integrating.",
        "Are you differentiating or integrating {focus} here? What does the power rule do to the exponent?"),
    ("missing_chain_rule", None): (
        "The outer function looks right, but the chain rule asks for one more thing. What is missing?",
        "Chain rule: differentiate the outer function, keep the inside, then multiply by the derivative of the inside.",
        "What is the derivative of {focus}, and where does it belong in your line?"),
    ("missing_chain_rule", "fn"): (
        "The outer function is differentiated, but something is still missing from this line.",
        "The chain rule asks you to multiply by the derivative of whatever sits inside the function.",
        "Look at {focus}, the part inside. What is its derivative, and where does it go?"),
    ("missing_chain_rule", "pow"): (
        "The power was handled, but something is still missing from this line.",
        "When the base of a power is more than plain x, the chain rule multiplies by the derivative of the base.",
        "What is the derivative of {focus}, and where does it belong in your line?"),
    ("product_rule_error", None): (
        "Two functions are multiplied here. Is differentiating each one and multiplying the results enough?",
        "Product rule: the derivative of f times g is f' times g plus f times g'.",
        "In {focus}, name f and g. What are f' and g', and how many terms should the result have?"),
    ("product_rule_error", "primes"): (
        "Two functions are multiplied here. Is multiplying their derivatives enough?",
        "Product rule: the derivative of a product is f' g + f g', not f' times g'.",
        "In {focus}, name f and g. How many terms should the derivative have, and what is in each?"),
    ("product_rule_error", "one"): (
        "Two functions are multiplied here. Count the terms your result has.",
        "Product rule: the result has two terms, one where f is differentiated and one where g is.",
        "In {focus}, name f and g. Which of the two product-rule terms does your line have?"),
    ("product_rule_error", "minus"): (
        "Two functions are multiplied here. Check how the two parts of your result are joined.",
        "Product rule: the two terms f' g and f g' are joined by a plus.",
        "In {focus}, what joins f' g and f g' in your line?"),
    ("quotient_rule_error", None): (
        "A fraction of two functions needs a special rule. Does your line follow it?",
        "Quotient rule: (f/g)' = (f' g - f g') / g^2. Check the order in the numerator and the denominator.",
        "In {focus}, which part is f and which is g? What do you get in the numerator and in the denominator?"),
    ("trig_derivative_error", None): (
        "Check the derivative of the trig function in this line.",
        "Recall the derivatives of sin, cos and tan, and watch the signs: one of them carries a minus.",
        "In {focus}, what is the derivative of {outer}? Does it match what you wrote?"),
    ("trig_derivative_error", "sign"): (
        "One of the trig derivatives looks off. Check the signs.",
        "The derivatives of sin and cos are not symmetric: exactly one of them carries a minus.",
        "In {focus}, what is the derivative of {outer}, and which sign does it carry?"),
    ("trig_derivative_error", "square"): (
        "Check the derivative of the trig function in this line, including any powers.",
        "The derivative of tan and of the reciprocal trig functions involves a different function, sometimes squared.",
        "In {focus}, what is the derivative of {outer}? Does a power belong in it?"),
    ("exp_log_error", None): (
        "Check the rule you used for the exponential or the logarithm.",
        "The derivative of e^u is e^u times u', and the derivative of ln(u) is u'/u.",
        "What is the derivative of {focus}, and which rule did you use for it?"),
    ("exp_log_error", "chain"): (
        "The exp or log part looks familiar, but something is missing. What does the chain rule add?",
        "For e^u and ln(u), the derivative of the inside u has to appear too.",
        "What is the derivative of {focus}, and where does it belong in your line?"),
    ("exp_log_error", "nolog"): (
        "Check the derivative of this exponential. Is every factor there?",
        "For a base a other than e, d/dx of a^u is a^u times ln(a) times u'.",
        "In {focus}, the base is not e. What extra factor does its derivative carry?"),
    ("exp_log_error", "power"): (
        "Look at which rule you used for this exponential. Where does x sit in it?",
        "When x is in the exponent, the power rule does not apply. The exponential rule does.",
        "In {focus}, is x in the base or in the exponent? Which rule fits that?"),
    # ---- integration ------------------------------------------------------
    ("integration_error", None): (
        "Differentiate your line in your head. Do you get the integrand back?",
        "Check the integration rule you used. The derivative of a correct antiderivative is the integrand.",
        "What is an antiderivative of {focus}? Differentiate your guess to check it."),
    ("integration_error", "chain"): (
        "Differentiate your line in your head. Does the inside of the function leave a stray factor?",
        "When the inside is linear, differentiating multiplies by a constant, so integrating has to compensate for it.",
        "What constant appears when you differentiate the inside of {focus}, and how do you undo it?"),
    ("integration_error", "const"): (
        "Differentiate your line in your head. Do you get the integrand back?",
        "A constant has to turn into something with x when you integrate it.",
        "Which function has {focus} as its derivative?"),
    ("integration_error", "scale"): (
        "Differentiate your line and compare it with the integrand. Is the result a constant multiple off?",
        "The derivative of your line is a constant multiple of the integrand. Check the constants you multiplied or divided by.",
        "Which constant factors did you use when integrating {focus}? Differentiate to test them."),
    ("integration_error", "usub"): (
        "Look at the factors of the integrand. Does one of them match the derivative of another part?",
        "When a factor is the derivative of the inside of another function, the substitution u = (inside) absorbs it, so it should not stay as a factor.",
        "In {focus}, what is the derivative of the inside function, and what does it do to the integral?"),
    ("integration_error", "swap"): (
        "Check the trig function in your antiderivative. Does its derivative bring back the integrand?",
        "The antiderivatives of sin and cos involve each other, and one of them carries a minus.",
        "Which function has {focus} as its derivative? Is it sin or cos, and with which sign?"),
    ("integration_error", "unintegrated"): (
        "Differentiate your line and compare it with the integrand. Does every term behave the way it should?",
        "Every term of the integrand has to be integrated, not copied over.",
        "Did you integrate {focus}, or only copy it? What is its antiderivative?"),
    ("integration_error", "is-integrand"): (
        "Put your line next to the problem. Is it the function you were asked to integrate?",
        "An antiderivative is a function whose derivative is the integrand, so the integrand itself is not an answer.",
        "Which function has {focus} as its derivative?"),
    ("integration_error", "int-sign"): (
        "Differentiate your line and compare it with the integrand. Do the signs agree?",
        "The derivative of a correct antiderivative gives back the integrand exactly, signs included.",
        "Differentiate the part of your line that comes from {focus}. Which sign do you get?"),
    ("integration_error", "int-dropped"): (
        "Differentiate your line and compare it with the integrand. Is every term there?",
        "Every term of the integrand needs its own antiderivative.",
        "Did you integrate {focus}? What antiderivative does it need?"),
    ("integration_error", "int-arith"): (
        "Differentiate your line and compare it with the integrand. Do the numbers agree?",
        "A numeric factor in your antiderivative is off.",
        "Differentiate the part of your line that comes from {focus}. Do the numbers match?"),
    # ---- equations --------------------------------------------------------
    ("invalid_equation_step", "oneside"): (
        "Compare the two sides of this line with the equation before it. Did both sides change in the same way?",
        "Whatever you do to one side of an equation, you must do to the other side, and to every term of it.",
        "Starting from {focus}, which operation did you apply? Did the other side get the same operation?"),
    ("invalid_equation_step", None): (
        "Compare this line with the one before it. Do both have the same solutions?",
        "Each step has to keep the solutions the same, so an operation must reach both sides in full.",
        "Starting from {focus}, which operation did you apply, and did it reach both sides completely?"),
    ("lost_solution", None): (
        "This line seems to have fewer solutions than the one before it. Did a step throw one away?",
        "Dividing both sides by an expression that can be zero, or taking a square root, can lose a solution.",
        "Look at {focus}. Did you divide by something that can be zero, or take a root with only one sign?"),
    ("lost_solution", "list"): (
        "Your list seems to have fewer values than the equation before it.",
        "Dividing by an expression with x in it, or taking a root with only one sign, can lose a solution.",
        "Go back to {focus}. Which step could have removed a value?"),
    ("extraneous_solution", None): (
        "One of the values you listed may not belong.",
        "Squaring, or multiplying by an expression with x in it, can create values that fail in the original equation. Always check roots in the original.",
        "Substitute {focus} into the original equation. Does it hold?"),
    ("unknown", None): (
        "This line is not the same as the one before it. Compare them part by part.",
        "Apply one operation at a time and check that each one is allowed.",
        "Redo {focus} slowly, writing each small operation on its own line. Where does your line first differ?"),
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
    "unevaluated_integral": (
        "Your lines are correct so far, but there is still an integral left to work out.",
        "Your last line still contains an integral sign. Which antiderivative do you know for what is inside it?",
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
    return _fill(tpl[level - 1], focus=d.focus or "this part", outer=d.ctx.get("outer") or d.focus or "this function",
                 wrong=d.ctx.get("wrong") or "your version")


def generic_hint(level: int) -> str:
    return GENERIC[clamp_level(level) - 1]


def incomplete_hint(reason: str, level: int, focus: str = "") -> str:
    tpl = INCOMPLETE.get(reason, INCOMPLETE["not_simplified"])
    return _fill(tpl[clamp_level(level) - 1], focus=focus or "your last line")


def unparseable_hint(level: int, err: str = "") -> str:
    return _fill(UNPARSEABLE[clamp_level(level) - 1], err=err or "the line could not be read")
