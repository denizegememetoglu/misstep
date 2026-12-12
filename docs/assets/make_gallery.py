#!/usr/bin/env python3
"""Build the Devpost gallery images (3:2, 1800x1200) from screenshots and charts.

Usage (from the repo root, after the design screenshots and evals exist):
    eval/.venv/bin/python docs/assets/make_gallery.py

Inputs:  web/test-results/design/real-*.png (from web/scripts/gallery-shots.mjs, real engine output), eval/results/localization.png,
         eval/guard/results/guard.png, docs/assets/architecture.png, and the
         summary JSON files for the numbers in the subtitles.
Outputs: docs/assets/gallery/01-*.png ... 07-*.png
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "assets" / "gallery"
SHOTS = ROOT / "web" / "test-results" / "design"
FONTS = ROOT / "web" / "node_modules" / "@fontsource-variable"
W, H = 1800, 1200
PAPER = (246, 241, 233)
INK = (27, 31, 42)
SOFT = (92, 96, 110)
RULE = (226, 219, 206)
MARGIN = 90


def font(name: str, size: int, weight: int | None = None) -> ImageFont.FreeTypeFont:
    path = {"display": FONTS / "fraunces" / "files" / "fraunces-latin-wght-normal.woff2",
            "sans": FONTS / "inter" / "files" / "inter-latin-wght-normal.woff2"}[name]
    f = ImageFont.truetype(str(path), size)
    if weight is not None:
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
    return f


def canvas(title: str, subtitle: str) -> tuple[Image.Image, int]:
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    d.text((MARGIN, 64), title, font=font("display", 64, 600), fill=INK)
    d.text((MARGIN, 152), subtitle, font=font("sans", 30, 400), fill=SOFT)
    return im, 230


def paste_card(im: Image.Image, shot: Image.Image, top: int, box_w: int | None = None, box_h: int | None = None,
               x: int | None = None, radius: int = 18, border: bool = True) -> None:
    box_w = box_w or (W - 2 * MARGIN)
    box_h = box_h or (H - top - 70)
    scale = min(box_w / shot.width, box_h / shot.height)
    shot = shot.resize((round(shot.width * scale), round(shot.height * scale)), Image.LANCZOS)
    if x is None:
        x = (W - shot.width) // 2
    y = top + (box_h - shot.height) // 2
    mask = Image.new("L", shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, shot.width - 1, shot.height - 1], radius=radius, fill=255)
    shadow = Image.new("RGBA", (shot.width + 60, shot.height + 60), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([30, 34, shot.width + 30, shot.height + 34], radius=radius,
                                             fill=(60, 50, 30, 46))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    im.paste(shadow, (x - 30, y - 30), shadow)
    im.paste(shot.convert("RGB"), (x, y), mask)
    if border:
        ImageDraw.Draw(im).rounded_rectangle([x, y, x + shot.width - 1, y + shot.height - 1], radius=radius,
                                             outline=RULE, width=2)


def crop(path: Path, box: tuple[int, int, int, int]) -> Image.Image:
    im = Image.open(path).convert("RGB")
    l, t, r, b = box
    return im.crop((l, t, min(r, im.width), min(b, im.height)))


def load_json(p: Path) -> dict:
    try:
        return json.loads(p.read_text())
    except Exception:
        return {}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ev = load_json(ROOT / "eval" / "results" / "summary.json")
    ho = load_json(ROOT / "eval" / "heldout" / "results" / "summary.json")
    gd = load_json(ROOT / "eval" / "guard" / "results" / "summary.json")

    # 1. red pen
    im, top = canvas("Finds the first line that does not follow",
                     "Each step is checked against the one before it by SymPy, running in your browser.")
    paste_card(im, crop(SHOTS / "real-desktop-light-redpen.png", (200, 80, 1080, 990)), top)
    im.save(OUT / "01-first-wrong-line.png", optimize=True)

    # 2. hint ladder
    im, top = canvas("Names the mistake, then asks a question",
                     "Three hint levels that get more specific. None of them contains the answer.")
    paste_card(im, crop(SHOTS / "real-desktop-light-redpen.png", (224, 430, 1056, 805)), top)
    im.save(OUT / "02-hint-ladder.png", optimize=True)

    # 3. correct
    im, top = canvas("Confirms correct work, line by line",
                     "No false alarms on any correct attempt in our test sets.")
    paste_card(im, crop(SHOTS / "real-desktop-light-correct.png", (200, 80, 1080, 965)), top)
    im.save(OUT / "03-all-correct.png", optimize=True)

    # 4. mobile, light and dark
    im, top = canvas("Works on a phone, in light or dark mode",
                     "Math keys, large touch targets, no account and no server.")
    names = ["real-mobile-light-redpen.png", "real-mobile-dark-redpen.png", "real-mobile-light-correct.png"]
    heights = [2440, 2440, 2410]
    col_w = (W - 2 * MARGIN - 2 * 60) // 3
    for i, n in enumerate(names):
        shot = crop(SHOTS / n, (0, 0, 780, heights[i]))
        paste_card(im, shot, top, box_w=col_w, box_h=H - top - 60, x=MARGIN + i * (col_w + 60) +
                   (col_w - round(shot.width * min(col_w / shot.width, (H - top - 60) / shot.height))) // 2,
                   radius=28)
    im.save(OUT / "04-mobile.png", optimize=True)

    # 5. evaluation
    syn, hw = ev.get("synthetic", {}), ev.get("hand_written", {})
    sub = "Synthetic, hand-written and held-out attempts. Same verdict every time, no LLM involved."
    if syn and hw and ho:
        n_ho = ho.get("n_cases") or ho.get("n") or ho.get("total_cases")
        sub = (f"{syn.get('n_error', 0) + syn.get('n_correct', 0) or ''} synthetic, "
               f"{hw.get('n_error', 0) + hw.get('n_correct', 0) or ''} hand-written"
               + (f" and {n_ho} held-out attempts." if n_ho else " attempts and a held-out set.")).strip()
    im, top = canvas("Measured on more than a thousand attempts", sub)
    paste_card(im, Image.open(ROOT / "eval" / "results" / "localization.png").convert("RGB"), top, radius=10)
    im.save(OUT / "05-evaluation.png", optimize=True)

    # 6. spoiler guard
    sub = "Every chat reply and every hint is checked against the answer before it is shown."
    b2 = next((b for b in gd.get("blind_sets", []) if b.get("file") == "blind2_cases.jsonl"), None)
    if gd and b2:
        sub = (f"Red-teamed with {gd['n_leaky'] + sum(b['results']['leak']['n'] for b in gd['blind_sets'])} "
               f"leaky replies, {sum(b['results']['leak']['n'] for b in gd['blind_sets'])} of them written blind "
               "by a separate model.")
    im, top = canvas("A guard that keeps the AI from giving the answer", sub)
    paste_card(im, Image.open(ROOT / "eval" / "guard" / "results" / "guard.png").convert("RGB"), top, radius=10)
    im.save(OUT / "06-spoiler-guard.png", optimize=True)

    # 7. architecture
    im, top = canvas("No server: the whole engine runs in a Web Worker",
                     "React front end, Pyodide + SymPy in a worker, an optional LLM behind the guard.")
    paste_card(im, Image.open(ROOT / "docs" / "assets" / "architecture.png").convert("RGB"), top, radius=10)
    im.save(OUT / "07-architecture.png", optimize=True)

    for p in sorted(OUT.glob("*.png")):
        print(p.relative_to(ROOT), Image.open(p).size, f"{p.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
