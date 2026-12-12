"""Diagnosis: given an invalid line, find which known mistake explains it.

Every hypothesis is a concrete symbolic/numeric test:

* Rule slips (derivatives, antiderivatives) are found by *error injection*: a
  small recursive differentiator/integrator produces the correct result plus every
  variant with exactly one deviation (power rule slip, missing chain factor, ...).
  If the student's line matches a variant, that variant's site is the diagnosis.
* Algebra slips (sign, dropped term, distribution, exponents, fractions,
  arithmetic) are tested against the previous valid line using vectors of
  sampled values, so "difference equals minus one term" costs almost nothing.

Explanations name the rule and the place but never print the corrected expression.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

import sympy as sp

from . import numeric as nm
from .forms import flat_add, flat_mul
from .printer import fmt

LABELS = {
    "sign_error": "Sign slip",
    "arithmetic_slip": "Arithmetic slip",
    "distribution_error": "Distribution error",
    "exponent_rule_error": "Exponent rule error",
    "fraction_error": "Fraction error",
    "dropped_term": "Dropped term",
    "power_rule_error": "Power rule slip",
    "missing_chain_rule": "Missing chain rule",
    "product_rule_error": "Product rule error",
    "quotient_rule_error": "Quotient rule error",
    "trig_derivative_error": "Trig derivative slip",
    "exp_log_error": "Exp/log rule slip",
    "integration_error": "Antiderivative error",
    "invalid_equation_step": "Unbalanced equation step",
    "lost_solution": "Lost a solution",
    "extraneous_solution": "Extra solution",
    "unknown": "Something changed",
}

# (type, site) -> explanation template. Fields: focus, wrong, outer. Never the corrected result.
EXPLAIN: Dict[Tuple[str, Optional[str]], str] = {
    ("sign_error", "whole"): "The whole line has the opposite sign of what it should have.",
    ("sign_error", None): "The sign of the term {focus} looks wrong.",
    ("sign_error", "dsign"): "The sign of the derivative of the term {focus} looks wrong.",
    ("dropped_term", None): "The term {focus} from the line before is missing here.",
    ("dropped_term", "factor"): "The factor {focus} from the line before is missing here.",
    ("arithmetic_slip", "const"): "A number in this line is off by a fixed amount, check the arithmetic near {focus}.",
    ("arithmetic_slip", "coeff"): "The coefficient of {focus} does not match what the step should give.",
    ("arithmetic_slip", "scale"): "The whole line is off by a constant numeric factor.",
    ("distribution_error", None): "When {focus} is multiplied out, the factor has to reach every term inside the brackets.",
    ("distribution_error", "power"): "{focus} is a power of a sum, which is not the same as the sum of the powers.",
    ("exponent_rule_error", None): "The exponents in {focus} were combined with the wrong rule.",
    ("exponent_rule_error", "power"): "The power of a power in {focus} was simplified with the wrong rule.",
    ("exponent_rule_error", "add"): "The powers in {focus} cannot be merged by adding exponents when they are added, not multiplied.",
    ("fraction_error", "add"): "The fractions in {focus} were added in the wrong way.",
    ("fraction_error", "cancel"): "In {focus} something was cancelled that is not a common factor of the whole numerator.",
    ("power_rule_error", None): "The derivative of {focus} does not follow the power rule.",
    ("power_rule_error", "wrote"): "The derivative of {focus} was written as {wrong}, which does not follow the power rule.",
    ("missing_chain_rule", None): "The derivative of the inner part {focus} is missing as a factor.",
    ("product_rule_error", None): "The product rule was not applied correctly to {focus}.",
    ("quotient_rule_error", None): "The quotient rule was not applied correctly to {focus}.",
    ("trig_derivative_error", None): "The derivative of {outer} was written with the wrong sign or the wrong trig function.",
    ("exp_log_error", None): "The derivative of {focus} does not follow the exp/log rule.",
    ("exp_log_error", "chain"): "The inner derivative of {focus} is missing from the exp/log derivative.",
    ("integration_error", None): "The antiderivative of {focus} does not follow the integration rule.",
    ("integration_error", "const"): "The antiderivative of a constant needs the variable, check {focus}.",
    ("integration_error", "chain"): "The antiderivative of {focus} needs a factor for the inner linear part.",
    ("integration_error", "int-sign"): "Differentiating this line gives the wrong sign for {focus}.",
    ("integration_error", "int-dropped"): "Differentiating this line shows the antiderivative of {focus} is missing.",
    ("integration_error", "int-arith"): "Differentiating this line gives a constant factor off near {focus}.",
    ("integration_error", "scale"): "Differentiating this line gives a constant multiple of the integrand, check the constant factors.",
    ("invalid_equation_step", None): "This step changed the equation: the new line does not have the same solutions as the one before it.",
    ("lost_solution", None): "This line has fewer solutions than the equation before it, so a solution was lost in this step.",
    ("extraneous_solution", None): "The value {focus} is listed as a solution, but it does not satisfy the original equation.",
    ("unknown", None): "This line is not equivalent to the one before, but no single familiar slip explains it.",
}


@dataclass
class Diag:
    type: str
    confidence: float
    focus: str
    explanation: str
    site: Optional[str] = None
    ctx: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {
            "type": self.type,
            "label": LABELS.get(self.type, self.type),
            "confidence": round(float(self.confidence), 2),
            "explanation": self.explanation,
            "focus": self.focus,
        }


def make(type_: str, conf: float, focus, site: Optional[str] = None, wrong=None, outer=None) -> Diag:
    f = fmt(focus) if not isinstance(focus, str) else focus
    w = fmt(wrong) if wrong is not None and not isinstance(wrong, str) else (wrong or "")
    o = outer or f
    tpl = EXPLAIN.get((type_, site)) or EXPLAIN.get((type_, None)) or EXPLAIN[("unknown", None)]
    text = tpl.format(focus=f, wrong=w, outer=o)
    return Diag(type_, conf, f, text, site, {"wrong": w, "outer": o})


# --------------------------------------------------------------------------
# Derivative variants (single injected error)
# --------------------------------------------------------------------------
Meta = dict
VarList = List[Tuple[sp.Basic, Meta]]


def _m(type_, site, focus, wrong=None, outer=None) -> Meta:
    return {"type": type_, "site": site, "focus": focus, "wrong": wrong, "outer": outer}


def _prod(items):
    return sp.Mul(*items)


def _dv_outer(f: sp.Basic, x):
    """Outer derivative table: returns (u, F'(u), [(wrong F'(u), type, site)], is_explog, name)."""
    u = f.args[0]
    if isinstance(f, sp.sin):
        return u, sp.cos(u), [(-sp.cos(u), "trig_derivative_error", "sign"), (sp.sin(u), "trig_derivative_error", "kept"),
                              (-sp.sin(u), "trig_derivative_error", "kept")], False, "sin"
    if isinstance(f, sp.cos):
        return u, -sp.sin(u), [(sp.sin(u), "trig_derivative_error", "sign"), (sp.cos(u), "trig_derivative_error", "kept"),
                               (-sp.cos(u), "trig_derivative_error", "kept")], False, "cos"
    if isinstance(f, sp.tan):
        return u, sp.sec(u) ** 2, [(sp.sec(u), "trig_derivative_error", "square"), (-sp.sec(u) ** 2, "trig_derivative_error", "sign"),
                                   (sp.tan(u), "trig_derivative_error", "kept")], False, "tan"
    if isinstance(f, sp.sec):
        return u, sp.sec(u) * sp.tan(u), [(-sp.sec(u) * sp.tan(u), "trig_derivative_error", "sign"),
                                          (sp.sec(u) ** 2, "trig_derivative_error", "kept")], False, "sec"
    if isinstance(f, sp.csc):
        return u, -sp.csc(u) * sp.cot(u), [(sp.csc(u) * sp.cot(u), "trig_derivative_error", "sign")], False, "csc"
    if isinstance(f, sp.cot):
        return u, -sp.csc(u) ** 2, [(sp.csc(u) ** 2, "trig_derivative_error", "sign"), (-sp.csc(u), "trig_derivative_error", "kept")], False, "cot"
    if isinstance(f, sp.exp):
        return u, sp.exp(u), [(u * sp.exp(u - 1), "exp_log_error", "power")], True, "e^"
    if isinstance(f, sp.log) and len(f.args) == 1:
        return u, 1 / u, [(sp.Integer(1), "exp_log_error", "one"), (u, "exp_log_error", "inv"),
                          (1 / u ** 2, "exp_log_error", "sq")], True, "ln"
    t = sp.Dummy("t")
    try:
        fp = sp.diff(type(f)(t), t).subs(t, u)
    except Exception:
        return u, None, [], False, type(f).__name__
    return u, fp, [], False, type(f).__name__


def dv(f: sp.Basic, x: sp.Symbol) -> Tuple[sp.Basic, VarList]:
    """Correct derivative of f plus variants that each contain exactly one slip."""
    if not f.has(x):
        return sp.Integer(0), []
    if f == x:
        return sp.Integer(1), []
    if isinstance(f, sp.Add):
        parts = [dv(a, x) for a in f.args]
        vs: VarList = []
        for i, (a, (c, sub)) in enumerate(zip(f.args, parts)):
            rest = sp.Add(*[p[0] for j, p in enumerate(parts) if j != i])
            for e, m in sub:
                vs.append((rest + e, m))
            if c != 0:
                vs.append((rest - c, _m("sign_error", "dsign", a)))
            if a == x:
                vs.append((rest + x, _m("power_rule_error", "exp", a, x)))
        return sp.Add(*[p[0] for p in parts]), vs
    if isinstance(f, sp.Mul):
        consts = [a for a in f.args if not a.has(x)]
        deps = [a for a in f.args if a.has(x)]
        k = _prod(consts)
        negp = [a for a in deps if isinstance(a, sp.Pow) and a.exp.is_negative]
        if negp:
            return _dv_quotient(f, k, [a for a in deps if a not in negp], [sp.Pow(a.base, -a.exp) for a in negp], x)
        if len(deps) == 1:
            c, sub = dv(deps[0], x)
            vs = []
            for e, m in sub:
                m2 = dict(m)
                if m.get("focus") == deps[0] and k != 1:
                    m2["focus"] = f
                    if m.get("wrong") is not None:
                        m2["wrong"] = k * m["wrong"]
                vs.append((k * e, m2))
            if deps[0] == x and k != 1:
                vs.append((k * x, _m("power_rule_error", "exp", f, k * x)))
            return k * c, vs
        return _dv_product(f, k, deps, x)
    if isinstance(f, sp.Pow):
        b, n = f.args
        if not n.has(x):
            c, sub = dv(b, x)
            vs = [(n * b ** (n - 1) * e, m) for e, m in sub]
            wrongs = [(n * b ** n, "exp"), (b ** (n - 1), "coef"), (n * b ** (n + 1), "raised")]
            if n != -1:
                wrongs.append((b ** (n + 1) / (n + 1), "integrated"))
            for w, site in wrongs:
                vs.append((w * c, _m("power_rule_error", site, f, w * c)))
            if b != x:
                vs.append((n * b ** (n - 1), _m("missing_chain_rule", "pow", b, outer="the power")))
            return n * b ** (n - 1) * c, vs
        if not b.has(x):
            c, sub = dv(n, x)
            lnb = sp.log(b)
            vs = [(f * lnb * e, m) for e, m in sub]
            vs.append((f * c, _m("exp_log_error", "nolog", f)))
            vs.append((n * b ** (n - 1) * c, _m("exp_log_error", "power", f)))
            if n != x:
                vs.append((f * lnb, _m("exp_log_error", "chain", n)))
            return f * lnb * c, vs
        return sp.diff(f, x), []
    if isinstance(f, sp.Function) and len(f.args) >= 1:
        u, fp, wrongs, explog, name = _dv_outer(f, x)
        c, sub = dv(u, x)
        if fp is None:
            return sp.diff(f, x), []
        vs = [(fp * e, m) for e, m in sub]
        for w, typ, site in wrongs:
            vs.append((w * c, _m(typ, site, f, w * c, outer=name)))
        if u != x:
            if explog:
                vs.append((fp, _m("exp_log_error", "chain", u, outer=name)))
            else:
                vs.append((fp, _m("missing_chain_rule", "fn", u, outer=name)))
        return fp * c, vs
    return sp.diff(f, x), []


def _dv_product(f, k, deps, x):
    ds = [dv(a, x) for a in deps]
    n = len(deps)
    terms = []
    for i in range(n):
        terms.append(ds[i][0] * _prod([deps[j] for j in range(n) if j != i]))
    correct = k * sp.Add(*terms)
    focus = _prod(deps)
    vs: VarList = []
    for i, (_, sub) in enumerate(ds):
        for e, m in sub:
            rest = [terms[j] for j in range(n) if j != i]
            t_i = e * _prod([deps[j] for j in range(n) if j != i])
            vs.append((k * (sp.Add(*rest) + t_i), m))
    vs.append((k * _prod([d[0] for d in ds]), _m("product_rule_error", "primes", focus)))
    for i in range(n):
        vs.append((k * terms[i], _m("product_rule_error", "one", focus)))
    if n == 2:
        vs.append((k * (terms[0] - terms[1]), _m("product_rule_error", "minus", focus)))
        vs.append((k * (terms[1] - terms[0]), _m("product_rule_error", "minus", focus)))
    return correct, vs


def _dv_quotient(f, k, num_f, den_f, x):
    N, Dn = _prod(num_f), _prod(den_f)
    dN, subN = dv(N, x) if N.has(x) else (sp.Integer(0), [])
    dD, subD = dv(Dn, x)
    correct = k * (dN * Dn - N * dD) / Dn ** 2
    focus = f / k if k != 1 else f
    vs: VarList = []
    for e, m in subN:
        vs.append((k * (e * Dn - N * dD) / Dn ** 2, m))
    for e, m in subD:
        vs.append((k * (dN * Dn - N * e) / Dn ** 2, m))
    qm = _m("quotient_rule_error", None, focus)
    vs.append((k * (N * dD - dN * Dn) / Dn ** 2, qm))
    vs.append((k * (dN * Dn - N * dD) / Dn, qm))
    vs.append((k * (dN * Dn + N * dD) / Dn ** 2, qm))
    if dD != 0:
        vs.append((k * dN / dD, qm))
    vs.append((k * (dN * Dn - dD) / Dn ** 2, qm))
    return correct, vs


# --------------------------------------------------------------------------
# Integration variants
# --------------------------------------------------------------------------

def _linear(u, x):
    """If u = a*x + b with numeric a, return a, else None."""
    try:
        a = sp.diff(u, x)
        if a.has(x) or a == 0:
            return None
        if sp.expand(u - a * x).has(x):
            return None
        return a
    except Exception:
        return None


def iv(g: sp.Basic, x: sp.Symbol) -> Optional[Tuple[sp.Basic, VarList]]:
    """Antiderivative (no constant) of g plus single-slip variants, or None if unsupported."""
    if not g.has(x):
        return g * x, [(g, _m("integration_error", "const", g))]
    if isinstance(g, sp.Add):
        parts = [iv(a, x) for a in g.args]
        if any(p is None for p in parts):
            return None
        vs: VarList = []
        for i, (c, sub) in enumerate(parts):
            rest = sp.Add(*[p[0] for j, p in enumerate(parts) if j != i])
            for e, m in sub:
                vs.append((rest + e, m))
        return sp.Add(*[p[0] for p in parts]), vs
    if isinstance(g, sp.Mul):
        consts = [a for a in g.args if not a.has(x)]
        deps = [a for a in g.args if a.has(x)]
        k = _prod(consts)
        if len(deps) != 1:
            return None
        r = iv(deps[0], x)
        if r is None:
            return None
        c, sub = r
        vs = []
        for e, m in sub:
            m2 = dict(m)
            if m.get("focus") == deps[0] and k != 1:
                m2["focus"] = g
            vs.append((k * e, m2))
        if k != 1:
            vs.append((c, _m("integration_error", None, g)))
            vs.append((k * k * c, _m("integration_error", None, g)))
        return k * c, vs
    if g == x or isinstance(g, sp.Pow):
        b, n = (x, sp.Integer(1)) if g == x else g.args
        if n.has(x):
            if not b.has(x) and b != sp.E:
                u = n
                a = _linear(u, x)
                if a is not None:
                    return g / (a * sp.log(b)), [(g / sp.log(b), _m("integration_error", "chain", g)),
                                                 (g / a, _m("integration_error", None, g))]
            return None
        a = _linear(b, x)
        if a is None:
            return None
        if n == -1:
            vs = [(sp.log(b), _m("integration_error", "chain", g))] if a != 1 else []
            vs.append((-1 / b ** 2 / a, _m("integration_error", None, g)))
            return sp.log(b) / a, vs
        F = b ** (n + 1) / ((n + 1) * a)
        vs = [(b ** (n + 1) / (n + 1) * (1 if a == 1 else 1), _m("integration_error", "chain", g))] if a != 1 else []
        vs += [(b ** (n + 1) / a, _m("integration_error", None, g)),
               (b ** (n + 1) / (n * a), _m("integration_error", None, g)),
               (n * b ** (n - 1) / a, _m("integration_error", None, g)),
               (b ** n / ((n + 1) * a), _m("integration_error", None, g)),
               (b ** n / a, _m("integration_error", None, g))]
        return F, vs
    if isinstance(g, (sp.sin, sp.cos, sp.exp)):
        u = g.args[0]
        a = _linear(u, x)
        if a is None:
            return None
        if isinstance(g, sp.sin):
            F = -sp.cos(u) / a
            wrong = [(sp.cos(u) / a, None), (-sp.cos(u), "chain"), (-a * sp.cos(u), None)]
        elif isinstance(g, sp.cos):
            F = sp.sin(u) / a
            wrong = [(-sp.sin(u) / a, None), (sp.sin(u), "chain"), (a * sp.sin(u), None)]
        else:
            F = sp.exp(u) / a
            wrong = [(sp.exp(u), "chain"), (a * sp.exp(u), None), (u * sp.exp(u) / a, None)]
        vs = []
        for w, site in wrong:
            if site == "chain" and a == 1:
                continue
            vs.append((w, _m("integration_error", site, g)))
        return F, vs
    return None


# --------------------------------------------------------------------------
# Matching helpers
# --------------------------------------------------------------------------

def _match_variants(variants: VarList, sampler: nm.Sampler, vb, up_to_const=False, skip=None, limit=160):
    seen = set()
    n = 0
    for e, m in variants:
        if e in seen:
            continue
        seen.add(e)
        n += 1
        if n > limit:
            break
        ve = sampler.val(e)
        if ve is None:
            continue
        if up_to_const:
            if nm.vec_const(nm.vec_sub(vb, ve)) is not None:
                return e, m
        elif nm.vec_close(vb, ve):
            return e, m
    return None


def _diag_from_meta(m: Meta, conf=0.85) -> Diag:
    typ, site = m["type"], m["site"]
    wrong = m.get("wrong")
    if typ == "power_rule_error" and wrong is not None:
        site = "wrote"
    if (typ, site) not in EXPLAIN:
        site = None if (typ, None) in EXPLAIN else site
    d = make(typ, conf, m["focus"], site=site, wrong=wrong, outer=m.get("outer"))
    d.site = m["site"]
    d.ctx["meta"] = {"site": m["site"]}
    return d


def rule_diagnosis(ptype: str, expr: sp.Basic, bad: sp.Basic, x: sp.Symbol) -> Optional[Diag]:
    """Error-injection diagnosis for derivative / integral problems."""
    s = nm.Sampler(x.name, positive=nm.needs_positive(expr) or nm.needs_positive(bad))
    if ptype == "derivative":
        correct, vs = dv(expr, x)
        vb = s.val(nm.safe_doit(bad))
        if vb is None:
            return None
        hit = _match_variants(vs, s, vb)
        if hit:
            return _diag_from_meta(hit[1])
        return None
    if ptype == "integral":
        r = iv(expr, x)
        if r is None:
            return None
        correct, vs = r
        b0 = bad.subs(sp.Symbol("C"), 0)
        vb = s.val(b0)
        if vb is None:
            return None
        hit = _match_variants(vs, s, vb, up_to_const=True)
        if hit:
            return _diag_from_meta(hit[1])
    return None


# --------------------------------------------------------------------------
# Algebra hypotheses (previous valid line R -> bad line B)
# --------------------------------------------------------------------------

def _terms(raw: sp.Basic, ev: sp.Basic) -> List[sp.Basic]:
    seen, out = set(), []
    cand = flat_add(raw) if isinstance(raw, sp.Add) else []
    try:
        cand = cand + list(sp.Add.make_args(sp.expand(ev)))
    except Exception:
        pass
    for t in cand:
        if t not in seen and not t.is_zero:
            seen.add(t)
            out.append(t)
    return out[:14]


def _neg(vec):
    return nm.vec_scale(vec, -1.0)


def _structural_candidates(raw: sp.Basic):
    """Yield (type, site, focus, wrong_node_replacement_expr) from the written form."""
    nodes = []
    stack = [raw]
    while stack:
        n = stack.pop()
        nodes.append(n)
        if isinstance(n, (sp.Add, sp.Mul, sp.Pow)):
            stack.extend(n.args)
    cands = []
    for n in nodes[:60]:
        if isinstance(n, sp.Mul):
            fac = flat_mul(n)
            adds = [f for f in fac if isinstance(f, sp.Add)]
            others = [f for f in fac if not isinstance(f, sp.Add)]
            # distribution: factor times a sum, distributed to one term only
            if len(adds) == 1 and others and not all(o.is_Number and o == 1 for o in others):
                a = adds[0]
                terms = flat_add(a)
                if 2 <= len(terms) <= 5:
                    o = _prod(others)
                    for i in range(len(terms)):
                        wrong = sp.Add(*[(o * t if j == i else t) for j, t in enumerate(terms)])
                        cands.append(("distribution_error", None, n, n, wrong))
            # same base powers multiplied: exponents multiplied instead of added
            bases: Dict[sp.Basic, list] = {}
            for f in fac:
                if isinstance(f, sp.Pow) and f.exp.is_number:
                    bases.setdefault(f.base, []).append(f.exp)
                elif isinstance(f, sp.Symbol):
                    bases.setdefault(f, []).append(sp.Integer(1))
            for b, exps in bases.items():
                if len(exps) >= 2:
                    rest = [f for f in fac if not ((isinstance(f, sp.Pow) and f.base == b) or f == b)]
                    prod_e = sp.Mul(*exps)
                    cands.append(("exponent_rule_error", None, sp.Mul(*[b ** e for e in exps], evaluate=False), n,
                                  _prod(rest) * b ** prod_e))
            # cancelling across a sum: (t1 + t2)/D
            try:
                nu, de = sp.fraction(n)
            except Exception:
                nu, de = n, sp.Integer(1)
            if isinstance(nu, sp.Add) and de != 1 and not isinstance(de, sp.Add):
                terms = flat_add(nu)
                for t in terms:
                    q = sp.cancel(t / de)
                    rest = nu - t
                    cands.append(("fraction_error", "cancel", n, n, rest))
                    cands.append(("fraction_error", "cancel", n, n, rest + q))
        if isinstance(n, sp.Pow):
            b, e = n.args
            if isinstance(b, sp.Add) and e.is_Integer and e > 1:
                cands.append(("distribution_error", "power", n, n, sp.Add(*[t ** e for t in flat_add(b)])))
            if isinstance(b, sp.Pow) and b.exp.is_number and e.is_number:
                cands.append(("exponent_rule_error", "power", n, n, b.base ** (b.exp + e)))
        if isinstance(n, sp.Add):
            terms = flat_add(n)
            # a/b + c/d -> (a+c)/(b+d)
            fr = []
            for i, t in enumerate(terms):
                nu, de = sp.fraction(t)
                if de != 1:
                    fr.append((i, nu, de))
            for p in range(len(fr)):
                for q in range(p + 1, len(fr)):
                    i, n1, d1 = fr[p]
                    j, n2, d2 = fr[q]
                    wrong_pair = (n1 + n2) / (d1 + d2)
                    rest = [t for k, t in enumerate(terms) if k not in (i, j)]
                    focus = sp.Add(terms[i], terms[j], evaluate=False)
                    cands.append(("fraction_error", "add", focus, n, sp.Add(*rest) + wrong_pair))
            # x^a + x^b -> x^(a+b)
            pw = {}
            for i, t in enumerate(terms):
                if isinstance(t, sp.Pow) and t.exp.is_number and t.base.free_symbols:
                    pw.setdefault(t.base, []).append((i, t.exp))
                elif isinstance(t, sp.Symbol):
                    pw.setdefault(t, []).append((i, sp.Integer(1)))
            for b, lst in pw.items():
                if len(lst) >= 2:
                    (i, e1), (j, e2) = lst[0], lst[1]
                    rest = [t for k, t in enumerate(terms) if k not in (i, j)]
                    cands.append(("exponent_rule_error", "add", sp.Add(terms[i], terms[j], evaluate=False), n,
                                  sp.Add(*rest) + b ** (e1 + e2)))
    return cands


def algebra_diagnosis(raw: sp.Basic, ev: sp.Basic, bad: sp.Basic, x: sp.Symbol) -> Optional[Diag]:
    """Explain bad as one slip applied to the previous valid line (raw = written form, ev = value)."""
    s = nm.Sampler(x.name, positive=nm.needs_positive(ev) or nm.needs_positive(bad))
    vr, vb = s.val(ev), s.val(bad)
    if vr is None or vb is None:
        return None
    d = nm.vec_sub(vb, vr)
    if nm.vec_close(vb, _neg(vr)) and not nm.vec_is_zero(vr):
        return make("sign_error", 0.8, raw, site="whole")
    # structural rewrites of the written form
    try:
        for typ, site, focus, node, wrong in _structural_candidates(raw):
            cand = raw.xreplace({node: wrong})
            vc = s.val(cand)
            if vc is not None and nm.vec_close(vb, vc):
                return make(typ, 0.8, focus, site=site)
    except Exception:
        pass
    terms = _terms(raw, ev)
    tv = [(t, s.val(t)) for t in terms]
    for t, v in tv:
        if v is not None and nm.vec_close(d, nm.vec_scale(v, -2.0)) and not nm.vec_is_zero(v):
            return make("sign_error", 0.8, t)
    for t, v in tv:
        if v is not None and nm.vec_close(d, _neg(v)) and not nm.vec_is_zero(v):
            return make("dropped_term", 0.75, t)
    # dropped factor
    if isinstance(ev, sp.Mul):
        for f in flat_mul(ev):
            if not f.has(x):
                continue
            vf = s.val(f)
            if vf is not None and not nm.vec_is_zero(vf):
                q = [None if (a is None or b is None or abs(b) < 1e-9) else a / b for a, b in zip(vr, vf)]
                if nm.vec_close(vb, q):
                    return make("dropped_term", 0.55, f, site="factor")
    c = nm.vec_const(d)
    if c is not None and abs(c) > 1e-9:
        consts = [t for t in terms if not t.has(x) and not t.free_symbols]
        return make("arithmetic_slip", 0.65, consts[0] if consts else raw, site="const")
    for t, v in tv:
        if v is not None and t.has(x):
            c = nm.vec_ratio_const(d, v)
            if c is not None and abs(c) > 1e-9:
                return make("arithmetic_slip", 0.6, t, site="coeff")
    k = nm.vec_ratio_const(vb, vr)
    if k is not None and abs(abs(k) - 1) > 1e-9 and abs(k) > 1e-9:
        return make("arithmetic_slip", 0.5, raw, site="scale")
    return None


def unknown(ref_text: str) -> Diag:
    return make("unknown", 0.2, ref_text)
