"""Animação satisfatória de limpeza de banheiro (vídeo vertical 1080x1920).

Gera tudo de forma procedural (imagens + som) e exporta um MP4 pronto para
TikTok / Reels / Shorts.

Uso:  python3 render.py [saida.mp4]
Requer: numpy, Pillow, ffmpeg.
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "limpeza_banheiro.mp4")
FONT_PATH = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"

YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
_fonts = {}


def F(size):
    size = int(size)
    if size not in _fonts:
        _fonts[size] = ImageFont.truetype(FONT_PATH, size)
    return _fonts[size]


def col(r, g, b):
    return np.array([r, g, b], np.float32)


def noise(scale, seed, shape=(H, W)):
    h, w = shape
    r = np.random.default_rng(seed)
    a = r.random((max(2, int(h / scale)), max(2, int(w / scale)))).astype(np.float32)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC))


def fbm(scale, seed, octaves=4):
    out = np.zeros((H, W), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        out += amp * noise(scale / (2 ** o), seed + o)
        tot += amp
        amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def smooth(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return 0.7 * x + 0.3 * (0.5 - 0.5 * math.cos(math.pi * x))


def ellipse_kernel(a, b, soft=0.25):
    ys, xs = np.mgrid[-b - 2:b + 3, -a - 2:a + 3].astype(np.float32)
    r = np.sqrt((xs / a) ** 2 + (ys / b) ** 2)
    return np.clip((1 - r) / soft, 0, 1)


def stamp(M, k, cx, cy, s=1.0, add=False):
    kh, kw = k.shape
    x0, y0 = int(round(cx)) - kw // 2, int(round(cy)) - kh // 2
    xa, ya = max(x0, 0), max(y0, 0)
    xb, yb = min(x0 + kw, W), min(y0 + kh, H)
    if xa >= xb or ya >= yb:
        return
    sub = k[ya - y0:yb - y0, xa - x0:xb - x0] * s
    reg = M[ya:yb, xa:xb]
    if add:
        reg += sub
        np.minimum(reg, 1, out=reg)
    else:
        np.maximum(reg, sub, out=reg)


def tiles(tile, grout, ox, oy):
    gx = (XX + ox) % tile
    gy = (YY + oy) % tile
    g = ((gx < grout) | (gy < grout)).astype(np.float32)
    g = blur(g, 1.3)
    L = tile - grout
    u, v, e = gx - grout, gy - grout, 10.0
    top = np.clip(1 - v / e, 0, 1)
    left = np.clip(1 - u / e, 0, 1)
    bot = np.clip(1 - (L - v) / e, 0, 1)
    right = np.clip(1 - (L - u) / e, 0, 1)
    bev = (0.07 * (top + left) - 0.09 * (bot + right)) * (1 - g)
    tid = np.floor((XX + ox) / tile) * 37 + np.floor((YY + oy) / tile) * 101
    var = (np.sin(tid * 12.9898) * 43758.5453) % 1
    return g, bev, var


def text(d, xy, s, size, fill=(255, 255, 255, 255), stroke=8, anchor="mm"):
    d.text(xy, s, font=F(size), fill=fill, anchor=anchor,
           stroke_width=stroke, stroke_fill=(0, 0, 0, 255))


def sparkle(d, x, y, r, a=255):
    if r < 2:
        return
    pts = []
    for i in range(8):
        ang = i * math.pi / 4 + math.pi / 8 * 0
        rr = r if i % 2 == 0 else r * 0.2
        pts.append((x + rr * math.cos(ang), y + rr * math.sin(ang)))
    d.polygon(pts, fill=(255, 255, 255, a))
    q = r * 0.28
    d.ellipse((x - q, y - q, x + q, y + q), fill=(255, 255, 240, a))


def rrect(d, cx, cy, length, width, ang, fill, outline=None, w=4):
    c, s = math.cos(ang), math.sin(ang)
    hl, hw = length / 2, width / 2
    pts = [(cx + c * dx - s * dy, cy + s * dx + c * dy)
           for dx, dy in [(-hl, -hw), (hl, -hw), (hl, hw), (-hl, hw)]]
    d.polygon(pts, fill=fill, outline=outline, width=w)


def hud(d, label, pct):
    text(d, (W // 2, 190), label, 54, stroke=7)
    bx0, bx1, by0, by1 = 150, 930, 245, 305
    d.rounded_rectangle((bx0, by0, bx1, by1), radius=30, fill=(0, 0, 0, 160),
                        outline=(255, 255, 255, 255), width=5)
    fw = int((bx1 - bx0 - 14) * pct)
    if fw > 40:
        d.rounded_rectangle((bx0 + 7, by0 + 7, bx0 + 7 + fw, by1 - 7), radius=23,
                            fill=(70, 225, 120, 255))
    text(d, (W // 2, 276), f"LIMPO {int(round(pct * 100))}%", 38, stroke=5)


class Particles:
    def __init__(self):
        self.p = []  # [x, y, vx, vy, life, maxlife, r, color]

    def spawn(self, x, y, vx, vy, life, r, c):
        self.p.append([x, y, vx, vy, life, life, r, c])

    def step(self, d, dt=1 / FPS, g=1600):
        alive = []
        for q in self.p:
            q[0] += q[2] * dt
            q[1] += q[3] * dt
            q[3] += g * dt
            q[4] -= dt
            if q[4] > 0:
                alive.append(q)
                a = int(255 * min(1, q[4] / q[5] * 1.6))
                r = q[6]
                d.ellipse((q[0] - r, q[1] - r, q[0] + r, q[1] + r), fill=q[7] + (a,))
        self.p = alive


def end_sparkles(d, t, t0, seed, region, n=14):
    if t < t0:
        return
    r = np.random.default_rng(seed)
    x0, y0, x1, y1 = region
    for i in range(n):
        st = t0 + r.random() * 0.5
        px, py = r.uniform(x0, x1), r.uniform(y0, y1)
        size = r.uniform(30, 70)
        p = (t - st) / 0.55
        if 0 < p < 1:
            sparkle(d, px, py, size * math.sin(math.pi * p))


# ---------------------------------------------------------------- CENA 1
class Wash:
    """Lavadora de alta pressão revelando azulejos brancos."""
    dur = 9.0
    label = "PARTE 1/3 • AZULEJOS"

    def __init__(self):
        g, bev, var = tiles(180, 11, 0, 40)
        g3 = g[..., None]
        tilec = col(238, 243, 247)[None, None] * (0.985 + 0.03 * var[..., None])
        diag = XX * 0.55 + YY * 0.3
        gloss = np.exp(-((diag - 900) / 260) ** 2) * 22 + np.exp(-((diag - 1700) / 110) ** 2) * 14
        C = tilec * (1 + bev[..., None]) + (gloss * (1 - g))[..., None]
        C = C * (1 - g3) + col(206, 210, 212) * g3
        self.C = C.astype(np.float32)

        n1, n2 = fbm(260, 11), fbm(70, 21)
        r = np.random.default_rng(5)
        s = r.random((H // 260 + 2, W // 7)).astype(np.float32)
        streak = np.asarray(Image.fromarray(s).resize((W, H), Image.BICUBIC))
        a = np.clip(0.42 + 0.45 * n1 + 0.18 * (YY / H) + 0.22 * (streak - 0.5), 0.15, 0.96)
        dirt = col(138, 112, 66) * (1 - n2[..., None]) + col(88, 72, 44) * n2[..., None]
        D = self.C * (1 - a[..., None]) + dirt * a[..., None]
        gd = col(46, 38, 26) * (0.7 + 0.6 * n2[..., None])
        D = D * (1 - g3) + gd * g3
        sp = noise(5, 41)
        spots = np.clip((sp - 0.83) * 7, 0, 1) * np.clip(n1 * 1.6 - 0.3, 0, 1)
        D = D * (1 - 0.65 * spots[..., None]) + col(30, 45, 28) * (0.3 * spots[..., None])
        self.D = D.astype(np.float32)

        self.M = np.zeros((H, W), np.float32)
        self.wet = np.zeros((H, W), np.float32)
        self.k = ellipse_kernel(30, 138, 0.22)
        self.parts = Particles()
        self.rows = np.linspace(120, H - 120, 10)
        self.t0, self.t1 = 0.25, 8.3
        self.prev = None
        self.frames = int(self.dur * FPS)

    def pos(self, t):
        u = min(max((t - self.t0) / (self.t1 - self.t0), 0), 1)
        n = len(self.rows)
        tot = u * n
        i = min(int(tot), n - 1)
        f = tot - i
        fx = ease(f / 0.86)
        x = -70 + (W + 140) * fx if i % 2 == 0 else W + 70 - (W + 140) * fx
        y = self.rows[i] + 6 * math.sin(t * 9)
        if f > 0.86 and i < n - 1:
            y += (self.rows[i + 1] - self.rows[i]) * smooth((f - 0.86) / 0.14)
        return x, y

    def render(self, i):
        t = i / FPS
        spraying = self.t0 <= t <= self.t1
        aud = {"spray": 1.0 if spraying else 0.0}
        if spraying:
            tp = max(self.t0, t - 1 / FPS) if self.prev is not None else t
            for s in np.linspace(tp, t, 10):
                x, y = self.pos(s)
                stamp(self.M, self.k, x, y)
                stamp(self.wet, self.k, x, y)
            self.prev = t
        self.wet *= 0.955
        M3 = self.M[..., None]
        base = self.D + (self.C - self.D) * M3 + (self.wet * 10)[..., None]

        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        x, y = self.pos(t)
        out = 0.0
        if t > self.t1:
            out = smooth((t - self.t1) / 0.5)
        if spraying:
            r = np.random.default_rng(i)
            for _ in range(42):
                py = y + r.uniform(-130, 130)
                ang = r.uniform(0, 2 * math.pi)
                sp = r.uniform(250, 950)
                dirty = self.M[int(min(max(py, 0), H - 1)), int(min(max(x, 0), W - 1))] < 0.5 or r.random() < 0.45
                c = (122, 96, 58) if dirty and r.random() < 0.6 else (225, 238, 255)
                self.parts.spawn(x, py, math.cos(ang) * sp, math.sin(ang) * sp - 200,
                                 r.uniform(0.2, 0.55), r.uniform(2, 6), c)
        self.parts.step(d)
        nx, ny = x + 120 + out * 700, y + 330 + out * 900
        if spraying:
            d.polygon([(nx, ny), (x, y - 138), (x, y + 138)], fill=(255, 255, 255, 55))
            d.polygon([(nx, ny), (x, y - 70), (x, y + 70)], fill=(255, 255, 255, 85))
            d.ellipse((x - 34, y - 150, x + 34, y + 150), fill=(255, 255, 255, 90))
            d.ellipse((x - 14, y - 135, x + 14, y + 135), fill=(255, 255, 255, 170))
        ex, ey = nx + 560, ny + 880
        d.line([(nx, ny), (ex, ey)], fill=(62, 62, 68, 255), width=30)
        d.line([(nx - 8, ny + 2), (ex - 8, ey + 2)], fill=(150, 150, 160, 255), width=7)
        rrect(d, nx + 10, ny + 16, 70, 40, math.atan2(880, 560), (200, 150, 50, 255), (90, 60, 10, 255))
        rrect(d, ex - 40, ey - 60, 260, 120, math.atan2(880, 560), (230, 200, 30, 255), (40, 40, 40, 255))

        pct = min(1.0, float(self.M.mean()) / 0.985)
        if t > self.t1:
            pct = 1.0
        hud(d, self.label, pct)
        if t < 2.8:
            p = smooth(t / 0.25)
            a = int(255 * (1 - smooth((t - 2.4) / 0.4)))
            text(d, (W // 2, 470), "ESSE BANHEIRO FICOU", 62 * (0.6 + 0.4 * p), (255, 255, 255, a), 7)
            text(d, (W // 2, 565), "3 ANOS SEM LIMPEZA", 92 * (0.6 + 0.4 * p), (255, 222, 40, a), 9)
        end_sparkles(d, t, self.t1 + 0.05, 101, (60, 380, W - 60, H - 300))
        if abs(t - (self.t1 + 0.1)) < 0.5 / FPS:
            aud["ding"] = 1
        return base, ov, aud


# ---------------------------------------------------------------- CENA 2
class Mirror:
    """Espelho embaçado: espuma + rodo."""
    dur = 8.6
    label = "PARTE 2/3 • ESPELHO"
    X0, Y0, X1, Y1 = 110, 380, 970, 1560

    def __init__(self):
        g, bev, var = tiles(180, 10, 30, 0)
        g3 = g[..., None]
        wall = col(190, 224, 216)[None, None] * (0.98 + 0.04 * var[..., None]) * (1 + bev[..., None])
        wall = wall * (1 - g3) + col(232, 236, 234) * g3
        X0, Y0, X1, Y1 = self.X0, self.Y0, self.X1, self.Y1

        frame = Image.new("L", (W, H), 0)
        ImageDraw.Draw(frame).rounded_rectangle((X0 - 28, Y0 - 28, X1 + 28, Y1 + 28), radius=48, fill=255)
        fm = np.asarray(frame).astype(np.float32)[..., None] / 255
        mm = Image.new("L", (W, H), 0)
        ImageDraw.Draw(mm).rounded_rectangle((X0, Y0, X1, Y1), radius=26, fill=255)
        self.mm = np.asarray(mm.filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 255
        frame_col = col(205, 206, 212) * (0.85 + 0.25 * (1 - (YY - Y0) / (Y1 - Y0)))[..., None].clip(0.7, 1.15)

        # reflexo limpo
        ref = Image.new("RGB", (W, H))
        rd = ImageDraw.Draw(ref)
        for yy in range(Y0, Y1 + 1, 4):
            k = (yy - Y0) / (Y1 - Y0)
            c = tuple(int(a * (1 - k) + b * k) for a, b in zip((214, 230, 236), (138, 162, 176)))
            rd.rectangle((0, yy, W, yy + 4), fill=c)
        rd.rectangle((160, 760, 420, Y1 + 10), fill=(96, 110, 122))
        rd.rectangle((700, 960, 900, 1330), fill=(226, 120, 104))
        rd.rectangle((690, 940, 910, 960), fill=(180, 180, 186))
        ref = ref.filter(ImageFilter.GaussianBlur(5))
        glow = Image.new("L", (W, H), 0)
        ImageDraw.Draw(glow).ellipse((420, 420, 660, 560), fill=255)
        glow = np.asarray(glow.filter(ImageFilter.GaussianBlur(40))).astype(np.float32)[..., None] / 255
        refa = np.asarray(ref).astype(np.float32) + glow * 120
        shine = Image.new("L", (W, H), 0)
        sd = ImageDraw.Draw(shine)
        sd.polygon([(560, Y0), (700, Y0), (300, Y1), (160, Y1)], fill=60)
        sd.polygon([(760, Y0), (810, Y0), (410, Y1), (360, Y1)], fill=45)
        shine = np.asarray(shine.filter(ImageFilter.GaussianBlur(6))).astype(np.float32)[..., None]
        refa = refa + shine
        mm3 = self.mm[..., None]
        base = wall * (1 - fm) + frame_col * fm
        self.C = (base * (1 - mm3) + refa * mm3).astype(np.float32)

        # espelho sujo
        n1 = fbm(180, 51)
        haze = 0.5 + 0.25 * n1
        dirty = refa * (1 - haze[..., None]) + col(196, 192, 176) * haze[..., None]
        spots = Image.new("L", (W, H), 0)
        sd = ImageDraw.Draw(spots)
        r = np.random.default_rng(9)
        for _ in range(1600):
            x, y, rr = r.uniform(X0, X1), r.uniform(Y0, Y1), r.uniform(2, 10)
            sd.ellipse((x - rr, y - rr, x + rr, y + rr), outline=int(r.uniform(90, 220)), width=2)
        for _ in range(60):
            x, y, rr = r.uniform(X0, X1), r.uniform(Y0 + 400, Y1), r.uniform(4, 16)
            sd.ellipse((x - rr, y - rr, x + rr, y + rr), fill=230)
        sp = np.asarray(spots.filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32)[..., None] / 255
        dirty = dirty * (1 - sp) + col(240, 240, 232) * sp
        self.D = (base * (1 - mm3) + dirty * mm3).astype(np.float32)

        t1 = noise(7, 61) * 0.5 + noise(18, 62) * 0.5
        self.foam_rgb = (215 + 40 * t1)[..., None] * np.array([1, 1, 1.01], np.float32)
        self.foam_a = np.clip(0.97 + 0.15 * (noise(12, 63) - 0.5), 0, 1)
        self.Fo = np.zeros((H, W), np.float32)
        self.M = np.zeros((H, W), np.float32)
        self.blob = ellipse_kernel(260, 260, 0.5)
        cols = [X0 + (X1 - X0) * (0.5 + j) / 3 for j in range(3)]
        rows = [Y0 + (Y1 - Y0) * (0.5 + k) / 4 for k in range(4)]
        self.targets = []
        for k, ry in enumerate(rows):
            for cx in (cols if k % 2 == 0 else cols[::-1]):
                self.targets.append((cx, ry))
        self.lane_w = (X1 - X0) / 4
        self.parts = Particles()
        self.frames = int(self.dur * FPS)

    def render(self, i):
        t = i / FPS
        aud = {}
        X0, Y0, X1, Y1 = self.X0, self.Y0, self.X1, self.Y1
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        rng = np.random.default_rng(1000 + i)

        # 1) borrifar espuma
        sp0, sp1 = 0.3, 2.7
        spraying = sp0 <= t < sp1
        if spraying:
            idx = min(int((t - sp0) / 0.2), len(self.targets) - 1)
            tx, ty = self.targets[idx]
            tx += rng.uniform(-40, 40)
            ty += rng.uniform(-40, 40)
            stamp(self.Fo, self.blob, tx, ty, 0.3, add=True)
            if (i - int(sp0 * FPS)) % 6 == 0:
                aud["psst"] = 1

        # 2) rodo
        q0, lane_t = 3.0, 1.25
        sq = None
        if q0 <= t < q0 + 4 * lane_t:
            lane = int((t - q0) / lane_t)
            f = (t - q0 - lane * lane_t) / lane_t
            lx0 = X0 + lane * self.lane_w
            lx1 = lx0 + self.lane_w
            ytop, ybot = Y0 - 40, Y1 + 70
            if f < 0.8:
                fp = f / 0.8
                y = ytop + (ybot - ytop) * ease(fp)
                self.M[max(0, ytop - 20):int(y), int(max(X0, lx0 - 10)):int(min(X1, lx1 + 10))] = 1
                sq = (lx0, lx1, y, fp, lane)
                if abs(f) < 0.5 / FPS / lane_t:
                    aud["squeak"] = 1
                aud["swish"] = 1
            else:
                fp = (f - 0.8) / 0.2
                nl = min(lane + 1, 3)
                nx0 = X0 + nl * self.lane_w
                y = ybot + (ytop - ybot) * smooth(fp)
                xx = lx0 + (nx0 - lx0) * smooth(fp)
                sq = (xx, xx + self.lane_w, y, None, lane)

        mm = self.mm
        Mv = self.M * mm
        base = self.D + (self.C - self.D) * Mv[..., None]
        A = (np.clip(self.Fo * 1.6, 0, 1) * self.foam_a * (1 - self.M) * mm)[..., None]
        base = base * (1 - A) + self.foam_rgb * A

        # desenhar frasco borrifador
        if t < 3.0:
            slide = smooth((t - 2.7) / 0.3)
            bx, by = 930 + slide * 400, 1640
            if spraying:
                idx = min(int((t - sp0) / 0.2), len(self.targets) - 1)
                tx, ty = self.targets[idx]
                d.polygon([(bx - 70, by - 230), (tx - 120, ty - 90), (tx + 90, ty + 120)],
                          fill=(255, 255, 255, 60))
                for _ in range(25):
                    u = rng.random()
                    px = bx - 70 + (tx - bx + 70) * u + rng.uniform(-60, 60) * u
                    py = by - 230 + (ty - by + 230) * u + rng.uniform(-60, 60) * u
                    rr = rng.uniform(2, 5)
                    d.ellipse((px - rr, py - rr, px + rr, py + rr), fill=(255, 255, 255, 200))
            d.rounded_rectangle((bx - 40, by - 140, bx + 150, by + 300), radius=50,
                                fill=(40, 140, 230, 255), outline=(20, 70, 130, 255), width=5)
            d.rectangle((bx - 10, by - 80, bx + 120, by + 60), fill=(255, 255, 255, 255))
            text(d, (bx + 55, by - 10), "CLEAN", 28, (40, 140, 230, 255), 0)
            d.rectangle((bx + 10, by - 210, bx + 110, by - 140), fill=(245, 245, 245, 255),
                        outline=(120, 120, 120, 255), width=4)
            d.polygon([(bx + 10, by - 210), (bx - 80, by - 240), (bx - 80, by - 215), (bx + 10, by - 185)],
                      fill=(245, 245, 245, 255), outline=(120, 120, 120, 255))
            d.rectangle((bx + 20, by - 185, bx + 45, by - 120), fill=(230, 60, 60, 255))

        if sq is not None:
            lx0, lx1, y, fp, lane = sq
            cx = (lx0 + lx1) / 2
            if fp is not None and y < Y1 + 40:
                h = 14 + 60 * fp
                pr = np.random.default_rng(77 + lane)
                if y < Y1 - 2:
                    d.rectangle((max(X0, lx0 - 8), y, min(X1, lx1 + 8), min(Y1, y + h * 0.55)),
                                fill=(246, 246, 250, 255))
                for _ in range(int(25 + 80 * fp)):
                    bxx = pr.uniform(lx0 - 8, lx1 + 8)
                    byy = y + pr.uniform(0, h)
                    rr = pr.uniform(6, 17)
                    if X0 < bxx < X1 and byy < Y1 - 4:
                        d.ellipse((bxx - rr, byy - rr, bxx + rr, byy + rr), fill=(250, 250, 253, 255),
                                  outline=(185, 192, 205, 255), width=2)
                for _ in range(3):
                    self.parts.spawn(rng.uniform(lx0, lx1), y + h, rng.uniform(-60, 60),
                                     rng.uniform(0, 150), 0.4, rng.uniform(3, 6), (245, 248, 255))
            d.line([(cx, y - 48), (cx + 90, y - 430)], fill=(60, 60, 66, 255), width=34)
            d.line([(cx + 50, y - 250), (cx + 90, y - 430)], fill=(30, 160, 95, 255), width=44)
            d.rounded_rectangle((lx0 - 16, y - 52, lx1 + 16, y - 16), radius=10,
                                fill=(245, 192, 30, 255), outline=(150, 110, 10, 255), width=3)
            d.rectangle((lx0 - 14, y - 16, lx1 + 14, y), fill=(22, 22, 24, 255))
        self.parts.step(d)

        pct = float((self.M * mm).sum() / mm.sum())
        pct = min(1.0, pct / 0.99)
        hud(d, self.label, pct)
        if t < 2.7:
            text(d, (W // 2, 1700), "ESPUMA ATIVA...", 64, (255, 255, 255, 255), 8)
        end_sparkles(d, t, 8.0, 202, (X0 + 40, Y0 + 40, X1 - 40, Y1 - 40))
        if abs(t - 8.05) < 0.5 / FPS:
            aud["ding"] = 1
        return base, ov, aud


# ---------------------------------------------------------------- CENA 3
class Floor:
    """Escova giratória limpando o rejunte do piso."""
    dur = 9.0
    label = "PARTE 3/3 • REJUNTE"

    def __init__(self):
        g, bev, var = tiles(270, 18, -126, 129)
        g3 = g[..., None]
        n = noise(110, 71)
        veins = np.exp(-((n - 0.5) / 0.012) ** 2) * 0.12
        tc = col(224, 216, 204)[None, None] * (0.97 + 0.06 * var[..., None]) * (1 - veins[..., None])
        tc = tc * (1 + bev[..., None])
        diag = XX * 0.4 + YY * 0.5
        gl = np.exp(-((diag - 800) / 300) ** 2) * 14
        C = tc + (gl * (1 - g))[..., None]
        C = C * (1 - g3) + col(246, 245, 240) * g3
        self.C = C.astype(np.float32)
        n1, n2 = fbm(220, 81), fbm(50, 82)
        a = np.clip(0.25 + 0.45 * n1, 0, 0.8)
        dc = col(130, 108, 78) * (1 - n2[..., None]) + col(96, 80, 58) * n2[..., None]
        D = self.C * (1 - a[..., None]) + dc * a[..., None]
        gd = col(40, 33, 26) * (0.75 + 0.5 * n2[..., None])
        D = D * (1 - g3) + gd * g3
        st = np.clip((fbm(90, 91) - 0.7) * 3, 0, 1)
        D = D * (1 - 0.35 * st[..., None])
        self.D = D.astype(np.float32)
        ft = noise(6, 92) * 0.6 + noise(15, 93) * 0.4
        self.foam_rgb = (200 + 45 * ft)[..., None] * np.array([1, 0.99, 0.97], np.float32)
        self.foam_tex = np.clip((ft - 0.28) * 2.2, 0, 1)
        self.M = np.zeros((H, W), np.float32)
        self.Fo = np.zeros((H, W), np.float32)
        self.k = ellipse_kernel(150, 150, 0.08)
        self.kf = ellipse_kernel(168, 168, 0.25)
        self.lines = [150 + 270 * k for k in range(7)]
        self.t0, self.t1 = 0.3, 8.2
        self.parts = Particles()
        self.frames = int(self.dur * FPS)

    def pos(self, t):
        u = min(max((t - self.t0) / (self.t1 - self.t0), 0), 1)
        n = len(self.lines)
        tot = u * n
        i = min(int(tot), n - 1)
        f = tot - i
        fx = ease(f / 0.85)
        x = -20 + (W + 40) * fx if i % 2 == 0 else W + 20 - (W + 40) * fx
        y = self.lines[i] + 5 * math.sin(t * 13)
        if f > 0.85 and i < n - 1:
            y += 270 * smooth((f - 0.85) / 0.15)
        return x, y

    def render(self, i):
        t = i / FPS
        on = self.t0 <= t <= self.t1
        aud = {"brush": 1.0 if on else 0.0}
        if on:
            for s in np.linspace(max(self.t0, t - 1 / FPS), t, 8):
                x, y = self.pos(s)
                stamp(self.M, self.k, x, y)
                stamp(self.Fo, self.kf, x, y)
        self.Fo *= 0.972 if t <= self.t1 else 0.86
        base = self.D + (self.C - self.D) * self.M[..., None]
        A = (self.Fo * self.foam_tex * 0.95)[..., None]
        base = base * (1 - A) + self.foam_rgb * A

        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        x, y = self.pos(t)
        out = smooth((t - self.t1) / 0.5) if t > self.t1 else 0.0
        x += out * 500
        y += out * 800
        rng = np.random.default_rng(3000 + i)
        if on:
            for _ in range(14):
                a = rng.uniform(0, 2 * math.pi)
                px, py = x + 150 * math.cos(a), y + 150 * math.sin(a)
                v = rng.uniform(300, 700)
                c = (240, 240, 235) if rng.random() < 0.65 else (110, 95, 75)
                self.parts.spawn(px, py, -math.sin(a) * v + math.cos(a) * 150,
                                 math.cos(a) * v + math.sin(a) * 150, rng.uniform(0.15, 0.35),
                                 rng.uniform(2, 5), c)
        self.parts.step(d, g=0)
        rot = t * 7
        d.ellipse((x - 152, y - 152, x + 152, y + 152), fill=(20, 60, 115, 255), outline=(10, 30, 60, 255), width=4)
        for k in range(120):
            a = rot + k * 2 * math.pi / 120
            c = (40, 130, 210, 255) if k % 2 else (25, 95, 170, 255)
            d.line([(x + 52 * math.cos(a), y + 52 * math.sin(a)),
                    (x + 146 * math.cos(a), y + 146 * math.sin(a))], fill=c, width=6)
        d.ellipse((x - 52, y - 52, x + 52, y + 52), fill=(200, 200, 206, 255), outline=(110, 110, 118, 255), width=4)
        for k in range(3):
            a = rot * 1.0 + k * 2 * math.pi / 3
            d.line([(x, y), (x + 46 * math.cos(a), y + 46 * math.sin(a))], fill=(120, 120, 128, 255), width=8)
        ang = math.atan2(420, 260)
        d.line([(x, y), (x + 150, y + 242)], fill=(90, 90, 96, 255), width=36)
        rrect(d, x + 270, y + 436, 340, 130, ang, (245, 190, 20, 255), (40, 40, 40, 255))
        rrect(d, x + 380, y + 614, 160, 110, ang, (35, 35, 38, 255))

        pct = min(1.0, float(self.M.mean()) / 0.99)
        if t > self.t1:
            pct = 1.0
        hud(d, self.label, pct)
        end_sparkles(d, t, self.t1 + 0.1, 303, (60, 380, W - 60, H - 300))
        if abs(t - (self.t1 + 0.15)) < 0.5 / FPS:
            aud["ding"] = 1
        return base, ov, aud


# ---------------------------------------------------------------- FINAL
class Outro:
    dur = 5.0

    def __init__(self, wash):
        self.C, self.D = wash.C, wash.D
        self.frames = int(self.dur * FPS)

    def sx(self, t):
        if t < 1.3:
            return W * (1 - ease(t / 1.3))
        return W * 0.5 * smooth((t - 1.3) / 0.7)

    def render(self, i):
        t = i / FPS
        aud = {}
        sx = int(self.sx(t))
        base = self.C.copy()
        base[:, :sx] = self.D[:, :sx]
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        if 0 < sx < W:
            d.rectangle((sx - 5, 0, sx + 5, H), fill=(255, 255, 255, 255))
            cy = 960
            d.ellipse((sx - 50, cy - 50, sx + 50, cy + 50), fill=(255, 255, 255, 255), outline=(30, 30, 30, 255), width=4)
            d.polygon([(sx - 12, cy - 20), (sx - 36, cy), (sx - 12, cy + 20)], fill=(40, 40, 40, 255))
            d.polygon([(sx + 12, cy - 20), (sx + 36, cy), (sx + 12, cy + 20)], fill=(40, 40, 40, 255))
        r = np.random.default_rng(404)
        for k in range(18):
            st = r.uniform(0.3, 4.6)
            px, py = r.uniform(sx + 40, W - 40) if sx < W - 80 else -100, r.uniform(380, H - 380)
            p = (t - st) / 0.6
            if 0 < p < 1:
                sparkle(d, px, py, r.uniform(30, 65) * math.sin(math.pi * p))
        if t > 2.0:
            p = smooth((t - 2.0) / 0.25)
            text(d, (270, 760), "ANTES", 70 * (0.5 + 0.5 * p), (255, 90, 80, 255), 8)
            text(d, (810, 760), "DEPOIS", 70 * (0.5 + 0.5 * p), (90, 235, 130, 255), 8)
        if t > 0.2:
            p = smooth((t - 0.2) / 0.3)
            text(d, (W // 2, 330), "100% LIMPO!", 120 * (0.5 + 0.5 * p), (90, 235, 130, 255), 11)
        if t > 2.6:
            p = smooth((t - 2.6) / 0.3)
            a = int(255 * p)
            text(d, (W // 2, 1330), "QUAL PARTE FOI MAIS", 58, (255, 255, 255, a), 8)
            text(d, (W // 2, 1405), "SATISFATÓRIA?", 58, (255, 255, 255, a), 8)
            text(d, (W // 2, 1500), "1, 2 OU 3?", 74, (255, 222, 40, a), 9)
        if i == int(0.25 * FPS):
            aud["chime"] = 1
        return base, ov, aud


# ---------------------------------------------------------------- ÁUDIO
SR = 44100


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.clip((f - lo * 0.7) / (lo * 0.3 + 1e-6), 0, 1) * np.clip((hi * 1.3 - f) / (hi * 0.3), 0, 1)
    return np.fft.irfft(X * m, len(x)).astype(np.float32)


def env_from(frames_vals, n, smooth_ms=25):
    spf = SR // FPS
    e = np.repeat(np.asarray(frames_vals, np.float32), spf)[:n]
    e = np.pad(e, (0, max(0, n - len(e))))
    k = int(SR * smooth_ms / 1000)
    c = np.cumsum(np.insert(e, 0, 0))
    out = (c[k:] - c[:-k]) / k
    return np.pad(out, (k // 2, n - len(out) - k // 2))


def synth_audio(events, path):
    nfr = len(events)
    n = nfr * (SR // FPS)
    t = np.arange(n) / SR
    rng = np.random.default_rng(0)
    mix = np.zeros(n, np.float32)

    # música lo-fi
    bpm = 96
    beat = 60 / bpm
    chords = [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 52]]
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    bar = 4 * beat
    for b in range(int(n / SR / bar) + 1):
        ch = chords[b % 4]
        s0 = int(b * bar * SR)
        s1 = min(n, int((b + 1) * bar * SR))
        if s0 >= n:
            break
        tt = np.arange(s1 - s0) / SR
        en = np.clip(tt / 0.4, 0, 1) * np.clip((bar - tt) / 0.3, 0, 1)
        for m in ch:
            for det in (0.997, 1.003):
                mix[s0:s1] += 0.018 * np.sin(2 * np.pi * hz(m + 12) * det * tt) * en
        for k in range(8):
            ps = s0 + int(k * beat / 2 * SR)
            if ps >= n:
                break
            m = ch[[0, 2, 1, 3, 2, 1, 3, 2][k]] + 24
            L = min(n - ps, int(0.6 * SR))
            tt2 = np.arange(L) / SR
            mix[ps:ps + L] += 0.03 * (np.sin(2 * np.pi * hz(m) * tt2) + 0.3 * np.sin(4 * np.pi * hz(m) * tt2)) * np.exp(-tt2 * 6)
    hat = bandpass(rng.standard_normal(n).astype(np.float32), 7000, 15000)
    hat /= np.abs(hat).max() + 1e-6
    for k in range(int(n / SR / beat * 2)):
        s = int(k * beat / 2 * SR)
        if k % 2 == 1 and s < n:
            L = min(n - s, int(0.06 * SR))
            mix[s:s + L] += 0.05 * hat[s:s + L] * np.exp(-np.arange(L) / SR * 60)
        if k % 4 == 0 and s < n:
            L = min(n - s, int(0.35 * SR))
            tt = np.arange(L) / SR
            fr = 50 + 70 * np.exp(-tt * 30)
            mix[s:s + L] += 0.16 * np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 9)

    def flag(name):
        return [e.get(name, 0.0) for e in events]

    white = rng.standard_normal(n).astype(np.float32)
    # lavadora
    spray = bandpass(white, 1200, 9000)
    spray /= np.abs(spray).max()
    rumble = bandpass(white, 150, 700)
    rumble /= np.abs(rumble).max()
    es = env_from(flag("spray"), n, 30)
    mix += es * (0.22 * spray * (0.85 + 0.15 * np.sin(2 * np.pi * 11 * t)) + 0.12 * rumble)
    # rodo
    sw = bandpass(white, 400, 2500)
    sw /= np.abs(sw).max()
    mix += env_from(flag("swish"), n, 40) * 0.13 * sw
    # escova
    eb = env_from(flag("brush"), n, 40)
    motor = (2 * ((t * 130) % 1) - 1) * 0.5 + np.sin(2 * np.pi * 260 * t) * 0.3
    scrub = bandpass(white, 800, 4500)
    scrub /= np.abs(scrub).max()
    mix += eb * (0.05 * motor + 0.16 * scrub * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)))

    psst = bandpass(white, 3000, 11000)
    psst /= np.abs(psst).max()
    for fi, e in enumerate(events):
        s = fi * (SR // FPS)
        if e.get("psst"):
            L = min(n - s, int(0.16 * SR))
            tt = np.arange(L) / SR
            mix[s:s + L] += 0.25 * psst[s:s + L] * np.clip(tt / 0.01, 0, 1) * np.exp(-tt * 14)
        if e.get("squeak"):
            L = min(n - s, int(0.28 * SR))
            tt = np.arange(L) / SR
            fr = 1050 + 180 * np.sin(2 * np.pi * 9 * tt) + 300 * tt
            ph = 2 * np.pi * np.cumsum(fr) / SR
            mix[s:s + L] += 0.045 * (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * tt / tt[-1])
        if e.get("ding"):
            L = min(n - s, int(1.6 * SR))
            tt = np.arange(L) / SR
            for mul, a in ((1, 1), (2.76, 0.4), (5.4, 0.15)):
                mix[s:s + L] += 0.16 * a * np.sin(2 * np.pi * 1318.5 * mul * tt) * np.exp(-tt * 3.5)
        if e.get("whoosh"):
            L = min(n - s, int(0.45 * SR))
            tt = np.arange(L) / SR
            seg = bandpass(white[s:s + L].copy(), 300, 3000) if L > 100 else 0
            mix[s:s + L] += 0.5 * seg * np.sin(np.pi * tt / 0.45) ** 2
        if e.get("chime"):
            for k, m in enumerate([84, 88, 91, 96]):
                ps = s + int(k * 0.09 * SR)
                L = min(n - ps, int(1.2 * SR))
                if L <= 0:
                    continue
                tt = np.arange(L) / SR
                mix[ps:ps + L] += 0.09 * np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 4)

    mix = np.tanh(mix * 1.6) / np.tanh(1.6)
    mix /= max(1e-6, np.abs(mix).max()) / 0.9
    st = np.stack([mix, mix], 1)
    data = (st * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


# ---------------------------------------------------------------- MAIN
def main():
    print("Gerando cenas...")
    wash = Wash()
    scenes = [wash, Mirror(), Floor(), Outro(wash)]
    total = sum(s.frames for s in scenes)
    tmp_video = OUT + ".video.mp4"
    tmp_audio = OUT + ".wav"
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium",
         "-crf", "19", "-pix_fmt", "yuv420p", tmp_video], stdin=subprocess.PIPE)
    events = []
    gi = 0
    white = Image.new("RGB", (W, H), (255, 255, 255))
    cover_saved = False
    for si, sc in enumerate(scenes):
        for i in range(sc.frames):
            base, ov, aud = sc.render(i)
            im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert("RGBA")
            im.alpha_composite(ov)
            im = im.convert("RGB")
            # flash branco entre cenas
            fl = 0.0
            if si > 0 and i < 4:
                fl = (4 - i) / 4
            if si < len(scenes) - 1 and i >= sc.frames - 3:
                fl = (i - (sc.frames - 4)) / 4
                if i == sc.frames - 3:
                    aud["whoosh"] = 1
            if fl > 0:
                im = Image.blend(im, white, min(0.85, fl * 0.85))
            if si == 3 and i == int(3.2 * FPS) and not cover_saved:
                im.save(os.path.join(HERE, "capa.png"))
                cover_saved = True
            ff.stdin.write(im.tobytes())
            events.append(aud)
            gi += 1
            if gi % 30 == 0:
                print(f"  frame {gi}/{total}", flush=True)
    ff.stdin.close()
    ff.wait()
    print("Gerando áudio...")
    synth_audio(events, tmp_audio)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp_video, "-i", tmp_audio,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                    "-movflags", "+faststart", OUT], check=True)
    os.remove(tmp_video)
    os.remove(tmp_audio)
    print("Pronto:", OUT)


if __name__ == "__main__":
    main()
