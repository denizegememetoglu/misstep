from mcommon import *


class Hook(Timed, Scene):
    def construct(self):
        beats, total = sentence_beats("hook")
        b = beats + [total] * 6
        sheet = paper_sheet(6.6, 7.6)
        shadow = Rectangle(width=6.6, height=7.6, fill_color="#8a7f66", fill_opacity=0.28, stroke_width=0).shift(0.14 * RIGHT + 0.16 * DOWN)
        page = VGroup(shadow, sheet).shift(0.2 * DOWN)
        lines_txt = ["d/dx sin(3x²)", "= cos(3x²)", "= cos(3x²) · 1", "answer: cos(3x²)"]
        ys = [2.1, 0.95, -0.2, -1.35]
        lines = VGroup(*[Text(t, font=PEN, font_size=62, color=HAND).move_to([-2.2 + 0.05, y, 0], aligned_edge=LEFT) for t, y in zip(lines_txt, ys)])
        for ln in lines:
            ln.align_to([-2.3, 0, 0], LEFT)
        nums = VGroup(*[Text(str(i + 1), font=SANS, font_size=22, color="#9aa1b3").move_to([-2.75, y - 0.1, 0]) for i, y in enumerate(ys)])

        self.add(page)
        self.until(b[0] + 0.3)
        # sentence 1: the solution gets written line by line
        span = (b[1] - b[0]) - 0.6
        for ln, n in zip(lines, nums):
            self.play(FadeIn(n, run_time=0.2), Write(ln, run_time=span / 4 - 0.2), rate_func=linear)
        # sentence 2: let the page sit
        self.until(b[2] - 0.2)
        # sentence 3: red pen
        circle = Ellipse(width=3.35, height=1.0, color=RED, stroke_width=7).move_to([-0.85, ys[1] + 0.02, 0]).rotate(-0.03)
        note = Text("← chain rule?", font=PEN, font_size=40, color=RED).next_to(circle, RIGHT, buff=0.08)
        note.shift(DOWN * 0.0)
        self.play(Create(circle, run_time=1.4), rate_func=smooth)
        self.play(Write(note, run_time=1.0))
        # sentence 4: wordmark
        self.until(b[3] - 0.1)
        board = VGroup(page, lines, nums, circle, note)
        self.play(board.animate.scale(0.82).shift(3.55 * RIGHT + 0.05 * UP).rotate(0.04), run_time=1.1)
        mark = Text("misstep", font=SERIF, weight=BOLD, font_size=120, color=INK, t2c={"step": RED}).move_to([-3.4, 0.6, 0])
        step = mark[3:]
        under = ArcBetweenPoints(step.get_corner(DL) + 0.12 * DOWN, step.get_corner(DR) + 0.12 * DOWN, angle=-0.18, color=RED, stroke_width=6)
        tag = Text("finds the first wrong line\nin your math. never the answer.", font=SANS, font_size=34, color=INK, line_spacing=0.9)
        tag.next_to(mark, DOWN, buff=0.7).align_to(mark, LEFT)
        small = Text("SymPy in your browser · no account · no key", font=SANS, font_size=22, color=SOFT).next_to(tag, DOWN, buff=0.45).align_to(mark, LEFT)
        self.play(FadeIn(mark, shift=0.3 * UP, run_time=0.8), Create(under, run_time=0.8))
        self.play(FadeIn(tag, run_time=0.7))
        self.play(FadeIn(small, run_time=0.5))
        self.until(total)
