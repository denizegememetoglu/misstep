"""Fast numeric equivalence: sample points, evaluate with mpmath, compare vectors.

The same Sampler is reused by the diagnosis code, which does cheap vector
algebra on term values (for example "difference equals minus one term").
"""
from __future__ import annotations

import random
import zlib
from typing import Dict, List, Optional

import mpmath
import sympy as sp

# Ranges cycled through when drawing sample points for the main variable.
_RANGES = [(-3.0, 3.0), (0.2, 5.0), (-0.95, 0.95), (-10.0, 10.0), (0.05, 2.0), (1.0, 8.0)]
_POS_RANGES = [(0.2, 5.0), (0.05, 2.0), (1.0, 8.0), (-3.0, 3.0), (0.5, 3.0), (-10.0, 10.0)]
N_POINTS = 24
MIN_USABLE = 4
REL_TOL = 1e-7

_LAMBDA_CACHE: Dict[tuple, object] = {}


def real_symbol_map(expr: sp.Basic) -> sp.Basic:
    """Return expr with every plain Symbol replaced by a real one (for diff of Abs etc.)."""
    mapping = {s: sp.Symbol(s.name, real=True) for s in expr.free_symbols if isinstance(s, sp.Symbol)}
    return expr.xreplace(mapping)


def _back(expr: sp.Basic, like: sp.Basic) -> sp.Basic:
    mapping = {sp.Symbol(s.name, real=True): sp.Symbol(s.name) for s in expr.free_symbols
               if isinstance(s, sp.Symbol)}
    return expr.xreplace(mapping)


def safe_doit(expr: sp.Basic) -> sp.Basic:
    """Evaluate Derivative objects with the variable treated as real (so Abs works)."""
    if not expr.has(sp.Derivative):
        return expr
    try:
        r = real_symbol_map(expr)
        return _back(r.doit(), expr)
    except Exception:
        try:
            return expr.doit()
        except Exception:
            return expr


def safe_diff(expr: sp.Basic, var: sp.Symbol) -> sp.Basic:
    expr = safe_doit(expr)
    xr = sp.Symbol(var.name, real=True)
    r = real_symbol_map(expr)
    return _back(sp.diff(r, xr), expr)


def needs_positive(expr: sp.Basic) -> bool:
    if expr.has(sp.log) or expr.has(sp.asin) or expr.has(sp.acos):
        return True
    for p in expr.atoms(sp.Pow):
        if not p.exp.is_integer:
            return True
    return False


def _compile(expr: sp.Basic, syms: tuple):
    key = (expr, syms)
    fn = _LAMBDA_CACHE.get(key)
    if fn is None:
        if len(_LAMBDA_CACHE) > 600:
            _LAMBDA_CACHE.clear()
        fn = sp.lambdify(syms, expr, modules="mpmath")
        _LAMBDA_CACHE[key] = fn
    return fn


class Sampler:
    """Deterministic sample points; evaluates expressions into lists (None = unusable)."""

    def __init__(self, var: str = "x", positive: bool = False, n: int = N_POINTS):
        self.var = var
        self.n = n
        self.positive = positive
        ranges = _POS_RANGES if positive else _RANGES
        rnd = random.Random(zlib.crc32(var.encode()) ^ 0x5EED)
        self.points: Dict[str, List[float]] = {}
        pts = []
        for k in range(n):
            lo, hi = ranges[k % len(ranges)]
            pts.append(round(rnd.uniform(lo, hi), 6))
        self.points[var] = pts
        self._cache: Dict[sp.Basic, List[Optional[float]]] = {}

    def _pts_for(self, name: str) -> List[float]:
        if name not in self.points:
            rnd = random.Random(zlib.crc32(name.encode()) ^ 0xC0DE)
            self.points[name] = [round(rnd.uniform(-3.0, 3.0), 6) for _ in range(self.n)]
        return self.points[name]

    def val(self, expr: sp.Basic) -> Optional[List[Optional[float]]]:
        """Values of expr at every sample point; None if it cannot be evaluated at all."""
        expr = sp.sympify(expr)
        if expr in self._cache:
            return self._cache[expr]
        out: Optional[List[Optional[float]]]
        try:
            if expr.has(sp.Derivative) or expr.has(sp.Integral) or expr.has(sp.Function("f")):
                out = None
            else:
                syms = tuple(sorted(expr.free_symbols, key=lambda s: s.name))
                fn = _compile(expr, syms)
                cols = [self._pts_for(s.name) for s in syms]
                out = []
                for k in range(self.n):
                    out.append(_eval_point(fn, [c[k] for c in cols]))
        except Exception:
            out = None
        self._cache[expr] = out
        return out


def _eval_point(fn, args) -> Optional[float]:
    try:
        v = fn(*[mpmath.mpf(a) for a in args])
        c = complex(v)
    except (ZeroDivisionError, ValueError, OverflowError, TypeError, ArithmeticError):
        return None
    except Exception:
        return None
    if c != c or abs(c) > 1e15:
        return None
    if abs(c.imag) > 1e-9 * (1.0 + abs(c.real)):
        return None
    return c.real


def usable(*vecs) -> List[int]:
    idx = []
    for k in range(len(vecs[0])):
        if all(v[k] is not None for v in vecs):
            idx.append(k)
    return idx


def vec_close(a, b, idx=None) -> Optional[bool]:
    """True/False if comparable at >= MIN_USABLE points, None otherwise."""
    if a is None or b is None:
        return None
    idx = usable(a, b) if idx is None else idx
    if len(idx) < MIN_USABLE:
        return None
    for k in idx:
        if abs(a[k] - b[k]) > REL_TOL * (1.0 + max(abs(a[k]), abs(b[k]))):
            return False
    return True


def vec_sub(a, b):
    return [None if (x is None or y is None) else x - y for x, y in zip(a, b)]


def vec_scale(a, c):
    return [None if x is None else x * c for x in a]


def vec_ratio_const(d, t, idx=None):
    """If d = c * t at every usable point (t not ~0), return c, else None."""
    if d is None or t is None:
        return None
    idx = usable(d, t) if idx is None else idx
    pairs = [(d[k], t[k]) for k in idx if abs(t[k]) > 1e-6]
    if len(pairs) < MIN_USABLE:
        return None
    c = pairs[0][0] / pairs[0][1]
    for dv, tv in pairs:
        if abs(dv - c * tv) > REL_TOL * 10 * (1.0 + abs(dv) + abs(c * tv)):
            return None
    return c


def vec_const(d, idx=None):
    """If d is the same value at every usable point, return it."""
    if d is None:
        return None
    idx = usable(d) if idx is None else idx
    if len(idx) < MIN_USABLE:
        return None
    c = d[idx[0]]
    for k in idx:
        if abs(d[k] - c) > REL_TOL * 10 * (1.0 + abs(c)):
            return None
    return c


def vec_is_zero(d, idx=None) -> bool:
    c = vec_const(d, idx)
    return c is not None and abs(c) <= 1e-8


def equal(a, b, var: str = "x") -> Optional[bool]:
    """Numeric equivalence of two expressions. True / False / None (could not decide)."""
    a = safe_doit(sp.sympify(a))
    b = safe_doit(sp.sympify(b))
    if a == b:
        return True
    if a.has(sp.Derivative) or b.has(sp.Derivative):
        return None
    free = a.free_symbols | b.free_symbols
    if not free:
        return _const_equal(a, b)
    s = Sampler(var, positive=needs_positive(a) or needs_positive(b))
    va, vb = s.val(a), s.val(b)
    r = vec_close(va, vb)
    if r is None and va is not None and vb is not None:
        idx = usable(va, vb)
        # a single clear counterexample is enough to say "different"
        for k in idx:
            if abs(va[k] - vb[k]) > 1e-4 * (1.0 + max(abs(va[k]), abs(vb[k]))):
                return False
    if r is None:
        return _symbolic_equal(a, b)
    return r


def _const_equal(a, b) -> Optional[bool]:
    try:
        d = sp.N(a - b, 30)
        if d.is_number and d.is_real is not False:
            scale = 1 + abs(sp.N(a, 30)) if sp.N(a, 30).is_real else 1
            return bool(abs(d) <= 1e-12 * scale)
        if d.is_number:
            return bool(abs(d) <= 1e-12)
    except Exception:
        pass
    return None


def _symbolic_equal(a, b) -> Optional[bool]:
    """Bounded symbolic fallback when too few sample points are usable."""
    try:
        d = a - b
        if sp.count_ops(d) > 120:
            return None
        for fn in (sp.expand, sp.cancel, sp.trigsimp):
            if fn(d) == 0:
                return True
        if sp.simplify(d) == 0:
            return True
        return None
    except Exception:
        return None
