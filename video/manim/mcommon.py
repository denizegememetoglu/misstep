"""Shared helpers for the Misstep Manim segments (palette matches docs/assets/cover.png)."""
import json, os, re
from manim import *

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.abspath(os.path.join(HERE, "..", "build"))
PAPER, SHEET, INK, SOFT = "#f4eedf", "#fffdf6", "#1b2130", "#485066"
RED, GREEN, HAND, RULE, EDGE = "#b0211b", "#1d6b40", "#1a2460", "#cdd8ec", "#d9cfb8"
SERIF, SANS, PEN = "Liberation Serif", "Liberation Sans", "Caveat"
PAD = 0.5          # keep in sync with record.mjs / assemble.py
DEFAULT_DELAY = 0.3

config.background_color = PAPER


def load(name):
    try:
        return json.load(open(os.path.join(BUILD, name)))
    except Exception:
        return {}


def sentence_beats(scene_id, delay=DEFAULT_DELAY):
    """Start time (s, relative to clip start) of each sentence of the narration, proportional to its length.
    Also returns the total clip length = delay + narration + PAD."""
    text = load("narration.json").get(scene_id) or ""
    D = load("durations.json").get(scene_id) or 16.0
    sents = [s for s in re.split(r"(?<=[.!?:])\s+", text.strip()) if s] or [text or "x"]
    w = [len(s) + 8 for s in sents]
    t, beats = delay, []
    for x in w:
        beats.append(t)
        t += D * x / sum(w)
    return beats, delay + D + PAD


class Timed:
    """Scene with an `until(t)` helper so animations land on narration beats."""

    def until(self, t):
        self.wait(max(0.02, t - self.renderer.time))


def paper_sheet(w=6.4, h=7.4):
    sheet = Rectangle(width=w, height=h, fill_color=SHEET, fill_opacity=1, stroke_color=EDGE, stroke_width=2)
    rules = VGroup(*[Line([-w / 2, y, 0], [w / 2, y, 0], color=RULE, stroke_width=2)
                     for y in [h / 2 - 1.1 - 1.15 * i for i in range(int((h - 1.2) / 1.15) + 1)]])
    margin = Line([-w / 2 + 0.85, h / 2, 0], [-w / 2 + 0.85, -h / 2, 0], color="#e3a8a4", stroke_width=3)
    return VGroup(sheet, rules, margin)
