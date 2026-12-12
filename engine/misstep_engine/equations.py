"""Equation lines: parsing solution lists and comparing real solution sets."""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import List, Optional, Tuple

import sympy as sp

from . import numeric as nm
from .diagnose import Diag, algebra_diagnosis, factor_sign_diag, make, quad_diag
from .forms import flat_add
from .parse import ParseError, normalize, parse_equation, parse_math, to_latex
from .printer import fmt

_NO_SOLUTION = {"no solution", "no solutions", "no real solution", "no real solutions", "none",
                "empty set", "no sol", "dne", "{}", "∅", "no roots", "no real roots"}


@dataclass
class SolLine:
    kind: str                       # "list" | "empty" | "eq" | "union"
    values: List[sp.Expr] = field(default_factory=list)
    eq: Optional[sp.Eq] = None      # evaluated equation (kind == "eq")
    raw_eq: Optional[sp.Eq] = None  # written form
    decimal: bool = False
    latex: str = ""
    raw_values: List[sp.Expr] = field(default_factory=list)


def _split_top(s: str) -> List[str]:
    parts, depth, cur = [], 0, ""
    for ch in s:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch in ",;" and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    out = []
    for p in parts:
        out.extend(re.split(r"\s+(?:or|and)\s+|\s*∨\s*", p, flags=re.I))
    return [p.strip() for p in out if p.strip()]


def _expand_pm(s: str) -> List[str]:
    s = s.replace("±", "+-")
    i = s.find("+-")
    if i < 0:
        return [s]
    out = []
    for sign in ("+", "-"):
        out.extend(_expand_pm(s[:i] + sign + s[i + 2:]))
    return out


def parse_solve_line(text: str, var: str = "x") -> SolLine:
    s = normalize(text)
    s = s.replace("{", "").replace("}", "")
    low = s.strip().lower().rstrip(".")
    if low in _NO_SOLUTION or re.fullmatch(r"(x|%s)\s*(∈|in)\s*(∅|empty set)" % re.escape(var), low):
        return SolLine("empty", [], latex=r"\text{no solution}")
    pieces = _split_top(s)
    if not pieces:
        raise ParseError("empty input")
    values: List[sp.Expr] = []
    raws: List[sp.Expr] = []
    decimal = False
    list_like = True
    for p in pieces:
        if p.count("=") > 1:
            raise ParseError("an equation needs exactly one '='")
        if "=" in p:
            lhs, rhs = [t.strip() for t in p.split("=")]
            if lhs == var and not re.search(r"\b%s\b" % re.escape(var), rhs):
                src = rhs
            elif rhs == var and not re.search(r"\b%s\b" % re.escape(var), lhs):
                src = lhs
            else:
                list_like = False
                break
        else:
            if not values:
                raise ParseError("write the answer as an equation such as x = 2")
            src = p
        for variant in _expand_pm(src):
            if "." in variant:
                decimal = True
            values.append(parse_math(variant, var))
            try:
                raws.append(parse_math(variant, var, evaluate=False))
            except ParseError:
                raws.append(values[-1])
    if list_like and values:
        # remove duplicates (e.g. x = 3 or x = 3)
        uniq: List[sp.Expr] = []
        for v in values:
            if not any(nm.equal(v, u, var) for u in uniq):
                uniq.append(v)
        lx = r" \text{ or } ".join(f"{var} = {to_latex(v)}" for v in uniq)
        return SolLine("list", uniq, decimal=decimal, latex=lx, raw_values=raws)
    if len(pieces) != 1:
        # several equations joined by "or" (zero-product step): the solution set is the union
        xs = sp.Symbol(var)
        uvals: List[sp.Expr] = []
        raws = []
        for p in pieces:
            e = parse_equation(p, var)
            sset = solve_real(e.lhs - e.rhs, xs)
            if sset.kind != "finite":
                raise ParseError("could not read this as a list of solutions")
            uvals.extend(sset.values)
            raws.append(to_latex(e))
        return SolLine("union", uvals, latex=r" \text{ or } ".join(raws))
    ev = parse_equation(pieces[0], var)
    try:
        raw = parse_equation(pieces[0], var, evaluate=False)
    except Exception:
        raw = ev
    return SolLine("eq", eq=ev, raw_eq=raw, latex=to_latex(raw))


# ---------------------------------------------------------------------------
# Solution sets
# ---------------------------------------------------------------------------

@dataclass
class SolSet:
    kind: str                       # "finite" | "all" | "other" | "unknown"
    values: List[sp.Expr] = field(default_factory=list)


_SET_CACHE: dict = {}


def _solvable(f: sp.Basic, x: sp.Symbol) -> bool:
    if sp.count_ops(f) > 90:
        return False
    if f.has(sp.Derivative) or f.has(sp.Integral):
        return False
    funcs = [a for a in f.atoms(sp.Function) if a.has(x)]
    if funcs:
        # transcendental parts must not be mixed with polynomial parts of x
        dummies = {a: sp.Dummy() for a in funcs}
        rest = f.xreplace(dummies)
        if rest.has(x):
            return False
        for a in funcs:
            for arg in a.args:
                if not (arg.is_polynomial(x) and sp.degree(arg, x) <= 1):
                    return False
    return True


def solve_real(f: sp.Basic, x: sp.Symbol) -> SolSet:
    """Real solutions of f(x) = 0 (poles excluded by solveset)."""
    key = (f, x)
    if key in _SET_CACHE:
        return _SET_CACHE[key]
    res = SolSet("unknown")
    try:
        if not f.has(x):
            res = SolSet("all") if sp.simplify(f) == 0 else SolSet("finite", [])
        elif _solvable(f, x):
            S = sp.solveset(f, x, domain=sp.S.Reals)
            if S == sp.S.Reals:
                res = SolSet("all")
            elif isinstance(S, sp.FiniteSet):
                vals = [v for v in S if v.is_real is not False]
                res = SolSet("finite", vals)
            elif S == sp.S.EmptySet:
                res = SolSet("finite", [])
            elif isinstance(S, sp.ConditionSet):
                res = SolSet("unknown")
            else:
                res = SolSet("other")
    except Exception:
        res = SolSet("unknown")
    if len(_SET_CACHE) > 200:
        _SET_CACHE.clear()
    _SET_CACHE[key] = res
    return res


def _num(v):
    try:
        c = complex(sp.N(v, 20))
        return c.real if abs(c.imag) < 1e-12 else None
    except Exception:
        return None


def compare_sets(a: List[sp.Expr], b: List[sp.Expr], decimal_b: bool = False) -> Tuple[List[sp.Expr], List[sp.Expr]]:
    """Return (in a not in b, in b not in a)."""
    tol = 5e-3 if decimal_b else 1e-8

    def close(u, v):
        nu, nv = _num(u), _num(v)
        if nu is None or nv is None:
            return False
        return abs(nu - nv) <= tol * (1 + abs(nu))

    only_a = [u for u in a if not any(close(u, v) for v in b)]
    only_b = [v for v in b if not any(close(u, v) for u in a)]
    return only_a, only_b


# ---------------------------------------------------------------------------
# Checking one line
# ---------------------------------------------------------------------------

def eq_to_f(eq: sp.Eq) -> sp.Basic:
    return eq.lhs - eq.rhs


def line_eq(line: SolLine, x: sp.Symbol):
    """Equation form of a line (a single value x = v becomes Eq(x, v))."""
    if line.kind == "eq":
        return line.eq, line.raw_eq
    if line.kind == "list" and len(line.values) == 1:
        e = sp.Eq(x, line.values[0], evaluate=False)
        return e, e
    return None, None


def _refine(prev_raw: sp.Eq, prev_ev: sp.Eq, new_ev: sp.Eq, x: sp.Symbol) -> Optional[Diag]:
    """Look for a single algebra slip between two consecutive equations."""
    Lp, Rp = prev_ev.lhs, prev_ev.rhs
    Ln, Rn = new_ev.lhs, new_ev.rhs
    try:
        smp = nm.Sampler(x.name, positive=nm.needs_positive(Lp) or nm.needs_positive(Ln))
        same_r = nm.equal(Rp, Rn, x.name)
        same_l = nm.equal(Lp, Ln, x.name)
        if same_r != same_l:
            # exactly one side changed: look for a slip on that side, else a one-sided operation
            A, B, raw_side = (Lp, Ln, prev_raw.lhs) if same_r else (Rp, Rn, prev_raw.rhs)
            d = algebra_diagnosis(raw_side, A, B, x)
            if d is not None and d.type in ("sign_error", "distribution_error", "exponent_rule_error",
                                            "fraction_error", "arithmetic_slip") and d.site != "scale":
                return d
            return make("invalid_equation_step", 0.7, fmt(prev_ev), site="oneside")
        if not same_r and not same_l:
            vR, vRn = smp.val(Rp), smp.val(Rn)
            vL, vLn = smp.val(Lp), smp.val(Ln)
            if None not in (vR, vRn, vL, vLn):
                c = nm.vec_ratio_const(vRn, vR)
                if c is not None and abs(c - 1) > 1e-9 and abs(c) > 1e-9 and not Rp.has(x) and \
                        not nm.vec_close(vLn, nm.vec_scale(vL, c)) and \
                        nm.equal(sp.diff(Ln, x), c * sp.diff(Lp, x), x.name) is True and len(sp.Add.make_args(sp.expand(Lp))) >= 2:
                    # one side scaled by c, but not every term of the other side was
                    return make("invalid_equation_step", 0.6, fmt(prev_ev))
        if same_r:
            d = algebra_diagnosis(prev_raw.lhs, Lp, Ln, x)
            if d:
                return d
        if nm.equal(Lp, Ln, x.name):
            d = algebra_diagnosis(prev_raw.rhs, Rp, Rn, x)
            if d:
                return d
        fp_ev = Lp - Rp
        fp_raw = sp.Add(prev_raw.lhs, sp.Mul(-1, prev_raw.rhs, evaluate=False), evaluate=False)
        fn = Ln - Rn
        scales = [sp.Integer(1), sp.Integer(-1)]
        try:
            if fp_ev.is_polynomial(x) and fn.is_polynomial(x):
                pp, pn = sp.Poly(fp_ev, x), sp.Poly(fn, x)
                if pp.degree() == pn.degree() and pn.LC() != 0:
                    c = sp.nsimplify(pp.LC() / pn.LC())
                    if c not in scales:
                        scales.append(c)
        except Exception:
            pass
        for c in scales:
            d = algebra_diagnosis(fp_raw, fp_ev, c * fn, x)
            if d:
                return d
    except Exception:
        return None
    return None


def check_line(orig_eq: sp.Eq, orig_set: SolSet, line: SolLine, prev_raw: sp.Eq, prev_ev: sp.Eq,
               x: sp.Symbol, is_last: bool = True) -> Tuple[str, str, Optional[Diag], Optional[dict]]:
    """Returns (status, detail, diag, note); status is 'valid', 'invalid' or 'unverified'."""
    f0 = eq_to_f(orig_eq)
    if line.kind == "eq":
        fl = eq_to_f(line.eq)
        s = nm.Sampler(x.name, positive=nm.needs_positive(fl) or nm.needs_positive(f0))
        v0, vl = s.val(f0), s.val(fl)
        if v0 is not None and vl is not None:
            c = nm.vec_ratio_const(vl, v0)
            if c is not None and abs(c) > 1e-9:
                return "valid", "", None, None
        new_set = solve_real(fl, x)
        vals = new_set.values
        decimal = False
    elif line.kind == "empty":
        new_set = SolSet("finite", [])
        vals, decimal = [], False
    elif line.kind == "union":
        new_set = SolSet("finite", list(line.values))
        vals, decimal = list(line.values), False
    else:
        new_set = SolSet("finite", list(line.values))
        vals, decimal = list(line.values), line.decimal

    if orig_set.kind == "finite" and new_set.kind == "finite":
        lost, gained = compare_sets(orig_set.values, vals, decimal)
        if not lost and not gained:
            return "valid", "", None, None
        is_list = line.kind in ("list", "empty")
        if line.kind == "eq" and prev_ev is not None and line.eq.rhs == 0 and prev_ev.rhs == 0:
            fd = factor_sign_diag(line.raw_eq.lhs, prev_ev.lhs, x)
            if fd is not None:
                return "invalid", "This line does not have the same solutions as the equation before it.", fd, None
        if lost and not gained:
            focus = prev_ev if prev_ev is not None else orig_eq
            d = make("lost_solution", 0.75, fmt(focus), site="eq" if line.kind == "eq" else "list")
            return "invalid", "This line has fewer solutions than the equation before it.", d, None
        if gained and not lost:
            if is_list and not is_last and prev_ev is not None:
                # candidate roots of the previous equation that the student will check next
                pset = solve_real(eq_to_f(prev_ev), x)
                if pset.kind == "finite" and not compare_sets(gained, pset.values, decimal)[0]:
                    note = {"type": "check_roots", "text": "Check each candidate root in the original equation; "
                                                            "some may not be solutions."}
                    return "valid", "", None, note
            if is_list:
                d = make("extraneous_solution", 0.75, fmt(gained[0]))
                return "invalid", "This line lists a value that is not a solution of the original equation.", d, None
            note = {"type": "check_roots", "text": "Squaring or multiplying by an expression can add extra roots: "
                                                    "check every root in the original equation at the end."}
            return "valid", "", None, note
        # changed in both directions
        d = None
        if line.kind == "list" and len(line.values) >= 2 and prev_ev is not None:
            qd = quad_diag(eq_to_f(prev_ev), list(line.values), x)
            if qd is not None:
                return "invalid", "The values on this line do not come from the equation before it.", qd, None
        if lost and gained and len(lost) == len(gained):
            neg, _ = compare_sets([-v for v in lost], gained, decimal)
            if not neg:
                return "invalid", "The values on this line have the wrong signs.", \
                    make("sign_error", 0.75, fmt(prev_ev if prev_ev is not None else orig_eq), site="roots"), None
        new_eq, _ = line_eq(line, x)
        if new_eq is not None and prev_ev is not None:
            d = _refine(prev_raw, prev_ev, new_eq, x)
        if d is None:
            d = make("invalid_equation_step", 0.6, fmt(prev_ev if prev_ev is not None else orig_eq))
        return "invalid", "This line does not have the same solutions as the equation before it.", d, None

    if orig_set.kind == "all" and new_set.kind == "all":
        return "valid", "", None, None
    if orig_set.kind == "other" and new_set.kind == "other":
        try:
            if orig_set == new_set:
                return "valid", "", None, None
        except Exception:
            pass
    return "unverified", "", None, {"type": "unverified", "text": "I could not fully verify this line automatically."}


def isolated(line: SolLine) -> bool:
    return line.kind in ("list", "empty")
