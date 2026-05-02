from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio.v2 as imageio

OUT_DIR = Path('/Users/martinjostad/Desktop/Internnet/app/internnet-mvp/marketing/promo-video')
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT = OUT_DIR / 'internnet_launch_promo_v1.mp4'
FONT_PATH = OUT_DIR / 'fonts' / 'Montserrat-Regular.ttf'

W, H = 1920, 1080
FPS = 30
DURATION = 20.0
TOTAL = int(FPS * DURATION)

GREEN = (0, 201, 37)
GREEN_DARK = (0, 170, 0)
WHITE = (255, 255, 255)
SOFT = (214, 225, 219)
BLACK = (3, 4, 4)
PURPLE = (156, 76, 255)
MAGENTA = (241, 58, 203)
NAVY = (5, 7, 15)

# Background coordinate grids, precomputed for speed.
yy, xx = np.mgrid[0:H, 0:W]

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)
def ease_out(x): return 1 - (1 - clamp(x)) ** 3
def scene_alpha(t, start, end, fade=0.55): return smooth((t - start) / fade) * smooth((end - t) / fade)

def font(size):
    if FONT_PATH.exists():
        return ImageFont.truetype(str(FONT_PATH), size=size)
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', size=size)

def rgba(c, a): return (*c, int(255 * clamp(a)))

def make_bg(t):
    base = np.zeros((H, W, 3), dtype=np.float32)
    base[:] = NAVY
    # subtle vertical vignette
    base += np.linspace(0, 11, H, dtype=np.float32)[:, None, None]

    def glow(cx, cy, radius, color, strength):
        d2 = (xx - cx) ** 2 + (yy - cy) ** 2
        g = np.exp(-d2 / (2 * radius * radius)) * strength
        for i, v in enumerate(color):
            base[:, :, i] += g * v

    glow(1540 + 95 * math.sin(t * .65), 245 + 48 * math.cos(t * .42), 455, PURPLE, .28)
    glow(1690, 855 + 62 * math.sin(t * .46), 410, MAGENTA, .18)
    glow(350 + 82 * math.sin(t * .38), 820, 420, GREEN, .16)
    glow(970, 545, 520, (0, 70, 22), .20)

    # vignette dark corners
    dist = ((xx - W/2)/(W/2))**2 + ((yy - H/2)/(H/2))**2
    vig = np.clip(1 - 0.50 * dist, 0.42, 1.0)
    base *= vig[:, :, None]
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')

def draw_soft_glow(img, center, radius, color, alpha):
    layer = Image.new('RGBA', img.size, (0,0,0,0))
    d = ImageDraw.Draw(layer)
    for i in range(16, 0, -1):
        r = radius * i / 16
        a = alpha * (i / 16) ** 2
        d.ellipse((center[0]-r, center[1]-r, center[0]+r, center[1]+r), fill=rgba(color, a/16))
    img.alpha_composite(layer)

def text(draw, xy, s, size, fill=WHITE, anchor='mm', align='center', alpha=1.0, spacing=10):
    sw = 1 if size <= 72 else 0
    draw.multiline_text(xy, s, font=font(size), fill=rgba(fill, alpha), anchor=anchor, align=align, spacing=spacing, stroke_width=sw, stroke_fill=rgba((0,0,0), alpha*.45))

def draw_panel(draw, rect, alpha=0.7, stroke=GREEN, radius=52, width=2, fill=(8, 11, 18)):
    draw.rounded_rectangle(rect, radius=radius, fill=rgba(fill, alpha), outline=rgba(stroke, alpha * .75), width=width)

def draw_logo_mark(draw, x, y, scale=1.0, alpha=1.0):
    def p(points): return [(x + px*scale, y + py*scale) for px,py in points]
    draw.polygon(p([(7,35),(145,1),(145,76),(7,112)]), fill=rgba(GREEN, alpha))
    draw.polygon(p([(35,124),(146,89),(185,128),(63,149)]), fill=rgba(GREEN_DARK, alpha))

def draw_logo(draw, cx, cy, scale=1.0, alpha=1.0, light=True):
    mark_w = 190 * scale
    total_w = mark_w + 26*scale + 470*scale
    start_x = cx - total_w/2
    draw_logo_mark(draw, start_x, cy - 78*scale, scale, alpha)
    color = WHITE if light else BLACK
    size = int(108 * scale)
    # Variable Montserrat has tight tracking in source logo. Approximate by positioning words manually.
    text(draw, (start_x + mark_w + 24*scale, cy - 6*scale), 'Intern', size, fill=color, anchor='lm', align='left', alpha=alpha)
    text(draw, (start_x + mark_w + 300*scale, cy - 6*scale), 'net', size, fill=color, anchor='lm', align='left', alpha=alpha)
    # green acute/parallelogram above the gap
    ax = start_x + mark_w + 296*scale
    ay = cy - 70*scale
    w = 36*scale
    h = 10*scale
    draw.polygon([(ax,ay+h),(ax+w,ay),(ax+w+7*scale,ay+h),(ax+7*scale,ay+2*h)], fill=rgba(GREEN, alpha))

def draw_card(draw, x, y, w, h, title, sub, progress, alpha):
    draw_panel(draw, (x,y,x+w,y+h), alpha=alpha*.82, stroke=GREEN, radius=30, width=2, fill=(7,10,15))
    text(draw, (x+34, y+36), title, 31, fill=WHITE, anchor='lm', align='left', alpha=alpha)
    text(draw, (x+34, y+91), sub, 22, fill=WHITE, anchor='la', align='left', alpha=alpha*.88, spacing=9)
    draw.rounded_rectangle((x+34, y+h-40, x+w-34, y+h-30), radius=5, fill=rgba((24,36,28), alpha))
    draw.rounded_rectangle((x+34, y+h-40, x+34+(w-68)*clamp(progress), y+h-30), radius=5, fill=rgba(GREEN, alpha))

def render_frame(t):
    img = make_bg(t).convert('RGBA')
    draw = ImageDraw.Draw(img)

    # deterministic floating particles
    for i in range(42):
        px = (i * 211) % W + math.sin(t + i) * 22
        py = (i * 89) % H + math.cos(t*.7 + i) * 18
        a = .07 + .10 * (math.sin(t*1.3 + i) + 1) / 2
        r = 1.5 + (i % 4) * .35
        draw.ellipse((px-r,py-r,px+r,py+r), fill=rgba(WHITE, a))

    # Scene 1
    a = scene_alpha(t, 0.0, 4.2)
    if a > .001:
        p = ease_out((t - .25) / 1.55)
        draw_panel(draw, (430,327,1490,687), alpha=a*.52, stroke=PURPLE, radius=58, width=2, fill=(7,9,16))
        draw_logo(draw, 960, 492, scale=1.16 + .05*(1-p), alpha=a*p, light=True)
        text(draw, (960, 660), 'career operating system', 28, fill=SOFT, alpha=a*.82*p)

    # Scene 2
    a = scene_alpha(t, 3.6, 7.2)
    if a > .001:
        text(draw, (960, 380), 'Jobbsøking er ikke mangel på annonser.', 66, fill=WHITE, alpha=a)
        text(draw, (960, 495), 'Det er mangel på retning.', 88, fill=GREEN, alpha=a)
        text(draw, (960, 620), 'Intern’net gjør ekte stillinger om til en konkret søknadsflyt.', 34, fill=SOFT, alpha=a*.86)

    # Scene 3
    a = scene_alpha(t, 6.6, 12.0)
    if a > .001:
        draw_logo(draw, 190, 82, scale=.36, alpha=a*.86, light=True)
        text(draw, (960, 160), 'Fra roller til handling', 68, fill=WHITE, alpha=a)
        local = clamp((t - 7.0) / 4.0)
        base_y, gap, card_w = 318, 30, 390
        start_x = 210
        draw_card(draw, start_x, base_y, card_w, 220, '1. Finn riktige roller', 'Internship-, trainee- og\ngraduate-stillinger i én hub.', smooth(local*1.25), a)
        draw_card(draw, start_x+card_w+gap, base_y, card_w, 220, '2. Se match og gap', 'Forstå hva du har, hva du\nmangler og hva du gjør først.', smooth(local*1.25-.22), a)
        draw_card(draw, start_x+(card_w+gap)*2, base_y, card_w, 220, '3. Søk bedre', 'CV, søknad og intervjutrening\ntilpasset hver annonse.', smooth(local*1.25-.42), a)
        text(draw, (960, 674), 'privacy-first  ·  student-first  ·  pilotklar', 31, fill=WHITE, alpha=a*.82)

    # Scene 4
    a = scene_alpha(t, 11.2, 16.0)
    if a > .001:
        draw_panel(draw, (360,240,1560,776), alpha=a*.74, stroke=GREEN, radius=56, width=2, fill=(7,10,16))
        text(draw, (960, 347), 'Launchpakke', 32, fill=GREEN, alpha=a*.92)
        text(draw, (960, 450), 'Internship Application Sprint', 78, fill=WHITE, alpha=a)
        text(draw, (960, 548), 'Workshop + AI-coach + anonymisert innsikt for campus', 36, fill=SOFT, alpha=a*.86)
        text(draw, (960, 632), 'bygget for studenter som skal søke internship, trainee og graduate', 26, fill=SOFT, alpha=a*.70)

    # Scene 5
    a = scene_alpha(t, 15.1, 20.0, fade=.75)
    if a > .001:
        draw_panel(draw, (390,292,1530,732), alpha=a*.68, stroke=PURPLE, radius=62, width=2, fill=(7,9,16))
        draw_logo(draw, 960, 456, scale=1.05, alpha=a, light=True)
        text(draw, (960, 620), 'Chat deg inn i riktig rolle.', 44, fill=SOFT, alpha=a*.90)
        draw.rounded_rectangle((745,702,1175,776), radius=37, fill=rgba(GREEN, a))
        text(draw, (960, 740), 'Bli med på piloten', 27, fill=BLACK, alpha=a)

    return np.asarray(img.convert('RGB'))

if __name__ == '__main__':
    if OUT.exists():
        OUT.unlink()
    writer = imageio.get_writer(str(OUT), fps=FPS, codec='libx264', quality=9, macro_block_size=1, ffmpeg_params=['-pix_fmt','yuv420p','-movflags','+faststart'])
    try:
        for frame in range(TOTAL):
            t = frame / FPS
            writer.append_data(render_frame(t))
            if frame % 60 == 0:
                print(f'rendered frame {frame}/{TOTAL}')
    finally:
        writer.close()
    print(f'DONE: {OUT}')
