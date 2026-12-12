"""Canonical parser: student-typed ASCII math -> SymPy.

This module is the single source of truth for how Misstep reads math. The
engine, the data validators and the evaluation harness all import it, so a
string means the same thing everywhere.

Input conventions (see docs/CONTRACT.md):
  * ``^`` is a power, ``**`` also works.
  * Implicit multiplication: ``2x``, ``x sin(x)``, ``(x+1)(x-1)``, ``3(x+2)``.
  * Function application without parentheses for single symbols: ``sin x``.
  * ``e`` is Euler's number, ``pi`` is pi, ``ln`` and ``log`` are natural log,
    ``log10`` is base 10, ``sqrt``, ``abs``, ``exp`` and the usual trig and
    hyperbolic functions are available.
  * ``C`` is reserved for the constant of integration.
  * ``d/dx(...)`` (or ``d/dx[...]``) is an unevaluated derivative with respect
    to the problem variable.
  * ``±`` / ``+-`` are expanded by the equation layer, not here.

Pure Python + SymPy only: this file must run unchanged inside Pyodide.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Optional

import sympy as sp
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)

C = sp.Symbol("C")

_FUNCS = {
    "sin": sp.sin, "cos": sp.cos, "tan": sp.tan,
    "sec": sp.sec, "csc": sp.csc, "cot": sp.cot,
    "asin": sp.asin, "acos": sp.acos, "atan": sp.atan,
    "arcsin": sp.asin, "arccos": sp.acos, "arctan": sp.atan,
    "sinh": sp.sinh, "cosh": sp.cosh, "tanh": sp.tanh,
    "exp": sp.exp, "ln": sp.log, "log": sp.log,
    "log10": lambda a: sp.log(a, 10),
    "lgten": lambda a: sp.log(a, 10),   # internal alias used while splitting names
    "sqrt": sp.sqrt, "abs": sp.Abs,
    "Derivative": sp.Derivative,
}

_CONSTS = {"e": sp.E, "E": sp.E, "pi": sp.pi, "C": C}

_UNICODE = {
    "−": "-",   # minus sign
    "×": "*",   # multiplication sign
    "·": "*",   # middle dot
    "⋅": "*",   # dot operator
    "÷": "/",   # division sign
    "π": "pi",  # greek pi
    "√": "sqrt",
    "²": "^2",
    "³": "^3",
}

_ALLOWED = re.compile(r"^[0-9A-Za-z_+\-*/^().,\[\]\s=<>!']*$")


class ParseError(ValueError):
    """Raised when a student string cannot be read as math."""


@dataclass(frozen=True)
class Parsed:
    expr: sp.Expr
    latex: str


def _bars_to_abs(s: str) -> str:
    """Read |u| as abs(u): bars are paired left to right (no nesting)."""
    if "|" not in s or s.count("|") % 2:
        return s
    out, open_ = [], False
    for ch in s:
        if ch == "|":
            out.append(" abs(" if not open_ else ")")
            open_ = not open_
        else:
            out.append(ch)
    return "".join(out)


def normalize(text: str) -> str:
    """Normalize unicode and whitespace; keep the string otherwise intact."""
    s = text.strip()
    for k, v in _UNICODE.items():
        s = s.replace(k, v)
    s = _bars_to_abs(s)
    s = s.replace("[", "(").replace("]", ")")
    s = re.sub(r"\s+", " ", s)
    return s


def _find_matching(s: str, open_idx: int) -> int:
    depth = 0
    for i in range(open_idx, len(s)):
        if s[i] == "(":
            depth += 1
        elif s[i] == ")":
            depth -= 1
            if depth == 0:
                return i
    raise ParseError("unbalanced parentheses")


def rewrite_derivatives(s: str, var: str = "x") -> str:
    """Turn ``d/dx(inner)`` into ``Derivative((inner), x)``; nested calls work."""
    pat = re.compile(r"d\s*/\s*d\s*" + re.escape(var) + r"\s*\(")
    while True:
        m = pat.search(s)
        if not m:
            return s
        open_idx = m.end() - 1
        close_idx = _find_matching(s, open_idx)
        inner = s[open_idx + 1:close_idx]
        s = s[:m.start()] + f"Derivative(({inner}), {var})" + s[close_idx + 1:]


_POW_FUNC = re.compile(r"\b(sin|cos|tan|sec|csc|cot|sinh|cosh|tanh|ln|log)\s*\^\s*(\(?-?\d+\)?)\s*\(")


def rewrite_function_powers(s: str) -> str:
    """Turn textbook ``sin^2(x)`` into ``(sin(x))^2``."""
    while True:
        m = _POW_FUNC.search(s)
        if not m:
            return s
        open_idx = m.end() - 1
        close_idx = _find_matching(s, open_idx)
        name, power = m.group(1), m.group(2)
        inner = s[open_idx + 1:close_idx]
        s = s[:m.start()] + f"({name}({inner}))^{power}" + s[close_idx + 1:]


_TOK = re.compile(r"\d+\.?\d*|\.\d+|[A-Za-z]+|\S")
_NOT_FUNCS = {"Derivative"}


def _segment_run(run: str, names: set) -> Optional[list]:
    """Split a run of letters into known names (longest match first, with backtracking)."""
    by_len = sorted(names, key=lambda n: -len(n))
    memo: dict = {}

    def go(i: int):
        if i == len(run):
            return []
        if i in memo:
            return memo[i]
        res = None
        for n in by_len:
            if run.startswith(n, i):
                rest = go(i + len(n))
                if rest is not None:
                    res = [n] + rest
                    break
        memo[i] = res
        return res

    return go(0)


def _group_end(toks: list, i: int) -> int:
    depth = 0
    for j in range(i, len(toks)):
        if toks[j] == "(":
            depth += 1
        elif toks[j] == ")":
            depth -= 1
            if depth == 0:
                return j
    raise ParseError("unbalanced parentheses")


def _is_num(t: str) -> bool:
    return bool(t) and (t[0].isdigit() or (t[0] == "." and len(t) > 1))


def _exponent(toks: list, i: int, var: str):
    """Parse the exponent after '^' at toks[i]; returns (text, next_index)."""
    if i >= len(toks):
        raise ParseError("missing exponent after '^'")
    if toks[i] == "(":
        j = _group_end(toks, i)
        return "(" + _apply(toks[i + 1:j], var) + ")", j + 1
    sign = ""
    if toks[i] in ("-", "+"):
        sign, i = toks[i], i + 1
        if i >= len(toks):
            raise ParseError("missing exponent after '^'")
    t = toks[i]
    if _is_num(t) or t == var or t in ("pi", "e", "E", "C"):
        return sign + t, i + 1
    raise ParseError("could not read the exponent")


def _bare_argument(toks: list, i: int, var: str, funcs: set):
    """Argument of a function written without brackets: 2x, 3x^2, x, pi ... (no + or -)."""
    parts: list = []
    first = True
    while i < len(toks):
        t = toks[i]
        if (first and _is_num(t)) or t == var or t in ("pi", "e", "E", "C"):
            parts.append(t)
            i += 1
            if i < len(toks) and toks[i] == "^":
                ex, i = _exponent(toks, i + 1, var)
                parts.append("^" + ex)
            first = False
        else:
            break
    if not parts and i < len(toks) and toks[i] in funcs:
        text, i = _function_app(toks, i, var, funcs)
        parts.append(text)
    return " ".join(parts), i


def _function_app(toks: list, i: int, var: str, funcs: set):
    name = toks[i]
    i += 1
    power = None
    if i < len(toks) and toks[i] == "^":
        power, i = _exponent(toks, i + 1, var)
    if i < len(toks) and toks[i] == "(":
        j = _group_end(toks, i)
        arg = _apply(toks[i + 1:j], var)
        i = j + 1
    else:
        arg, i = _bare_argument(toks, i, var, funcs)
        if not arg:
            raise ParseError(f"'{name}' needs something to apply to, for example {name}(x)")
    text = f"{name}({arg})"
    if power is not None:
        text = f"({text})^{power}"
    return text, i


def _apply(toks: list, var: str) -> str:
    funcs = (set(_FUNCS) - _NOT_FUNCS) | set()
    parts, i = [], 0
    while i < len(toks):
        t = toks[i]
        if t in funcs:
            text, i = _function_app(toks, i, var, funcs)
            parts.append(text)
        else:
            parts.append(t)
            i += 1
    return " ".join(parts)


def resolve_names(s: str, var: str = "x") -> str:
    """Split letter runs into known names and give bare function names their argument.

    Conventions: ``6xcos(3x^2)`` is ``6 x cos(3x^2)``; ``sinx`` is ``sin(x)``;
    ``sin2x`` and ``sin 2x`` are ``sin(2x)``; ``sin3x^2`` is ``sin(3x^2)``; a bare
    function name takes the number/variable/power run right after it and stops at
    ``+``, ``-``, ``*``, ``/`` or the next function (``sin x cos x`` is ``sin(x) cos(x)``).
    Unknown words raise ParseError instead of being read as products of letters.
    """
    s = s.replace("log10", "lgten")
    names = set(_FUNCS) | set(_CONSTS) | {var}
    names.discard("log10")
    out: list = []
    for t in _TOK.findall(s):
        if t[0].isalpha():
            seg = _segment_run(t, names)
            if seg is None and t.lower() != t:
                seg = _segment_run(t.lower(), names)
            if seg is None:
                if len(t) == 1:
                    raise ParseError(f"This problem only uses the variable {var}, not '{t}'.")
                raise ParseError(f"I don't recognize '{t}'. Use {var} as the variable.")
            out.extend(seg)
        else:
            out.append(t)
    return _apply(out, var)


def symbol_table(var: str = "x") -> dict:
    table = dict(_FUNCS)
    table.update(_CONSTS)
    table[var] = sp.Symbol(var)
    return table


def parse_math(text: str, var: str = "x", evaluate_derivatives: bool = False,
               evaluate: bool = True) -> sp.Expr:
    """Parse one expression (no ``=``). Raises ParseError on failure.

    ``evaluate=False`` keeps the student's written form (``3(x+2)`` stays a
    product) which matters for form checks such as "is this expanded?" and for
    faithful LaTeX previews. Use ``evaluate=True`` (default) for equivalence.
    """
    if text is None or not str(text).strip():
        raise ParseError("empty input")
    s = normalize(str(text))
    if "=" in s:
        raise ParseError("unexpected '=' in an expression")
    if not _ALLOWED.match(s):
        raise ParseError("unsupported characters")
    s = rewrite_function_powers(s)
    s = rewrite_derivatives(s, var)
    s = resolve_names(s, var)
    try:
        expr = parse_expr(s, local_dict=symbol_table(var), transformations=TRANSFORMS, evaluate=evaluate)
    except Exception as exc:  # SymPy raises many types (SyntaxError, TokenError, TypeError...)
        raise ParseError(f"could not read '{text}'") from exc
    if not isinstance(expr, sp.Basic):
        raise ParseError(f"could not read '{text}'")
    if evaluate_derivatives:
        expr = expr.doit()
    return expr


def parse_equation(text: str, var: str = "x", evaluate: bool = True) -> sp.Eq:
    """Parse ``lhs = rhs`` into an unevaluated Eq. Raises ParseError."""
    s = normalize(str(text))
    if s.count("=") != 1:
        raise ParseError("an equation needs exactly one '='")
    lhs, rhs = s.split("=")
    return sp.Eq(parse_math(lhs, var, evaluate=evaluate), parse_math(rhs, var, evaluate=evaluate),
                 evaluate=False)


def to_latex(expr: sp.Basic) -> str:
    try:
        return sp.latex(expr)
    except Exception:
        return str(expr)


def try_parse(text: str, var: str = "x") -> Optional[Parsed]:
    try:
        e = parse_equation(text, var) if "=" in normalize(text) else parse_math(text, var)
    except ParseError:
        return None
    return Parsed(e, to_latex(e))
