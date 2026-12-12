"""Read eval/results/summary.json at render time and expose values for narration placeholders."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUMMARY = ROOT / "eval" / "results" / "summary.json"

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


def load():
    """Main metrics block. The summary may be flat or nested under "synthetic"."""
    try:
        d = json.loads(SUMMARY.read_text())
    except Exception:
        return None
    s = d.get("synthetic") if isinstance(d.get("synthetic"), dict) else d
    return s if "localization_acc" in s else None


def values():
    s = load()
    if not s:
        return None
    fa = s.get("false_alarm_rate", 0)
    sp = s.get("spoilers", 0)
    return {
        "n_error": words(int(s["n_error"])),
        "loc": words(round(s["localization_acc"])),
        "diag": words(round(s["diagnosis_acc"])),
        "false_alarm_phrase": ("with no false alarms on correct work" if fa == 0
                               else f"with {words(round(fa))} percent false alarms on correct work"),
        "spoiler_phrase": (f"none of the {words(int(s['hints_checked']))} hints it wrote gave away the answer" if sp == 0
                           else f"{words(int(sp))} of {words(int(s['hints_checked']))} hints gave away too much"),
    }


FALLBACK = {
    "n_error": "my", "loc": "pending", "diag": "pending",
    "false_alarm_phrase": "false alarms are still being measured",
    "spoiler_phrase": "spoilers are still being counted",
}


def fill(text: str) -> str:
    v = values() or FALLBACK
    for k, val in v.items():
        text = text.replace("{" + k + "}", val)
    return text
