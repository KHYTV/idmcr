"""Generate the IDMCR hero image and per-area card covers (placeholders until real photos exist).
Run: python make_images.py <output assets/img dir>
Each image is drawn once at high resolution, then saved at several widths as JPEG and WebP
(e.g. hero-1920.jpg / hero-1920.webp) for srcset, plus the legacy name (hero.jpg) as a fallback.
"""
import math, random, sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = sys.argv[1]
NAVY = (11, 57, 107); NAVY_D = (8, 31, 60); BURG = (152, 29, 75); SKY = (156, 195, 238)
INK = (14, 36, 64); PAPER = (244, 246, 249); BLUSH = (248, 238, 242); MIST = (233, 239, 246)
SS = 3  # supersampling: drawing scale relative to the design coordinates
HERO_WIDTHS = (640, 960, 1280, 1920, 2560, 3200)
COVER_WIDTHS = (400, 800, 1200)
GRAIN = 3.0  # subtle film grain (0 = off) so flat fills read less like slides


def canvas(w, h, top, bottom, mesh=True):
    """Vertical gradient plus soft colour fields (a 'mesh gradient', like shader backgrounds)."""
    im = Image.new('RGB', (w * SS, h * SS), top)
    d = ImageDraw.Draw(im)
    for y in range(h * SS):
        t = y / (h * SS - 1)
        d.line([(0, y), (w * SS, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    if mesh:
        dark = sum(top) < 300
        a = (40, 105, 180) if dark else (255, 255, 255)
        b = (152, 29, 75) if dark else (214, 160, 190)
        field(im, (w * .18 * SS, h * .15 * SS), a, w * .55 * SS, 90 if dark else 150)
        field(im, (w * .92 * SS, h * .95 * SS), b, w * .5 * SS, 80 if dark else 70)
    return im


def field(im, c, color, r, alpha):
    small = Image.new('RGBA', (im.size[0] // 8, im.size[1] // 8), (0, 0, 0, 0))
    ImageDraw.Draw(small).ellipse([(c[0] - r) / 8, (c[1] - r) / 8, (c[0] + r) / 8, (c[1] + r) / 8], fill=color + (alpha,))
    small = small.filter(ImageFilter.GaussianBlur(r / 8 / 2.2)).resize(im.size, Image.BILINEAR)
    im.paste(small, (0, 0), small)


def grain(im):
    if not GRAIN:
        return im
    n = Image.effect_noise(im.size, 64).point(lambda v: max(0, min(255, round(128 + (v - 128) * GRAIN / 64 * 2))))
    return ImageChops.add(im, Image.merge('RGB', (n, n, n)), scale=1, offset=-128)


def finish(im, w, h, name, q=82):
    """Save `name` (e.g. 'covers/health.jpg') at every width in its set, JPEG + WebP, plus the legacy file."""
    stem = name[:-4]
    widths = HERO_WIDTHS if stem == 'hero' else COVER_WIDTHS
    legacy = 1920 if stem == 'hero' else 800
    total = 0
    for wd in widths:
        out = grain(im.resize((wd, round(wd * h / w)), Image.LANCZOS))
        for ext, kw in (('jpg', dict(quality=q, optimize=True, progressive=True)), ('webp', dict(quality=q - 4, method=6))):
            path = os.path.join(OUT, f'{stem}-{wd}.{ext}')
            out.save(path, 'JPEG' if ext == 'jpg' else 'WEBP', **kw)
            total += os.path.getsize(path)
        if wd == legacy:
            out.save(os.path.join(OUT, name), 'JPEG', quality=q, optimize=True, progressive=True)
    print(stem, widths, total // 1024, 'KB total')


def glow(im, pts, color, r, blur):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for x, y in pts:
        d.ellipse([x - r, y - r, x + r, y + r], fill=color + (110,))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    im.paste(layer, (0, 0), layer)


def hero():
    W, H = 2400, 1000
    rnd = random.Random(7)
    im = canvas(W, H, (9, 34, 66), (13, 52, 96), mesh=False)
    S = SS
    # soft light pools
    glow(im, [(1500 * S, 380 * S)], (40, 100, 170), 420 * S, 220 * S)
    glow(im, [(2050 * S, 760 * S)], (120, 30, 70), 300 * S, 200 * S)
    d = ImageDraw.Draw(im, 'RGBA')
    # fine grid
    for x in range(0, W * S, 80 * S):
        d.line([(x, 0), (x, H * S)], fill=(255, 255, 255, 10), width=S)
    for y in range(0, H * S, 80 * S):
        d.line([(0, y), (W * S, y)], fill=(255, 255, 255, 10), width=S)
    # flowing curves: scattered data resolving into ordered streams
    for k in range(26):
        amp = 60 + k * 9
        off = 260 + k * 22
        col = (156, 195, 238, 26 + (k % 5) * 10)
        if k in (11, 12):
            col = (230, 120, 160, 150)
        pts = []
        for xi in range(700, W + 40, 8):
            t = (xi - 700) / (W - 700)
            y = off + amp * math.sin(t * 3.2 + k * 0.23) * (1 - 0.55 * t) + 120 * t
            pts.append((xi * S, y * S))
        d.line(pts, fill=col, width=(3 if k in (11, 12) else 2) * S, joint='curve')
    # data points: dense, noisy cloud on the left that thins into the streams
    for _ in range(1400):
        x = rnd.gauss(900, 330)
        if x < 520 or x > W - 80:
            continue
        t = max(0.0, (x - 700) / (W - 700))
        k = rnd.randrange(26)
        base = 260 + k * 22 + (60 + k * 9) * math.sin(t * 3.2 + k * 0.23) * (1 - 0.55 * t) + 120 * t
        y = base + rnd.gauss(0, 140 * (1 - t) + 6)
        r = rnd.choice([2, 2, 3, 3, 4, 6])
        a = rnd.randint(60, 200)
        col = (255, 255, 255, a) if rnd.random() > 0.06 else (232, 118, 158, 230)
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=col)
    # highlighted nodes
    for x, y in [(1480, 520), (1760, 590), (2040, 640)]:
        k = 11
        d.ellipse([(x - 9) * S, (y - 9) * S, (x + 9) * S, (y + 9) * S], fill=(255, 255, 255, 255))
        d.ellipse([(x - 18) * S, (y - 18) * S, (x + 18) * S, (y + 18) * S], outline=(255, 255, 255, 120), width=2 * S)
    finish(im, W, H, 'hero.jpg', q=80)


def cover_network(name, bg, edge, node, hi, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, bg[0], bg[1]); d = ImageDraw.Draw(im, 'RGBA')
    nodes = [(rnd.uniform(60, W - 60), rnd.uniform(50, H - 50)) for _ in range(46)]
    for i, (x, y) in enumerate(nodes):
        near = sorted(range(len(nodes)), key=lambda j: (nodes[j][0] - x) ** 2 + (nodes[j][1] - y) ** 2)[1:4]
        for j in near:
            d.line([(x * S, y * S), (nodes[j][0] * S, nodes[j][1] * S)], fill=edge, width=2 * S)
    for i, (x, y) in enumerate(nodes):
        r = rnd.choice([5, 6, 8, 11])
        col = hi if i % 9 == 0 else node
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=col)
    finish(im, W, H, name)


def cover_line(name, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, BLUSH, (243, 228, 235)); d = ImageDraw.Draw(im, 'RGBA')
    for y in range(90, 460, 70):
        d.line([(60 * S, y * S), (740 * S, y * S)], fill=(152, 29, 75, 30), width=S)
    xs = list(range(60, 741, 10)); v = 300; mid = []
    for x in xs:
        v += rnd.gauss(-1.1, 9); mid.append((x, v))
    band = [(x * S, (y - 46 + 20 * math.sin(x / 70)) * S) for x, y in mid] + [(x * S, (y + 46) * S) for x, y in reversed(mid)]
    d.polygon(band, fill=(152, 29, 75, 40))
    d.line([(x * S, y * S) for x, y in mid], fill=BURG + (255,), width=5 * S, joint='curve')
    x, y = mid[-1]; d.ellipse([(x - 10) * S, (y - 10) * S, (x + 10) * S, (y + 10) * S], fill=BURG)
    # second series
    v = 340; sec = []
    for x in xs:
        v += rnd.gauss(-0.4, 6); sec.append((x * S, v * S))
    d.line(sec, fill=NAVY + (170,), width=3 * S, joint='curve')
    finish(im, W, H, name)


def cover_bars(name, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, PAPER, MIST); d = ImageDraw.Draw(im, 'RGBA')
    base = 430; n = 12; bw = 38; gap = 18; x0 = 70
    for i in range(n):
        h1 = 60 + i * 22 + rnd.uniform(-20, 20)
        x = x0 + i * (bw + gap)
        col = BURG if i == n - 2 else NAVY
        d.rounded_rectangle([x * S, (base - h1) * S, (x + bw) * S, base * S], radius=6 * S, fill=col + (235,))
        d.rounded_rectangle([x * S, (base - h1 * 0.45) * S, (x + bw) * S, base * S], radius=6 * S, fill=(156, 195, 238, 255))
    d.line([(50 * S, base * S), (750 * S, base * S)], fill=INK + (120,), width=2 * S)
    for i in range(14):
        x = rnd.uniform(80, 720); y = rnd.uniform(70, 160); r = rnd.choice([4, 5, 7])
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=NAVY + (90,))
    finish(im, W, H, name)


def cover_feed(name, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, NAVY, NAVY_D); d = ImageDraw.Draw(im, 'RGBA')
    for col in range(3):
        for row in range(4):
            x = 90 + col * 220 + (row % 2) * 18; y = 40 + row * 112 - col * 24
            hl = (col, row) in ((1, 1), (2, 2))
            d.rounded_rectangle([x * S, y * S, (x + 190) * S, (y + 92) * S], radius=12 * S,
                                fill=(255, 255, 255, 235 if hl else 40))
            fg = (14, 36, 64, 200) if hl else (255, 255, 255, 120)
            d.rounded_rectangle([(x + 16) * S, (y + 18) * S, (x + 56) * S, (y + 58) * S], radius=8 * S,
                                fill=BURG + (255,) if hl else (255, 255, 255, 70))
            for k, wdt in enumerate((104, 80, 92)):
                d.rounded_rectangle([(x + 70) * S, (y + 20 + k * 18) * S, (x + 70 + wdt) * S, (y + 28 + k * 18) * S], radius=4 * S, fill=fg)
    finish(im, W, H, name)


def cover_scatter(name, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, INK, (10, 26, 48)); d = ImageDraw.Draw(im, 'RGBA')
    for x in range(80, 760, 60):
        d.line([(x * S, 40 * S), (x * S, 460 * S)], fill=(255, 255, 255, 18), width=S)
    for y in range(40, 470, 60):
        d.line([(60 * S, y * S), (760 * S, y * S)], fill=(255, 255, 255, 18), width=S)
    for _ in range(170):
        x = rnd.uniform(80, 740); y = 430 - (x - 80) * 0.48 + rnd.gauss(0, 46)
        r = rnd.choice([3, 4, 5]); col = SKY + (rnd.randint(120, 230),)
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=col)
    d.line([(80 * S, 432 * S), (740 * S, 115 * S)], fill=(232, 118, 158, 255), width=5 * S)
    finish(im, W, H, name)


def cover_default(name):
    W, H = 800, 500; S = SS
    im = canvas(W, H, MIST, PAPER); d = ImageDraw.Draw(im, 'RGBA')
    cx, cy = 560, 330
    for i in range(9):
        r = 60 + i * 34
        col = (BURG if i % 3 == 0 else NAVY) + (200 - i * 18,)
        d.arc([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], 140 + i * 6, 330 - i * 4, fill=col, width=6 * S)
    finish(im, W, H, name)


os.makedirs(os.path.join(OUT, 'covers'), exist_ok=True)
hero()
cover_network('covers/misinfo.jpg', (MIST, (222, 231, 242)), (11, 57, 107, 70), NAVY + (230,), BURG + (255,), 3)
cover_line('covers/health.jpg', 5)
cover_bars('covers/dataviz.jpg', 9)
cover_feed('covers/platforms.jpg', 2)
cover_scatter('covers/methods.jpg', 4)
cover_default('covers/default.jpg')


def cover_dotmap(name, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, PAPER, MIST); d = ImageDraw.Draw(im, 'RGBA')
    for gx in range(40, 780, 22):
        for gy in range(40, 480, 22):
            v = math.sin(gx / 90) + math.cos(gy / 70) + rnd.uniform(-.4, .4)
            if v < -0.2:
                continue
            hot = (gx - 520) ** 2 + (gy - 220) ** 2 < 110 ** 2
            r = 6 if hot else 4 + (v > 1)
            d.ellipse([(gx - r) * S, (gy - r) * S, (gx + r) * S, (gy + r) * S], fill=(BURG + (230,)) if hot else (NAVY + (90 + int(v * 50),)))
    finish(im, W, H, name)


def cover_donut(name):
    W, H = 800, 500; S = SS
    im = canvas(W, H, BLUSH, (240, 226, 233)); d = ImageDraw.Draw(im, 'RGBA')
    cx, cy, R = 300, 250, 160
    parts = [(0, 140, BURG), (140, 250, NAVY), (250, 320, SKY), (320, 360, (200, 170, 185))]
    for a0, a1, col in parts:
        d.pieslice([(cx - R) * S, (cy - R) * S, (cx + R) * S, (cy + R) * S], a0 - 90, a1 - 92, fill=col)
    d.ellipse([(cx - 92) * S, (cy - 92) * S, (cx + 92) * S, (cy + 92) * S], fill=BLUSH)
    for i, (col, w) in enumerate([(BURG, 200), (NAVY, 160), (SKY, 120)]):
        y = 170 + i * 60
        d.rounded_rectangle([530 * S, y * S, 552 * S, (y + 22) * S], radius=5 * S, fill=col)
        d.rounded_rectangle([566 * S, (y + 6) * S, (566 + w * .8) * S, (y + 16) * S], radius=5 * S, fill=INK + (90,))
    finish(im, W, H, name)


def cover_waves(name):
    W, H = 800, 500; S = SS
    im = canvas(W, H, NAVY_D, NAVY); d = ImageDraw.Draw(im, 'RGBA')
    for k in range(18):
        pts = [(x * S, (250 + (k - 9) * 14 + 70 * math.sin(x / 120 + k * .35) * math.cos(x / 400)) * S) for x in range(0, W + 10, 6)]
        col = (232, 118, 158, 230) if k == 6 else SKY + (40 + k * 7,)
        d.line(pts, fill=col, width=(4 if k == 6 else 2) * S, joint='curve')
    finish(im, W, H, name)


def cover_bubbles(name, seed):
    W, H = 800, 500; S = SS; rnd = random.Random(seed)
    im = canvas(W, H, MIST, PAPER); d = ImageDraw.Draw(im, 'RGBA')
    d.line([(70 * S, 440 * S), (740 * S, 440 * S)], fill=INK + (110,), width=2 * S)
    d.line([(70 * S, 60 * S), (70 * S, 440 * S)], fill=INK + (110,), width=2 * S)
    for i in range(26):
        x = rnd.uniform(110, 720); y = rnd.uniform(90, 410); r = rnd.choice([10, 14, 20, 28, 36])
        col = (BURG + (170,)) if i in (3, 11) else (NAVY + (60 + rnd.randint(0, 70),))
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=col, outline=(255, 255, 255, 200), width=2 * S)
    finish(im, W, H, name)


cover_dotmap('covers/extra-1.jpg', 11)
cover_donut('covers/extra-2.jpg')
cover_waves('covers/extra-3.jpg')
cover_bubbles('covers/extra-4.jpg', 13)


def grain_tile():
    n = Image.effect_noise((160, 160), 60).convert('L')
    n.save(os.path.join(OUT, 'grain.png'), optimize=True)
    print('grain.png', os.path.getsize(os.path.join(OUT, 'grain.png')) // 1024, 'KB')


grain_tile()
