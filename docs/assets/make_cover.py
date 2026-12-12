"""Generate cover.png (1200x630) and thumbnail.png (1500x1000).

Run: video/.venv/bin/python docs/assets/make_cover.py
Needs Pillow and the fonts Caveat, Kalam (~/.local/share/fonts) and Liberation (system).
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONTS = os.path.expanduser("~/.local/share/fonts")
HAND = os.path.join(FONTS, "Caveat.ttf")
NOTE = os.path.join(FONTS, "Kalam.ttf")
SERIF_B = "/usr/share/fonts/liberation/LiberationSerif-Bold.ttf"
SANS = "/usr/share/fonts/liberation/LiberationSans-Regular.ttf"
SANS_B = "/usr/share/fonts/liberation/LiberationSans-Bold.ttf"

DESK = (240, 234, 222)
PAPER = (255, 253, 247)
RULE = (196, 210, 226)
MARGIN = (232, 160, 156)
INK = (34, 40, 58)
PEN = (28, 38, 92)
RED = (196, 52, 42)
GREY = (104, 100, 92)


def font(path, size, bold=False):
    f = ImageFont.truetype(path, size)
    if bold and path == HAND:
        try:
            f.set_variation_by_name("Bold")
        except Exception:
            pass
    return f


def text_with_powers(img, xy, s, fnt, fill, angle=0.0):
    """Draw s, turning '^2' into a raised small 2. Rotates the line by angle degrees."""
    parts = s.split("^2")
    w_total = int(sum(fnt.getlength(p) for p in parts) + len(parts) * fnt.size * 0.4 + 40)
    h = int(fnt.size * 1.7)
    layer = Image.new("RGBA", (w_total, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    small = ImageFont.truetype(fnt.path, int(fnt.size * 0.62))
    try:
        small.set_variation_by_name("Bold")
    except Exception:
        pass
    x, base = 10, int(fnt.size * 1.3)
    for i, p in enumerate(parts):
        d.text((x, base), p, font=fnt, fill=fill, anchor="ls")
        x += fnt.getlength(p)
        if i < len(parts) - 1:
            d.text((x, base - int(fnt.size * 0.36)), "2", font=small, fill=fill, anchor="ls")
            x += small.getlength("2") + fnt.size * 0.04
    layer = layer.rotate(angle, resample=Image.BICUBIC, expand=True)
    img.alpha_composite(layer, (int(xy[0] - 10), int(xy[1] - base)))
    return x


def wobble_ellipse(draw, cx, cy, rx, ry, color, width, rnd):
    pts = []
    start = rnd.uniform(-2.9, -2.6)
    sweep = math.pi * 2 * 1.06
    n = 90
    for i in range(n + 1):
        t = start + sweep * i / n
        grow = 1 + 0.06 * (i / n)  # spiral out so the ends do not meet
        r_noise = 1 + 0.012 * math.sin(t * 3 + 1) + rnd.uniform(-0.004, 0.004)
        pts.append((cx + rx * grow * r_noise * math.cos(t), cy + ry * grow * r_noise * math.sin(t)))
    draw.line(pts, fill=color, width=width, joint="curve")
    for p in pts[:: 1]:
        draw.ellipse([p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2], fill=color)


def make_page(rnd):
    """Notebook page at design size 1000x1240."""
    W, H = 1000, 1050
    S = 2  # supersample
    page = Image.new("RGBA", (W * S, H * S), PAPER + (255,))
    d = ImageDraw.Draw(page)
    top, gap = 170 * S, 150 * S
    y = top
    while y < H * S - 40 * S:
        d.line([(0, y), (W * S, y)], fill=RULE, width=2 * S)
        y += gap
    # margin line
    d.line([(130 * S, 0), (130 * S, H * S)], fill=MARGIN, width=3 * S)
    # binding holes
    for hy in (150, 525, 900):
        d.ellipse([34 * S, (hy - 22) * S, 78 * S, (hy + 22) * S], fill=DESK + (255,), outline=(205, 198, 185), width=2 * S)

    hand = font(HAND, 112 * S, bold=True)
    lines = ["d/dx sin(3x^2)", "= cos(3x^2)", "= cos(3x^2) · 1", "answer: cos(3x^2)"]
    rows = []
    for i, s in enumerate(lines):
        base_y = top + gap * (i + 1) - 10 * S
        x = 175 * S + rnd.randint(-5, 5) * S
        end = text_with_powers(page, (x, base_y), s, hand, PEN + (255,), angle=rnd.uniform(-0.8, 0.8))
        rows.append((x, base_y - int(112 * S * 1.3), x + end - 10))
    # circle around line 2
    x, by, end = rows[1]
    base2 = by + int(112 * S * 1.3)
    cx = (x + end) / 2 + 4 * S
    cy = base2 - 40 * S
    over = Image.new("RGBA", page.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(over)
    wobble_ellipse(od, cx, cy, (end - x) / 2 + 45 * S, 78 * S, RED + (255,), 7 * S, rnd)
    # margin note + arrow
    note = font(NOTE, 60 * S)
    nx = end + 110 * S
    od.text((nx, cy - 62 * S), "chain rule?", font=note, fill=RED + (255,))
    # short arrow from the note back to the circle
    ay = cy - 8 * S
    od.line([(nx - 12 * S, ay), (end + 62 * S, ay)], fill=RED + (255,), width=5 * S)
    od.line([(end + 62 * S, ay), (end + 82 * S, ay - 16 * S)], fill=RED + (255,), width=5 * S)
    od.line([(end + 62 * S, ay), (end + 82 * S, ay + 16 * S)], fill=RED + (255,), width=5 * S)
    page.alpha_composite(over)
    # tiny line numbers in the margin
    num = font(SANS, 30 * S)
    d = ImageDraw.Draw(page)
    for i in range(4):
        d.text((84 * S, top + gap * (i + 1) - 14 * S), str(i + 1), font=num, fill=(176, 172, 164, 255), anchor="ls")
    return page.resize((W, H), Image.LANCZOS)


def compose(W, H, out):
    rnd = random.Random(7)
    img = Image.new("RGBA", (W, H), DESK + (255,))
    # soft vignette
    vg = Image.new("L", (W, H), 0)
    ImageDraw.Draw(vg).ellipse([-W * 0.2, -H * 0.3, W * 1.2, H * 1.3], fill=255)
    vg = vg.filter(ImageFilter.GaussianBlur(min(W, H) * 0.2))
    light = Image.new("RGBA", (W, H), (248, 244, 235, 255))
    img = Image.composite(light, img, vg)

    # page
    page = make_page(rnd)
    ph = int(min(H * 0.86, W * 0.47 * 1.05))
    pw = int(page.width * ph / page.height)
    page = page.resize((pw, ph), Image.LANCZOS)
    page.alpha_composite(Image.new("RGBA", page.size, (0, 0, 0, 0)))
    angle = -3.2
    pad = int(ph * 0.12)
    canvas = Image.new("RGBA", (pw + 2 * pad, ph + 2 * pad), (0, 0, 0, 0))
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rectangle([pad + 10, pad + 22, pad + pw + 10, pad + ph + 22], fill=(40, 30, 10, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(ph * 0.025))
    canvas.alpha_composite(shadow)
    canvas.alpha_composite(page, (pad, pad))
    canvas = canvas.rotate(angle, resample=Image.BICUBIC, expand=False)
    px = W - canvas.width + int(pad * 0.55) - int(W * 0.035)
    py = (H - canvas.height) // 2 + int(H * 0.035)
    img.alpha_composite(canvas, (px, py))

    # left column
    left = int(W * 0.068)
    u = min(W / 1200, H / 630)
    word_f = ImageFont.truetype(SERIF_B, int(128 * u * (1 if W / H < 1.6 else 1.0)))
    d = ImageDraw.Draw(img)
    wy = int(H * 0.30)
    d.text((left, wy), "mis", font=word_f, fill=INK)
    mis_w = d.textlength("mis", font=word_f)
    d.text((left + mis_w, wy), "step", font=word_f, fill=RED)
    word_w = d.textlength("misstep", font=word_f)
    # pen underline under "step"
    uy = wy + int(word_f.size * 1.08)
    ux0 = left + mis_w
    pts = []
    for i in range(41):
        t = i / 40
        pts.append((ux0 + (word_w - mis_w) * t, uy + 4 * u * math.sin(t * 9) + 2 * u * t))
    d.line(pts, fill=RED, width=max(3, int(5 * u)), joint="curve")

    tag_f = ImageFont.truetype(SANS, int(28 * u))
    ty = uy + int(34 * u)
    for ln in ("finds the first wrong line", "in your math. never the answer."):
        d.text((left + 3, ty), ln, font=tag_f, fill=INK)
        ty += int(44 * u)
    small = ImageFont.truetype(SANS_B, int(19 * u))
    d.text((left + 3, ty + int(26 * u)), "SymPy in your browser  ·  no account  ·  no key", font=ImageFont.truetype(SANS, int(19 * u)), fill=GREY)
    img.convert("RGB").save(out, optimize=True)


here = os.path.dirname(os.path.abspath(__file__))
compose(1200, 630, os.path.join(here, "cover.png"))
compose(1500, 1000, os.path.join(here, "thumbnail.png"))
print("done")
