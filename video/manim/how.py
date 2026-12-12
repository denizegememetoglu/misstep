from mcommon import *


class HowItWorks(Timed, MovingCameraScene):
    def construct(self):
        # leave the bottom of the frame free for burned-in captions
        self.camera.frame.scale(1.1).shift(0.45 * DOWN)
        beats, total = sentence_beats("how")
        b = beats + [total] * 6
        frame = RoundedRectangle(corner_radius=0.25, width=13.0, height=6.9, fill_color=SHEET, fill_opacity=1, stroke_color=EDGE, stroke_width=3).shift(0.2 * UP)
        bar = RoundedRectangle(corner_radius=0.25, width=13.0, height=0.55, fill_color="#ece4d0", fill_opacity=1, stroke_color=EDGE, stroke_width=3).move_to(frame.get_top() + 0.275 * DOWN)
        dots = VGroup(*[Dot(radius=0.07, color=c) for c in ("#e0a39d", "#e6cf93", "#a9c9a4")]).arrange(RIGHT, buff=0.14).move_to(bar.get_left() + 0.5 * RIGHT)
        url = Text("your browser tab", font=SANS, font_size=22, color=SOFT).move_to(bar)
        self.add(frame, bar, dots, url)

        # student lines
        rows = [("d/dx sin(3x²)", "1"), ("cos(3x²)", "2")]
        cards, texts = [], []
        for i, (t, n) in enumerate(rows):
            card = RoundedRectangle(corner_radius=0.15, width=2.8, height=0.95, fill_color=PAPER, fill_opacity=1, stroke_color=EDGE, stroke_width=2.5)
            card.move_to([-4.75, 1.5 - 1.7 * i, 0])
            num = Text(n, font=SANS, font_size=22, color="#9aa1b3").move_to(card.get_left() + 0.3 * RIGHT)
            txt = Text(t, font=PEN, font_size=40, color=HAND)
            txt.scale_to_fit_width(min(txt.width, card.width - 0.8))
            txt.next_to(num, RIGHT, buff=0.22)
            txt.set_y(card.get_center()[1])
            cards.append(card); texts.append(VGroup(txt, num))
        lab = Text("your lines", font=SANS, font_size=26, color=SOFT).next_to(cards[0], UP, buff=0.35)
        # engine box
        eng = RoundedRectangle(corner_radius=0.2, width=4.2, height=3.5, fill_color="#e8f0fa", fill_opacity=1, stroke_color="#245a8e", stroke_width=3.5).move_to([-0.6, 0.55, 0])
        eng_t = VGroup(Text("Web Worker", font=SANS, weight=BOLD, font_size=28, color=INK),
                       Text("Pyodide (Python in WebAssembly)", font=SANS, font_size=18, color=SOFT),
                       Text("SymPy", font=SERIF, weight=BOLD, font_size=64, color="#245a8e"),
                       Text("checks each step against\nthe one before", font=SANS, font_size=22, color=SOFT, line_spacing=0.9)).arrange(DOWN, buff=0.2).move_to(eng)
        arrow = Arrow([-3.3, 0.55, 0], eng.get_left(), color=INK, buff=0.03, stroke_width=5)
        arrow2 = Arrow(eng.get_right(), [2.3, 0.55, 0], color=INK, buff=0.05, stroke_width=5)
        # results column
        res_x = 2.85
        ok = VGroup(Circle(radius=0.3, color=GREEN, fill_color="#e6f4ea", fill_opacity=1, stroke_width=4),
                    Text("✓", font=SANS, weight=BOLD, font_size=34, color=GREEN)).move_to([res_x, 1.5, 0])
        ok_t = Text("line 1 looks right", font=SANS, font_size=23, color=GREEN).next_to(ok, RIGHT, buff=0.2)
        bad = VGroup(Circle(radius=0.3, color=RED, fill_color="#fdecea", fill_opacity=1, stroke_width=4),
                     Text("✗", font=SANS, weight=BOLD, font_size=34, color=RED)).move_to([res_x, -0.1, 0])
        bad_t = Text("first break: line 2", font=SANS, font_size=23, color=RED).next_to(bad, RIGHT, buff=0.2)
        hint = RoundedRectangle(corner_radius=0.18, width=3.8, height=1.75, fill_color="#fdecea", fill_opacity=1, stroke_color=RED, stroke_width=3).move_to([4.25, -1.75, 0])
        hint_t = VGroup(Text("Hint 1 of 3", font=SANS, weight=BOLD, font_size=22, color=RED),
                        Text("The outer function is\ndifferentiated, but something\nis still missing from this line.", font=SANS, font_size=19, color=INK, line_spacing=0.9)).arrange(DOWN, buff=0.12, aligned_edge=LEFT).move_to(hint).align_to(hint, LEFT).shift(0.25 * RIGHT)
        chips = VGroup(*[RoundedRectangle(corner_radius=0.2, width=w, height=0.5, fill_color="#fff", fill_opacity=1, stroke_color=EDGE, stroke_width=2) for w in (3.2, 2.0, 1.7)])
        chip_t = [Text(t, font=SANS, font_size=21, color=INK) for t in ("runs in your browser", "no account", "no key")]
        chips.arrange(RIGHT, buff=0.3).move_to([-2.2, -2.7, 0])
        for c, t in zip(chips, chip_t):
            t.move_to(c)

        self.until(b[0] + 0.2)
        self.play(FadeIn(lab), *[FadeIn(c) for c in cards], *[Write(t) for t in texts], run_time=1.6)
        self.play(FadeIn(eng), FadeIn(eng_t), GrowArrow(arrow), GrowArrow(arrow2), run_time=1.3)
        # sentence 2: SymPy decides
        self.until(b[1] + 0.1)
        self.play(FadeIn(ok), FadeIn(ok_t), cards[0].animate.set_stroke(GREEN, 4), run_time=0.8)
        self.play(FadeIn(bad), FadeIn(bad_t), cards[1].animate.set_stroke(RED, 5), run_time=0.8)
        # sentence 3: deterministic, local, hint is a question
        self.until(b[2] + 0.1)
        self.play(FadeIn(hint), FadeIn(hint_t), run_time=0.9)
        self.play(LaggedStart(*[FadeIn(g) for g in [VGroup(c, t) for c, t in zip(chips, chip_t)]], lag_ratio=0.35, run_time=1.4))
        self.until(total)
