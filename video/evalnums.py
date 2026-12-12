"""Read the eval results at render time and expose values for narration placeholders and the slides.

Sources (never hard-coded): eval/results/summary.json (synthetic + hand_written), eval/heldout/results/summary.json,
eval/guard/results/summary.json. narrate.py copies all three, cleaned, to build/summary_snapshot.json
({"main": ..., "heldout": ..., "guard": ...}) and the slides read that copy, so spoken and shown numbers match.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = {
    "main": ROOT / "eval" / "results" / "summary.json",
    "heldout": ROOT / "eval" / "heldout" / "results" / "summary.json",
    "guard": ROOT / "eval" / "guard" / "results" / "summary.json",
}
SNAPSHOT = ROOT / "video" / "build" / "summary_snapshot.json"

ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
        "fifteen sixteen seventeen eighteen nineteen").split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def words(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else "-" + ONES[n % 10])
    if n == 100:
        return "one hundred"
    if n < 1000:
        h, r = divmod(n, 100)
        return ONES[h] + " hundred" + ("" if r == 0 else " " + words(r))
    return str(n)


def clean(x):
    """NaN -> None (older eval runs wrote NaN, which is not valid JSON for the slides)."""
    if isinstance(x, float) and x != x:
        return None
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, list):
        return [clean(v) for v in x]
    return x


def load_all():
    out = {}
    for k, p in FILES.items():
        try:
            out[k] = clean(json.loads(p.read_text()))
        except Exception:
            out[k] = None
    if not any(out.values()):  # eval files being rewritten: fall back to the last good snapshot
        try:
            return json.loads(SNAPSHOT.read_text())
        except Exception:
            pass
    return out


def snapshot():
    d = load_all()
    SNAPSHOT.parent.mkdir(parents=True, exist_ok=True)
    SNAPSHOT.write_text(json.dumps(d, indent=1, allow_nan=False))


def _num(x):
    return x if isinstance(x, (int, float)) else None


def values():
    """Placeholder values for narration, or None if the eval results are missing."""
    d = load_all()
    main, ho = d.get("main") or {}, d.get("heldout") or {}
    syn, hw = main.get("synthetic") or main, main.get("hand_written") or {}
    hov = ho.get("overall") or {}
    locs = [_num(x) for x in (syn.get("localization_acc"), hw.get("localization_acc"), hov.get("localization_pct"))]
    locs = [x for x in locs if x is not None]
    fas = [_num(x) for x in (syn.get("false_alarm_rate"), hw.get("false_alarm_rate"), hov.get("false_alarm_pct"))]
    fas = [x for x in fas if x is not None]
    if not locs or _num(hov.get("diagnosis_exact_pct")) is None or _num(hw.get("diagnosis_acc")) is None:
        return None
    fa = max(fas) if fas else 0
    return {
        "loc_min": words(int(min(locs))),
        "hw_diag": words(round(hw["diagnosis_acc"])),
        "ho_diag": words(round(hov["diagnosis_exact_pct"])),
        "false_alarm_phrase": ("no false alarms on correct work" if fa == 0
                               else f"at most {words(round(fa))} percent false alarms on correct work"),
    }


FALLBACK = {
    "loc_min": "pending", "hw_diag": "pending", "ho_diag": "pending",
    "false_alarm_phrase": "false alarms still being measured",
}


def fill(text: str) -> str:
    v = values() or FALLBACK
    for k, val in v.items():
        text = text.replace("{" + k + "}", val)
    return text
