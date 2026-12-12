"""Public JSON API of the Misstep engine (see docs/CONTRACT.md and docs/ENGINE.md)."""
from __future__ import annotations

import json
import re

import sympy as sp

from .check import check_solution as _check_solution
from .parse import ParseError, clean_line, normalize, parse_equation, parse_math, to_latex
from .spoiler import spoiler_check as _spoiler_check

VERSION = "1.1.0"


def engine_info() -> dict:
    return {"name": "misstep-engine", "version": VERSION, "sympy": sp.__version__}


def latex_preview(text: str, var: str = "x") -> dict:
    try:
        s = normalize(clean_line(text or ""))
        m = re.match(r"^\s*(?:[fgyhFGY]\s*'?\s*(?:\(\s*[a-zA-Z]\s*\))?|d\s*[yf]\s*/\s*d\s*[a-z])\s*=\s*(.+)$", s)
        if m:
            s = m.group(1)
        if s.startswith("="):
            s = s[1:].strip()
        if "=" in s:
            from .equations import parse_solve_line
            try:
                line = parse_solve_line(s, var)
                return {"ok": True, "latex": line.latex, "error": None}
            except ParseError:
                pass
            expr = parse_equation(s, var, evaluate=False)
        else:
            expr = parse_math(s, var, evaluate=False)
        return {"ok": True, "latex": to_latex(expr), "error": None}
    except ParseError as exc:
        return {"ok": False, "latex": "", "error": str(exc)}
    except Exception as exc:
        return {"ok": False, "latex": "", "error": f"I could not read '{text}'. Check the brackets and operators, for example 3(x + 2)^2."}


def check_solution(problem: dict, steps: list, hint_level: int = 1) -> dict:
    return _check_solution(problem, steps, hint_level)


def spoiler_check(problem: dict, text: str) -> dict:
    try:
        return _spoiler_check(problem, text)
    except Exception:
        return {"spoiler": False, "matches": []}


def _loads(payload: str) -> dict:
    try:
        p = json.loads(payload)
        return p if isinstance(p, dict) else {}
    except Exception:
        return {}


def check_solution_json(payload: str) -> str:
    p = _loads(payload)
    try:
        level = int(p.get("hint_level", 1))
    except Exception:
        level = 1
    return json.dumps(check_solution(p.get("problem") or {}, p.get("steps") or [], level), ensure_ascii=False)


def latex_preview_json(payload: str) -> str:
    p = _loads(payload)
    return json.dumps(latex_preview(p.get("text", ""), p.get("var", "x")), ensure_ascii=False)


def spoiler_check_json(payload: str) -> str:
    p = _loads(payload)
    return json.dumps(spoiler_check(p.get("problem") or {}, p.get("text", "")), ensure_ascii=False)
