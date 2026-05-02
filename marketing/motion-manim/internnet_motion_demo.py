from manim import *
import math

config.frame_width = 16
config.frame_height = 9
config.pixel_width = 1920
config.pixel_height = 1080
config.frame_rate = 30

GREEN = "#00C925"
DARK_GREEN = "#00AA00"
BLACK = "#000000"
WHITE = "#FFFFFF"
SOFT_GRAY = "#F3F4F1"
MID_GRAY = "#B8B8B8"
DARK = "#111111"
MONO = "Menlo"


def t(txt, size=36, color=BLACK, weight=NORMAL):
    return Text(txt, font=MONO, font_size=size, color=color, weight=weight)


def logo_mark(scale=1.0):
    # Geometric two-part slanted mark inspired by provided Intern´net lockup.
    top = Polygon(
        [-0.70, -0.18, 0],
        [0.15, 0.58, 0],
        [0.82, 0.44, 0],
        [-0.04, -0.34, 0],
        color=GREEN,
        fill_color=GREEN,
        fill_opacity=1,
        stroke_width=0,
    )
    bottom = Polygon(
        [-0.15, -0.48, 0],
        [0.90, -0.28, 0],
        [0.58, -0.58, 0],
        [-0.50, -0.78, 0],
        color=DARK_GREEN,
        fill_color=DARK_GREEN,
        fill_opacity=1,
        stroke_width=0,
    )
    return VGroup(top, bottom).scale(scale)


def logo_lockup(scale=1.0, color=BLACK):
    mark = logo_mark(0.52 * scale)
    word = t("Intern net", size=int(42 * scale), color=color).scale(1)
    acute = Line(ORIGIN, [0.20, 0.34, 0], stroke_width=6 * scale, color=GREEN).rotate(-20 * DEGREES)
    group = VGroup(mark, word)
    group.arrange(RIGHT, buff=0.24 * scale)
    acute.move_to(word.get_center() + UP * 0.36 * scale + RIGHT * 0.82 * scale)
    return VGroup(mark, word, acute)


def fade_all(scene):
    if scene.mobjects:
        scene.play(FadeOut(Group(*scene.mobjects)), run_time=0.55)
        scene.wait(0.15)


class Scene01Logo(Scene):
    def construct(self):
        self.camera.background_color = WHITE
        mark = logo_mark(1.35).move_to(LEFT * 2.7)
        word = t("Intern net", size=58, color=BLACK)
        word.next_to(mark, RIGHT, buff=0.48)
        acute = Line(ORIGIN, [0.25, 0.44, 0], stroke_width=7, color=GREEN).rotate(-20 * DEGREES)
        acute.move_to(word.get_center() + UP * 0.50 + RIGHT * 1.18)
        caption = t("Karrierearbeidsrommet for studenter", size=28, color=BLACK).next_to(word, DOWN, buff=0.58)
        rule = Line(LEFT * 4.1, RIGHT * 4.1, color=GREEN, stroke_width=5).next_to(caption, DOWN, buff=0.45)

        self.add_subcaption("Internnet. Karrierearbeidsrommet for studenter.", duration=5)
        self.play(GrowFromCenter(mark[0]), run_time=0.8)
        self.play(GrowFromCenter(mark[1]), run_time=0.65)
        self.play(Write(word), Create(acute), run_time=1.2)
        self.wait(0.45)
        self.play(FadeIn(caption, shift=UP * 0.15), Create(rule), run_time=1.1)
        self.wait(1.4)
        fade_all(self)


class Scene02Problem(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        title = t("Jobbsøk blir fort fragmentert", size=42, color=WHITE).to_edge(UP, buff=0.72)
        subtitle = t("CV, roller, frister og oppfølging bor på hvert sitt sted.", size=24, color=MID_GRAY).next_to(title, DOWN, buff=0.22)
        words = ["CV", "Søknad", "Roller", "Frister", "Intervju", "Nettverk"]
        positions = [LEFT*5+UP*1.4, LEFT*2.6+DOWN*0.9, ORIGIN+UP*1.0, RIGHT*2.5+DOWN*1.2, RIGHT*4.9+UP*1.3, LEFT*0.2+DOWN*2.4]
        nodes = VGroup()
        for i, (w, p) in enumerate(zip(words, positions)):
            box = RoundedRectangle(width=2.1, height=0.72, corner_radius=0.22, color=GREEN if i % 2 == 0 else WHITE, stroke_width=2, fill_color=DARK, fill_opacity=1)
            label = t(w, size=24, color=WHITE if i % 2 == 0 else GREEN)
            node = VGroup(box, label).move_to(p)
            nodes.add(node)
        lines = VGroup()
        for a, b in [(0, 2), (0, 4), (1, 3), (2, 5), (4, 1), (5, 3)]:
            lines.add(Line(nodes[a].get_center(), nodes[b].get_center(), color=GREEN, stroke_opacity=0.35, stroke_width=3))

        self.add_subcaption("Jobbsøk blir fort fragmentert.", duration=5)
        self.play(FadeIn(title, shift=DOWN * 0.2), FadeIn(subtitle), run_time=1.0)
        self.play(LaggedStart(*[FadeIn(n, shift=0.15*UP) for n in nodes], lag_ratio=0.12), run_time=1.4)
        self.play(Create(lines), run_time=1.1)
        self.play(nodes.animate.set_opacity(0.42), lines.animate.set_opacity(0.18), run_time=0.7)
        focus = t("For mye kontekst. For få neste steg.", size=36, color=GREEN).move_to(DOWN * 0.15)
        self.play(FadeIn(focus, scale=1.04), run_time=0.9)
        self.wait(1.4)
        fade_all(self)


class Scene03Flow(Scene):
    def construct(self):
        self.camera.background_color = WHITE
        title = t("Intern´net gjør flyten styrt", size=42, color=BLACK).to_edge(UP, buff=0.6)
        workspace = RoundedRectangle(width=13.7, height=5.9, corner_radius=0.32, color=BLACK, stroke_width=2, fill_color=SOFT_GRAY, fill_opacity=1).move_to(DOWN * 0.15)
        left_panel = RoundedRectangle(width=3.25, height=4.9, corner_radius=0.22, color=WHITE, stroke_width=0, fill_color=WHITE, fill_opacity=1).move_to(LEFT*4.75+DOWN*0.15)
        right_panel = RoundedRectangle(width=3.65, height=4.9, corner_radius=0.22, color=WHITE, stroke_width=0, fill_color=WHITE, fill_opacity=1).move_to(RIGHT*4.45+DOWN*0.15)
        mid = VGroup(
            RoundedRectangle(width=3.1, height=0.82, corner_radius=0.24, color=GREEN, stroke_width=2, fill_color=WHITE, fill_opacity=1),
            t("Profil", size=27, color=BLACK),
        ).move_to(UP*0.55)
        input_chip = VGroup(RoundedRectangle(width=2.55, height=0.68, corner_radius=0.23, color=GREEN, fill_color=WHITE, fill_opacity=1), t("CV + mål", size=22, color=BLACK)).move_to(LEFT*4.75+UP*1.25)
        chat_lines = VGroup(
            RoundedRectangle(width=2.3, height=0.36, corner_radius=0.14, color=GREEN, fill_color=GREEN, fill_opacity=1, stroke_width=0),
            RoundedRectangle(width=1.7, height=0.34, corner_radius=0.14, color=SOFT_GRAY, fill_color=SOFT_GRAY, fill_opacity=1, stroke_width=0),
            RoundedRectangle(width=2.15, height=0.34, corner_radius=0.14, color=SOFT_GRAY, fill_color=SOFT_GRAY, fill_opacity=1, stroke_width=0),
        ).arrange(DOWN, buff=0.25).move_to(LEFT*4.75+DOWN*0.45)
        cards = VGroup()
        for i, label in enumerate(["Trainee Oslo", "Forretningsutv.", "AI-praksis"]):
            card = RoundedRectangle(width=3.05, height=0.86, corner_radius=0.20, color=BLACK if i == 0 else MID_GRAY, stroke_width=1.6, fill_color=WHITE, fill_opacity=1)
            txt = t(label, size=18, color=BLACK).move_to(card.get_center()+LEFT*0.18)
            dot = Dot(color=GREEN, radius=0.07).move_to(card.get_left()+RIGHT*0.25)
            cards.add(VGroup(card, dot, txt))
        cards.arrange(DOWN, buff=0.26).move_to(RIGHT*4.45+DOWN*0.10)
        labels = VGroup(t("Chat", size=20, color=BLACK).move_to(left_panel.get_top()+DOWN*0.35), t("Relevante roller", size=20, color=BLACK).move_to(right_panel.get_top()+DOWN*0.35))
        arrow1 = Arrow(input_chip.get_right(), mid.get_left(), color=GREEN, buff=0.12, stroke_width=5)
        arrow2 = Arrow(mid.get_right(), cards.get_left(), color=GREEN, buff=0.12, stroke_width=5)

        self.add_subcaption("Internnet samler signalene og foreslår neste steg.", duration=7)
        self.play(FadeIn(title), Create(workspace), run_time=1.0)
        self.play(FadeIn(left_panel), FadeIn(right_panel), FadeIn(labels), run_time=0.8)
        self.play(FadeIn(input_chip, shift=RIGHT*0.25), LaggedStart(*[FadeIn(x) for x in chat_lines], lag_ratio=0.12), run_time=1.1)
        self.play(Create(arrow1), FadeIn(mid, scale=1.04), run_time=1.0)
        self.play(Create(arrow2), LaggedStart(*[FadeIn(c, shift=LEFT*0.18) for c in cards], lag_ratio=0.16), run_time=1.2)
        self.wait(1.6)
        fade_all(self)


class Scene04Actions(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        title = t("Fra funn til handling", size=42, color=WHITE).to_edge(UP, buff=0.65)
        role = RoundedRectangle(width=5.5, height=2.05, corner_radius=0.32, color=GREEN, stroke_width=3, fill_color=DARK, fill_opacity=1).move_to(LEFT*3.4+UP*0.3)
        role_title = t("Business Developer Trainee", size=28, color=WHITE).move_to(role.get_top()+DOWN*0.55)
        role_meta = t("Oslo · tidlig karriere · høy match", size=20, color=GREEN).next_to(role_title, DOWN, buff=0.25)
        actions = VGroup()
        for label in ["Tilpass CV", "Søknadsutkast", "Intervjutrening"]:
            chip = RoundedRectangle(width=2.35, height=0.62, corner_radius=0.24, color=GREEN, fill_color=GREEN, fill_opacity=1, stroke_width=0)
            chip_label = t(label, size=18, color=BLACK)
            actions.add(VGroup(chip, chip_label))
        actions.arrange(RIGHT, buff=0.22).next_to(role, DOWN, buff=0.45)
        doc = RoundedRectangle(width=5.0, height=4.5, corner_radius=0.24, color=WHITE, fill_color=WHITE, fill_opacity=1, stroke_width=0).move_to(RIGHT*3.4+DOWN*0.3)
        doc_head = t("Søknadsutkast", size=25, color=BLACK).move_to(doc.get_top()+DOWN*0.42)
        doc_lines = VGroup(*[Line(LEFT*1.65, RIGHT*(1.2 if i%3==0 else 1.65), color=BLACK, stroke_opacity=0.75, stroke_width=3) for i in range(7)])
        doc_lines.arrange(DOWN, buff=0.23).move_to(doc.get_center()+DOWN*0.20)
        arrow = Arrow(role.get_right(), doc.get_left(), color=GREEN, stroke_width=5, buff=0.28)

        self.add_subcaption("Når én rolle er valgt, blir neste handling konkret.", duration=7)
        self.play(FadeIn(title), run_time=0.7)
        self.play(FadeIn(role, scale=1.04), FadeIn(role_title), FadeIn(role_meta), run_time=1.0)
        self.play(LaggedStart(*[FadeIn(a, shift=UP*0.12) for a in actions], lag_ratio=0.16), run_time=1.1)
        self.play(Create(arrow), FadeIn(doc, shift=LEFT*0.15), FadeIn(doc_head), run_time=1.1)
        self.play(LaggedStart(*[Create(l) for l in doc_lines], lag_ratio=0.13), run_time=1.5)
        self.wait(1.5)
        fade_all(self)


class Scene05PilotProof(Scene):
    def construct(self):
        self.camera.background_color = WHITE
        title = t("Pilotbevis uten å eie kandidatene", size=40, color=BLACK).to_edge(UP, buff=0.62)
        subtitle = t("Kandidatstyrt og anonymisert innsikt", size=24, color=BLACK).next_to(title, DOWN, buff=0.20)
        panel = RoundedRectangle(width=10.2, height=4.7, corner_radius=0.34, color=BLACK, stroke_width=2, fill_color=SOFT_GRAY, fill_opacity=1).move_to(DOWN*0.25)
        stats = [("12", "relevante funn"), ("8", "startet søknad"), ("3", "klare til intervju")]
        blocks = VGroup()
        for number, label in stats:
            card = RoundedRectangle(width=2.55, height=2.35, corner_radius=0.25, color=WHITE, stroke_width=0, fill_color=WHITE, fill_opacity=1)
            n = t(number, size=58, color=GREEN)
            l = t(label, size=18, color=BLACK)
            blocks.add(VGroup(card, n, l).arrange(DOWN, buff=0.18))
        blocks.arrange(RIGHT, buff=0.52).move_to(panel.get_center()+UP*0.25)
        note = t("Dokumenterbar søknadsinteresse for campus og partnere", size=24, color=BLACK).move_to(panel.get_bottom()+UP*0.55)
        lock = VGroup(Circle(radius=0.20, color=GREEN, stroke_width=4), Rectangle(width=0.48, height=0.38, color=GREEN, fill_color=GREEN, fill_opacity=1, stroke_width=0)).arrange(DOWN, buff=-0.02).scale(0.8).next_to(subtitle, LEFT, buff=0.22)

        self.add_subcaption("Pilotverdien er innsikt på aggregert nivå, ikke skjult screening.", duration=7)
        self.play(FadeIn(title), FadeIn(subtitle), FadeIn(lock), run_time=0.9)
        self.play(Create(panel), run_time=0.8)
        self.play(LaggedStart(*[FadeIn(b, scale=1.03) for b in blocks], lag_ratio=0.18), run_time=1.5)
        self.play(FadeIn(note), run_time=0.8)
        self.wait(1.7)
        fade_all(self)


class Scene06Outro(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        line1 = t("Fra kaos til struktur.", size=52, color=WHITE).move_to(UP*1.3)
        line2 = t("Én flyt for CV, roller, søknader og trening.", size=25, color=MID_GRAY).next_to(line1, DOWN, buff=0.32)
        lockup = logo_lockup(1.15, color=WHITE).move_to(DOWN*0.55)
        underline = Line(LEFT*2.1, RIGHT*2.1, color=GREEN, stroke_width=5).next_to(lockup, DOWN, buff=0.52)
        cta = t("Intern´net", size=30, color=GREEN).next_to(underline, DOWN, buff=0.28)

        self.add_subcaption("Fra kaos til struktur. Internnet.", duration=6)
        self.play(FadeIn(line1, shift=UP*0.2), run_time=1.0)
        self.play(FadeIn(line2), run_time=0.8)
        self.play(GrowFromCenter(lockup[0]), Write(lockup[1]), Create(lockup[2]), run_time=1.4)
        self.play(Create(underline), FadeIn(cta), run_time=0.8)
        self.wait(1.8)
        fade_all(self)
