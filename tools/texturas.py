"""Gera as texturas do jogo Último Sinal (docs/ultimo-sinal/tex).

Cada material sai em 3 arquivos que se repetem sem emenda:
  <nome>_cor.webp     cor, com manchas, sujeira e desgaste
  <nome>_relevo.jpg   normal map, calculado de uma altura em metros
  <nome>_brilho.jpg   R = quanto recebe a cor do objeto, G = roughness, B = metal
Uso: python3 tools/texturas.py [nome ...]
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
N = 2048
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs', 'ultimo-sinal', 'tex')
Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N
F = np.fft.rfftfreq(N, 1 / N)[None, :], np.fft.fftfreq(N, 1 / N)[:, None]

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
    if a.ndim == 1: a = a[None, None]
    if b.ndim == 1: b = b[None, None]
    if (a.ndim == 3 or b.ndim == 3): k = k[..., None]
    return a + (b - a) * k
def noise(seed, lo, hi, beta=1.0, ax=1.0, ay=1.0):
    """ruído periódico 0..1; lo e hi em ciclos por textura, ax/ay esticam"""
    r = np.random.default_rng(seed); w = np.fft.rfft2(r.standard_normal((N, N)).astype(np.float32))
    f = np.hypot(F[0] * ax, F[1] * ay); g = np.where((f >= lo) & (f <= hi), np.maximum(f, 1e-3) ** -(beta + 1e-6), 0); g[0, 0] = 0
    n = np.fft.irfft2(w * g, s=(N, N)).astype(np.float32); n /= n.std(); return 0.5 + 0.5 * np.tanh(n * 0.75)
def blur(a, px): return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * px / N) ** 2 * (F[0] ** 2 + F[1] ** 2)), s=(N, N)).astype(np.float32)
def warp(a, dx, dy): return a[((Y + dy) * N).astype(int) % N, ((X + dx) * N).astype(int) % N]
def worley(seed, gx, gy=None, jit=0.95, wx=0, wy=0):
    gy = gy or gx; r = np.random.default_rng(seed); P = r.random((gy, gx, 2)).astype(np.float32) * jit + (1 - jit) / 2; val = r.random((gy, gx)).astype(np.float32)
    u, v = ((X + wx) % 1) * gx, ((Y + wy) % 1) * gy; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    f1 = np.full((N, N), 9, np.float32); f2 = f1.copy(); cid = np.zeros((N, N), np.float32)
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            a, b = (iv + j) % gy, (iu + i) % gx; d = np.hypot(iu + i + P[a, b, 0] - u, iv + j + P[a, b, 1] - v); m = d < f1
            f2 = np.where(m, f1, np.minimum(f2, d)); cid = np.where(m, val[a, b], cid); f1 = np.where(m, d, f1)
    return f1, f2, cid
def lines(seed, n, lmin, lmax, wmax=2, ang=None, spread=np.pi, bend=0.15):
    """riscos finos que atravessam a borda sem emenda"""
    r = np.random.default_rng(seed); im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.random(2) * N; a = (ang if ang is not None else 0) + (r.random() - .5) * 2 * spread; L = r.uniform(lmin, lmax) * N; k = int(r.uniform(60, 255)); w = int(r.integers(1, wmax + 1)); pts = [(x, y)]
        for _ in range(8): a += (r.random() - .5) * bend; x += np.cos(a) * L / 8; y += np.sin(a) * L / 8; pts.append((x, y))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.line([(p + ox, q + oy) for p, q in pts], fill=k, width=w)
    return np.asarray(im, np.float32) / 255
def cracks(seed, g, width, amount):
    wx, wy = (noise(seed, 3, 60, 1.3) - .5) * .09, (noise(seed + 1, 3, 60, 1.3) - .5) * .09
    f1, f2, _ = worley(seed, g, wx=wx, wy=wy); where = ss(1 - amount, 1 - amount + .12, noise(seed + 2, 1, 5)); return (1 - ss(0, width * g, f2 - f1)) * where
def cells(cols, rows, bond, seed):
    """grade de peças: id aleatório por peça e distância até a borda, em fração da textura"""
    ry = Y * rows; row = np.floor(ry).astype(int); cx = X * cols + (row % 2) * bond; col = np.floor(cx).astype(int) % cols
    R = np.random.default_rng(seed).random((rows, cols, 6)).astype(np.float32); u, v = cx % 1, ry % 1
    return R[row % rows, col], u, v
def solid(c): return np.broadcast_to(np.asarray(c, np.float32), (N, N, 3)).copy()
def g3(a): return a[..., None]

def save(name, size, col, h, rough, metal=0.0, tint=1.0, boost=1.0, q=80, res=1024):
    px = size / N; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.stack([-gx * boost, gy * boost, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    def down(a, r): k = N // r; return a.reshape(r, k, r, k, -1).mean((1, 3))
    n = down(n, res); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    f = lambda a: np.broadcast_to(np.asarray(a, np.float32), (N, N))
    img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGB')
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name)
    # relevo muito fino some de longe: a parte perdida vira aspereza, para não piscar
    img(down(np.clip(col, 0, 1) ** 2.2, res) ** (1 / 2.2)).save(p + '_cor.webp', quality=q, method=6)
    img(n * .5 + .5).save(p + '_relevo.jpg', quality=72, subsampling=0, optimize=True)
    o = down(np.stack([f(tint), np.clip(f(rough), .2, 1), f(metal)], -1), 512); img(o).save(p + '_brilho.jpg', quality=88, subsampling=0, optimize=True)
    k = [os.path.getsize(p + e) // 1024 for e in ('_cor.webp', '_relevo.jpg', '_brilho.jpg')]
    c = down(col, 1)[0, 0]; print(f'{name:9s} {size:.2f} m  cor {c.round(2)}  brilho {o[..., 1].min():.2f}..{o[..., 1].max():.2f}  KB {k}', flush=True)

def parede():
    S = 2.0; big = noise(1, 1, 6); mid = noise(2, 4, 40, 1.2); fine = noise(3, 150, 500, .4); roll = noise(4, 230, 420, .1)
    m = noise(5, 2, 260, 1.45) * .8 + big * .2; peel = ss(.752, .762, m); deep = ss(.80, .812, m) * peel; rim = np.clip(blur(peel, 7) * 2, 0, 1) * (1 - peel)
    ck = cracks(6, 4, .0016, .42) * (1 - peel); sc = lines(7, 90, .01, .09, 2) * ss(.45, .7, noise(8, 2, 9)) * (1 - peel)
    col = solid([.94, .935, .92]) * g3(.93 + .10 * mid) * g3(.975 + .05 * fine)
    damp = noise(9, 1, 14, 1.5); ring = np.exp(-((damp - .70) / .018) ** 2) * .55 + ss(.70, .85, damp) * .35; col = mix(col, [.66, .56, .40], ring * .55)
    col = mix(col, [.50, .46, .40], ss(.6, .95, noise(10, 3, 200, 1.0)) * .22); col = mix(col, [.45, .41, .36], sc * .35)
    base = solid([.66, .61, .53]) * g3(.82 + .3 * noise(11, 60, 600, .3)); base = mix(base, [.55, .46, .39], deep * .7); col = mix(col, base, peel)
    col *= g3(1 - .55 * ck) * g3(1 - .35 * np.clip(blur(peel, 5) - blur(peel, 1.2), 0, 1) * 2)
    h = (mid - .5) * .0014 + roll * .00016 + rim * .0005 - peel * .0009 - deep * .0016 - ck * .0012 - sc * .0002 + peel * noise(12, 90, 600, .5) * .0007
    rough = .50 + .20 * mid + .08 * fine + ring * .12 - ss(.55, .8, noise(13, 2, 12)) * .14; rough = mix(rough, .93, np.maximum(peel, ck)); rough = mix(rough, .75, sc)
    save('parede', S, col, h, rough, 0, 1 - peel * .92 - ring * .15, 1.5)

def concreto():
    S = 2.4; cl = noise(21, 1, 30, 1.25); mid = noise(22, 8, 160, 1.0); fine = noise(23, 200, 900, .2)
    f1, _, cid = worley(24, 60); rad = .06 + 2.6 * np.clip(cid - .90, 0, 1); hole = (1 - ss(rad * .6, rad, f1 + (noise(32, 60, 400, .5) - .5) * .1)) * (cid > .88)
    f1b, _, cb = worley(25, 170); sand = (1 - ss(.2, .42, f1b)); ck = cracks(26, 3, .0017, .5); worn = ss(.5, .8, noise(27, 1, 7)); oil = ss(.78, .88, noise(28, 1, 18, 1.5))
    chip = ss(.80, .83, noise(29, 3, 220, 1.35)); sc = lines(30, 120, .02, .12, 2) * worn
    col = solid([.735, .725, .70]) * g3(.86 + .18 * cl) * g3(.93 + .14 * mid) * g3(.94 + .12 * fine); col = mix(col, [.45, .42, .38], ss(.6, .95, noise(31, 2, 60, 1.2)) * .24)
    col = mix(col, solid([.62, .60, .57]) * g3(.65 + .7 * cb), sand * .22); col = mix(col, solid([.58, .55, .50]) * g3(.6 + .6 * cb), chip * .8); col = mix(col, [.34, .32, .29], oil * .38)
    col *= g3(1 - .45 * hole) * g3(1 - .72 * ck); col = mix(col, [.84, .83, .81], sc * .3)
    h = (cl - .5) * .002 + (mid - .5) * .0009 + fine * .00025 - hole * .0022 - ck * .0025 - chip * .0022 + chip * sand * .0016
    rough = .84 + .10 * fine - worn * .16 - oil * .20 + chip * .12 + hole * .1; save('concreto', S, col, h, rough, 0, 1 - .35 * oil, 1.5)

def asfalto():
    S = 2.0; f1, f2, cid = worley(41, 190); f1b, _, cb = worley(42, 330); st = 1 - ss(.30, .62, f1); st2 = 1 - ss(.25, .55, f1b)
    lay = noise(43, 1, 14); loss = ss(.62, .85, noise(44, 3, 50, 1.1)); oil = ss(.74, .86, noise(45, 1, 14, 1.4)); wet = ss(.60, .78, noise(46, 1, 6)); ck = cracks(47, 3, .0028, .5); tar = np.clip(blur(cracks(48, 2, .008, .35), 6) * 1.3, 0, 1)
    pol = ss(.45, .75, lay); stone = solid([.60, .60, .60]) * g3(.6 + .65 * cid) * np.stack([1 + .08 * (cb - .5), np.ones_like(cb), 1 - .08 * (cb - .5)], -1)
    col = solid([.47, .47, .48]) * g3(.85 + .25 * lay); col = mix(col, stone, st * (.45 + .4 * pol)); col = mix(col, stone * .9, st2 * .28)
    col = mix(col, [.66, .63, .57], ss(.55, .9, noise(49, 2, 120, 1.1)) * .25); col = mix(col, [.17, .165, .17], np.maximum(oil * .30, tar * .7)); col *= g3(1 - .75 * ck) * g3(1 - .10 * wet)
    h = st * (.0016 + .0009 * cid) * (1 - .5 * pol) + st2 * .0006 - loss * .0022 - ck * .004 + (lay - .5) * .003; h = h * (1 - tar) + tar * (blur(h, 9) + .0012)
    rough = .90 - st * pol * .30 - wet * .24 - oil * .16; rough = mix(rough, .48, tar); save('asfalto', S, col, h, rough, 0, 1 - .5 * np.maximum(oil, tar), 1.05, q=76)

def piso():
    n = 6; S = 1.8; R, u, v = cells(n, n, 0, 51); wob = (noise(52, 8, 120, .9) - .5) * .008; d = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) + wob
    corner = np.hypot(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); chip = (1 - ss(.0, .012, corner - .11 * R[..., 1] + (noise(53, 10, 200, .8) - .5) * .05)) * (R[..., 0] > .78) * (u < .5) * (v < .5)
    tile = ss(.007, .0135, d) * (1 - chip); bev = ss(.0, .035, d); dirt = noise(54, 2, 70, 1.2); fine = noise(55, 150, 800, .3); f1, _, cid = worley(56, 420); spk = (1 - ss(.2, .36, f1)) * (cid > .6)
    wx, wy = (noise(57, 2, 40, 1.3) - .5) * .12, (noise(58, 2, 40, 1.3) - .5) * .12; a, b, _ = worley(59, 7, wx=wx, wy=wy); ck = (1 - ss(0, .012, b - a)) * (R[..., 2] > .83) * tile
    sc = lines(60, 420, .01, .09, 1) * ss(.35, .7, noise(61, 1, 7)); wear = ss(.45, .8, noise(62, 1, 9)); edge = (1 - ss(.01, .10, d)) * tile
    col = solid([.875, .87, .85]) * g3(.90 + .13 * R[..., 3]) * np.stack([1 + .03 * (R[..., 4] - .5), np.ones((N, N)), 1 - .05 * (R[..., 4] - .5)], -1) * g3(.975 + .05 * fine)
    col = mix(col, solid([.52, .50, .47]) * g3(.6 + .8 * cid), spk * .35); film = ss(.5, .9, dirt); col = mix(col, [.50, .44, .35], film * .32 + edge * (.12 + .4 * film)); col = mix(col, [.95, .94, .92], sc * .25)
    grout = solid([.40, .37, .33]) * g3(.65 + .5 * dirt) * g3(.85 + .3 * fine); bis = solid([.66, .52, .42]) * g3(.8 + .3 * fine); col = mix(mix(grout, bis, chip * .85), col, tile); col *= g3(1 - .75 * ck)
    h = bev * .0011 * tile + tile * ((R[..., 4] - .5) * (u - .5) + (R[..., 5] - .5) * (v - .5)) * .0011 + fine * .00005 - ck * .0009 - sc * .00005 - (1 - tile) * (.0006 - fine * .0004) + (noise(63, 6, 30) - .5) * .00022
    rough = .20 + .10 * R[..., 3] + wear * .16 + film * .28 + edge * .15 + sc * .25; rough = mix(.92, rough, tile); save('piso', S, col, h, rough, 0, .25 + .75 * tile, 1.5)

def tijolo():
    S = 1.92; c, r = 8, 24; R, u, v = cells(c, r, .5, 71); wob = (noise(72, 20, 300, .8) - .5) * .008; du, dv = np.minimum(u, 1 - u) * S / c + wob, np.minimum(v, 1 - v) * S / r + wob
    q = .013; dd = np.where((du < q) & (dv < q), q - np.hypot(np.maximum(q - du, 0), np.maximum(q - dv, 0)), np.minimum(du, dv)); b = ss(.0046, .0072, dd); rnd = ss(.004, .014, dd)
    mid = noise(73, 10, 150, .9); fine = noise(74, 180, 900, .3); f1, _, cid = worley(75, 130); pit = (1 - ss(.10, .30, f1 + (fine - .5) * .25)) * (cid > .88); drag = noise(76, 40, 500, .5, .22, 1)
    spall = ss(.72, .76, noise(77, 4, 200, 1.2)) * (R[..., 0] > .5) * b; soot = ss(.5, .92, noise(78, 1, 24, 1.3)); eff = ss(.70, .92, noise(79, 2, 40, 1.2))
    col = mix([.80, .56, .44], [.62, .40, .33], R[..., 1]); col = mix(col, [.86, .68, .52], ss(.7, 1, R[..., 2]) * .7); col = col * g3(.82 + .3 * mid) * g3(.9 + .2 * drag); col = mix(col, [.88, .62, .48], spall * .6); col *= g3(1 - .38 * pit)
    mort = solid([.67, .64, .58]) * g3(.75 + .4 * fine); col = mix(mort, col, b); col = mix(col, [.86, .84, .80], eff * .38 * (.5 + .5 * fine)); col = mix(col, [.22, .19, .17], soot * .42)
    h = rnd * .0052 + b * ((R[..., 3] - .5) * .0022 + drag * .0009 + mid * .001 - pit * .0018 - spall * .0026) + (1 - b) * fine * .0011
    rough = mix(.96, .80 + .12 * fine - ss(.6, 1, R[..., 4]) * .22 + spall * .12, b) - soot * .10; save('tijolo', S, col, h, rough, 0, .35 + .65 * b, 1.2)

def madeira():
    S = 1.96; c = 14; r = np.random.default_rng(81); P = r.random((c, 8)).astype(np.float32); cx = X * c; i = np.floor(cx).astype(int) % c; u = cx % 1; R = P[i]
    wobble = (noise(82, 1, 12, 1.4) - .5); vv = (Y + R[..., 0]) % 1; d = np.minimum(u, 1 - u) * S / c; jd = np.minimum(np.abs(vv - .5), np.minimum(vv, 1 - vv)) * S; gap = 1 - ss(.0011, .0024, np.minimum(d, jd)); pid = (vv > .5)
    R2 = P[i, 1 + pid.astype(int)]; k = np.zeros((N, N), np.float32); ring = u * (.9 + R2) * 5 + R2 * 9 + wobble * 5.5
    for a in range(11): # nós da madeira, com o veio contornando
        b = r.integers(c); ky = r.random(); kx = .25 + .5 * r.random(); dy = ((Y - ky + .5) % 1 - .5) * S; dx = (u - kx) * S / c; m = i == b; q = np.hypot(dx, dy * .55); s = .006 + .006 * r.random(); k = np.maximum(k, (1 - ss(s * .8, s * 1.15, q)) * m); ring = ring + m * 7 * np.exp(-(q / (s * 2.4)) ** 1.2)
    grain = .5 + .5 * np.sin(ring * 6.283); grain = grain ** 1.8; fib = noise(83, 60, 1000, .35, 1, 28); fib2 = noise(84, 20, 500, .6, 1, 12); pore = ss(.72, .9, noise(85, 200, 1000, .1, 1, 16))
    worn = ss(.52, .78, noise(86, 1, 12, 1.1) * .7 + fib2 * .3); sc = lines(87, 150, .01, .10, 2) * (.3 + .7 * worn); dent = ss(.86, .95, noise(88, 10, 60, .6)); water = np.exp(-((noise(89, 1, 8, 1.6) - .72) / .02) ** 2)
    tone = .84 + .26 * R2; col = mix([.80, .61, .43], [.52, .345, .215], grain * .62) * g3(tone) * g3(.88 + .2 * fib) ; col = mix(col, [.30, .18, .10], pore * .42); col = mix(col, [.27, .16, .095], k * .82)
    col = mix(col, solid([.70, .62, .52]) * g3(.8 + .3 * fib), worn * .55); col = mix(col, [.25, .17, .11], water * .35); col = mix(col, [.86, .72, .56], sc * .35); edge = (1 - ss(.0, .014, np.minimum(d, jd))); col = mix(col, [.27, .20, .14], edge * .45)
    nail = np.zeros((N, N), np.float32)
    for sx in (.2, .8): nail = np.maximum(nail, 1 - ss(.0022, .0032, np.hypot((u - sx) * S / c, jd - .018)))
    col = mix(col, [.23, .20, .18], nail * .9); col *= g3(1 - .85 * gap)
    h = -gap * .0026 - edge * .0005 + ((R2 - .5) * (u - .5)) * .0022 - grain * .00028 + fib * .00022 * (1 + worn * 1.6) - pore * .0003 - sc * .0004 - dent * .0008 + k * .0005 - nail * .0006
    rough = .34 + .12 * R2 + .10 * fib + worn * .36 + pore * .14 + edge * .14 - k * .06; rough = mix(rough, .95, gap); rough = mix(rough, .5, nail); save('madeira', S, col, h, rough, nail * .5, 1 - .8 * nail, 1.6)

def pedra():
    S = 1.6; c, r = 4, 8; R, u, v = cells(c, r, .5, 91); wob = (noise(92, 5, 60, 1.0) - .5) * .020 + (noise(93, 60, 400, .8) - .5) * .005; du, dv = np.minimum(u, 1 - u) * S / c + wob, np.minimum(v, 1 - v) * S / r + wob
    q = .03 + .02 * R[..., 0]; dd = np.where((du < q) & (dv < q), q - np.hypot(np.maximum(q - du, 0), np.maximum(q - dv, 0)), np.minimum(du, dv)); b = ss(.0065, .0105, dd); pil = ss(.004, .05, dd)
    f1, f2, cid = worley(94, 26, wx=(noise(95, 4, 60) - .5) * .05, wy=(noise(96, 4, 60) - .5) * .05); facet = (cid - .5) * .8 + f1 * .5; mid = noise(97, 5, 120, 1.15); fine = noise(98, 180, 900, .3)
    a1, _, mc = worley(99, 300); mica = (1 - ss(.25, .5, a1)) * (mc > .86); dark = (1 - ss(.3, .55, a1)) * (mc < .24); pink = (1 - ss(.3, .55, a1)) * ((mc > .45) & (mc < .6)); vein = 1 - ss(.0, .022, np.abs(noise(100, 2, 50, 1.5) - .5)); vein *= R[..., 1] > .6
    col = mix([.70, .69, .66], [.55, .56, .57], R[..., 2]); col = mix(col, [.72, .63, .53], ss(.6, 1, R[..., 3]) * .7) * g3(.80 + .32 * mid) * g3(.9 + .2 * fine)
    col = mix(col, [.20, .20, .21], dark * .6); col = mix(col, [.78, .60, .52], pink * .32); col = mix(col, [.93, .92, .90], np.maximum(mica * .6, vein * .32))
    mort = solid([.46, .43, .38]) * g3(.7 + .5 * fine); col = mix(mort, col, b); moss = ss(.55, .8, noise(101, 2, 70, 1.1)) * (1 - ss(.01, .038, dd)); col = mix(col, solid([.27, .31, .16]) * g3(.6 + .7 * fine), moss * .75)
    lich = ss(.80, .84, noise(102, 6, 200, 1.1)) * b; col = mix(col, [.76, .77, .66], lich * .5); soot = ss(.55, .95, noise(103, 1, 20, 1.3)); col = mix(col, [.24, .22, .20], soot * .35); ck = cracks(104, 5, .0014, .4) * b; col *= g3(1 - .6 * ck)
    h = pil * .0095 + b * (facet * .0042 + mid * .0035 + fine * .0008 + (R[..., 4] - .5) * .005 + lich * .0005) + (1 - b) * fine * .0014 + moss * fine * .003 - ck * .002
    rough = mix(.95, .74 + .12 * fine - ss(.5, .9, facet + mid * .5) * .20, b); rough = mix(rough, .30, mica * b); rough = np.maximum(rough, moss * .95); save('pedra', S, col, h, rough, 0, .5 + .5 * b * (1 - moss), 1.0)

def metal():
    S = 1.2; m = noise(111, 3, 300, 1.25) * .75 + noise(112, 1, 6) * .25; near = ss(.68, .735, m); chip = ss(.735, .742, m); core = ss(.765, .80, m); fine = noise(113, 200, 1000, .2); peel = noise(114, 160, 330, .1); dent = noise(115, 2, 9, .8)
    sc = lines(116, 330, .008, .12, 2); sc2 = lines(117, 26, .06, .28, 3, bend=.05); bare = np.clip(chip * (1 - core) + ss(.45, .8, sc) * .8 + ss(.4, .7, sc2), 0, 1); rust = np.clip(core + near * (1 - chip) * .35, 0, 1)
    run = np.zeros((N, N), np.float32); s = core.copy() # ferrugem escorre para baixo
    for t in range(1, 40): run = np.maximum(run, np.roll(s, t * 6, 0) * (1 - t / 40) ** 1.5)
    run = blur(run, 3) * (1 - chip) * (.35 + .65 * noise(118, 20, 300, .5, 1, 14)); film = ss(.5, .9, noise(119, 1, 40, 1.2)); rb = noise(120, 20, 700, .7)
    col = solid([.80, .805, .81]) * g3(.94 + .08 * noise(121, 1, 10)) * g3(.98 + .04 * fine); col = mix(col, [.48, .44, .38], film * .30); col = mix(col, [.50, .27, .13], run * .55); col = mix(col, solid([.66, .66, .65]) * g3(.85 + .25 * noise(122, 100, 1000, .2, 1, 18)), bare)
    rc = mix([.50, .25, .11], [.22, .105, .065], rb); col = mix(col, rc, np.clip(rust, 0, 1) * (1 - bare * .8))
    h = (dent - .5) * .0026 + peel * .00003 - chip * .00022 - np.maximum(sc, sc2) * .00012 + core * rb * .0007
    rough = .36 + .07 * peel + film * .24 + run * .22; rough = mix(rough, .24 + .16 * fine, bare); rough = mix(rough, .92, rust * (1 - bare * .8)); met = np.clip(.18 + .62 * bare - .18 * rust, 0, 1)
    save('metal', S, col, h, rough, met, 1 - np.clip(np.maximum(bare, rust), 0, 1) * .95, 1.7)

def chapa():
    S = .96; n = 24; ix, iy = np.floor(X * n).astype(int), np.floor(Y * n).astype(int); u, v = X * n % 1 - .5, Y * n % 1 - .5; s = np.where((ix + iy) % 2, 1, -1); a, b = (u + s * v) * .7071, (-s * u + v) * .7071
    d = np.sqrt((a / .47) ** 2 + (b / .135) ** 2); bar = 1 - ss(.72, 1.06, d); near = (1 - ss(.9, 1.7, d)) * (1 - bar); fine = noise(131, 150, 1000, .3); dirt = noise(132, 1, 60, 1.1); ru = ss(.62, .80, noise(133, 2, 200, 1.2)) * (1 - bar * .75); rb = noise(134, 20, 700, .7)
    sc = lines(135, 500, .01, .10, 2) * (.35 + .65 * bar); traffic = ss(.40, .75, noise(136, 1, 6)); col = solid([.70, .705, .71]) * g3(.86 + .18 * fine); g = np.clip(near * .75 + ss(.45, .9, dirt) * .55, 0, 1) * (1 - bar * .8); col = mix(col, [.25, .23, .20], g * .72)
    col = mix(col, mix([.50, .26, .12], [.24, .12, .07], rb), ru * .75); col = mix(col, [.90, .90, .89], np.clip(bar * traffic * .55 + sc * .35, 0, 1))
    h = bar * .0016 + (noise(137, 2, 12) - .5) * .0016 + ru * rb * .0004 - sc * .00008 + fine * .00006; rough = .46 + .12 * fine + g * .34 + ru * .35 - bar * traffic * .20 - sc * .08
    save('chapa', S, col, h, rough, np.clip(.55 - g * .4 - ru * .5 + bar * .2, 0, 1), 1 - np.maximum(ru, g * .5), 1.25)

def roupa():
    S = .16; n = 160; w = (noise(141, 2, 40, 1.1) - .5) * .0035; w2 = (noise(142, 2, 40, 1.1) - .5) * .0035; a, b = (X + w) * n, (Y + w2) * n; ia, ib = np.floor(a).astype(int) % n, np.floor(b).astype(int) % n; u, v = a % 1 - .5, b % 1 - .5
    r = np.random.default_rng(143); ta, tb = r.random(n).astype(np.float32), r.random(n).astype(np.float32); over = (ia + ib) % 2 == 0
    pa = np.sqrt(np.clip(1 - (u / .52) ** 2, 0, 1)) * (.55 + .45 * np.cos(v * np.pi)); pb = np.sqrt(np.clip(1 - (v / .52) ** 2, 0, 1)) * (.55 + .45 * np.cos(u * np.pi)); t = np.where(over, pa, pb * .92); tone = np.where(over, ta[ia], tb[ib]); fib = noise(144, 200, 1000, .1)
    slub = ss(.72, .95, noise(145, 6, 400, .5, .06, 1)) + ss(.72, .95, noise(146, 6, 400, .5, 1, .06)); lint = lines(147, 130, .008, .03, 1, bend=1.5); worn = ss(.55, .85, noise(148, 1, 12, 1.1)); st = ss(.66, .9, noise(149, 1, 20, 1.4)); pill = worley(150, 34); pl = (1 - ss(.10, .22, pill[0])) * (pill[2] > .985)
    col = solid([1, 1, 1]) * g3(.70 + .30 * t) * g3(.90 + .12 * tone) * g3(.93 + .1 * fib) * g3(1 + .05 * slub); col = mix(col, [1, 1, 1], np.clip(worn * .07 * t + lint * .30 + pl * .15, 0, 1)); col = mix(col, [.62, .55, .46], st * .10)
    h = t * .00034 + slub * .00012 + fib * .00005 + lint * .00008 + pl * .0004 + (noise(151, 2, 14, 1.2) - .5) * .0012; rough = .97 - .13 * t * worn - .05 * fib - st * .16; save('roupa', S, col, h, rough, 0, 1, .95, q=74)

def couro():
    S = .12; wx, wy = (noise(161, 2, 14, 1.1) - .5) * .03, (noise(162, 2, 14, 1.1) - .5) * .03; f1, f2, cid = worley(163, 74, wx=wx, wy=wy); g = ss(.0, .32, f2 - f1); f3, f4, c2 = worley(164, 190, wx=wx, wy=wy); g2 = ss(0, .4, f4 - f3); fine = noise(165, 200, 1000, .3)
    cr = cracks(166, 9, .0028, .55); fold = 1 - ss(0, .05, np.abs(noise(167, 3, 26, 1.5, .5, 1.6) - .5)); worn = ss(.50, .80, noise(168, 1, 26, 1.2)); sc = lines(169, 150, .02, .22, 2, bend=.4); scuff = ss(.72, .86, noise(170, 3, 260, 1.1)) * worn; dust = ss(.5, .9, noise(171, 1, 60, 1.1)); pore = (1 - ss(.08, .2, f1)) * (cid > .5)
    col = solid([.92, .91, .90]) * g3(.80 + .20 * g) * g3(.94 + .09 * cid) * g3(.94 + .1 * fine); col = mix(col, [.95, .80, .64], np.clip(worn * g * .16 + scuff * .50 + sc * .40, 0, 1)); col = mix(col, [.60, .52, .42], dust * (1 - g) * .6); col *= g3(1 - .5 * cr) * g3(1 - .25 * fold) * g3(1 - .4 * pore)
    h = g * .00022 + g2 * .00005 - cr * .00035 - fold * .0004 - sc * .00010 - pore * .00012 + (noise(172, 2, 16) - .5) * .0008; rough = .34 + (1 - g) * .30 + scuff * .34 + dust * .14 + sc * .22 + cr * .2 - worn * (1 - scuff) * .08
    save('couro', S, col, h, rough, 0, 1 - np.clip(scuff * .35 + sc * .25, 0, 1), 1.3, q=76)

def pele():
    """pele morta: rugas finas, poros, veias saltadas, feridas abertas de borda alta e pele soltando"""
    S = .2; wx, wy = (noise(181, 2, 20, 1.2) - .5) * .05, (noise(182, 2, 20, 1.2) - .5) * .05
    f1, f2, cid = worley(183, 120, wx=wx, wy=wy); poro = ss(.0, .30, f2 - f1); fina = noise(184, 160, 900, .3)
    ruga = 1 - ss(0, .055, np.abs(noise(185, 6, 60, 1.35, .45, 1.7) - .5)); ruga *= ss(.3, .7, noise(186, 1, 8))
    v0 = np.abs(warp(noise(187, 2, 34, 1.75), wx * .8, wy * .8) - .5); mv = ss(.32, .62, noise(188, 1, 6)); veia = (1 - ss(0, .030, v0)) * mv; halo = (1 - ss(0, .10, v0)) * mv
    a1, a2, idf = worley(189, 6, jit=.8, wx=(noise(190, 3, 90, 1.2) - .5) * .09, wy=(noise(191, 3, 90, 1.2) - .5) * .09); tem = idf > .52; raio = .16 + .20 * idf
    d = np.where(tem, a1 / raio, 9); cova = 1 - ss(.55, .95, d); borda = np.exp(-((d - 1.05) / .16) ** 2); infl = 1 - ss(1.0, 2.3, d)
    solta = ss(.61, .64, noise(192, 3, 60, 1.25)) * (1 - cova); beira = solta * (1 - ss(.64, .70, noise(192, 3, 60, 1.25)))
    livor = ss(.45, .8, noise(193, 1, 9, 1.3)); verde = ss(.5, .85, noise(194, 1, 11, 1.2)); suor = ss(.5, .8, noise(195, 1, 14, 1.2)); carne = noise(196, 12, 300, .9)
    col = solid([.74, .73, .69]) * g3(.84 + .16 * poro) * g3(.94 + .12 * fina); col = mix(col, [.52, .40, .47], livor * .55); col = mix(col, [.58, .62, .42], verde * .38); col = mix(col, [.80, .74, .62], solta * .5); col = mix(col, [.34, .24, .18], beira * .7)
    col = mix(col, [.22, .13, .20], np.clip(halo * .32 + veia * .5, 0, .8)); col = mix(col, [.46, .16, .15], infl * .55); col = mix(col, [.62, .42, .30], borda * .55); col = mix(col, [.20, .03, .03], cova * .92); col = mix(col, [.50, .10, .08], cova * ss(.55, .8, carne) * .8); col = mix(col, [.05, .012, .012], cova * (1 - ss(.0, .35, d)) * .6); col *= g3(1 - .30 * ruga)
    h = poro * .00016 + fina * .00005 - ruga * .00055 + halo * .00035 + veia * .00045 + borda * .0011 - cova * .0016 + cova * carne * .0008 + solta * .00022 + (noise(197, 2, 14) - .5) * .0016
    rough = .60 - .10 * suor + .10 * (1 - poro) + solta * .20 - veia * .06 - infl * .10 - cova * .30 + ruga * .08; save('pele', S, col, h, rough, 0, 1 - np.clip(cova * .95 + borda * .5 + infl * .35, 0, 1), 1.25, q=78)

def cabelo():
    """fios na vertical: 4,5 cm de largura por 12 cm de comprimento. brilho: R = comprimento do fio (ponta rala), B = desvio do reflexo"""
    S = .045; w = (noise(201, 1, 5, 1.2, 1, .8) - .5) * .05; fio = warp(noise(202, 70, 420, .1, 1, 60), w, 0); fino = warp(noise(203, 250, 900, 0, 1, 60), w, 0); mecha = warp(noise(204, 5, 34, .7, 1, 12), w, 0)
    solto = lines(205, 150, .25, .8, 2, ang=np.pi / 2, spread=.16, bend=.10); vao = 1 - ss(.10, .34, mecha); claro = ss(.55, .95, warp(noise(206, 14, 120, .5, 1, 40), w, 0))
    t = .52 * fio + .20 * fino + .28 * mecha; col = solid([1, 1, 1]) * g3(.26 + .62 * t) * g3(1 - .42 * vao); col = mix(col, [.92, .84, .74], np.clip(claro * .22 + solto * .30, 0, 1))
    h = fio * .00016 + fino * .00004 + mecha * .00075 + solto * .00010; ponta = warp(noise(207, 60, 260, .1, 1, 90), w, 0) * .72 + mecha * .28
    save('cabelo', S, col, h, .66 - .20 * fio * (1 - vao) + .12 * vao, warp(noise(208, 30, 200, .3, 1, 50), w, 0), ponta, .55, q=78)

def cachos():
    """cachos miúdos vistos de fora: molas de fio enroladas. brilho: R e B = altura (serve para recortar as camadas)"""
    S = .07; r = np.random.default_rng(211); h = np.zeros((N, N), np.float32); tom = np.full((N, N), .5, np.float32); fibra = np.zeros((N, N), np.float32)
    for _ in range(620):
        R = int(r.uniform(.036, .066) * N); cx, cy = r.integers(0, N, 2); y, x = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32) / R; a0 = r.random() * 6.28; k = r.uniform(.62, 1); x2, y2 = x * np.cos(a0) + y * np.sin(a0), (-x * np.sin(a0) + y * np.cos(a0)) / k
        d = np.hypot(x2, y2); an = np.arctan2(y2, x2); sgn = r.choice([-1, 1]); esp = (d * 2.1 - sgn * an / 6.2832) % 1; anel = np.sqrt(np.clip(1 - ((esp - .5) / .40) ** 2, 0, 1)); al = np.clip(1 - d ** 4, 0, 1) * (.42 + .58 * anel) * r.uniform(.72, 1) * (d < 1)
        iy, ix = (np.arange(-R, R + 1) + cy) % N, (np.arange(-R, R + 1) + cx) % N; g = np.ix_(iy, ix); m = al > h[g]; h[g] = np.where(m, al, h[g]); tom[g] = np.where(m, r.random(), tom[g]); fibra[g] = np.where(m, .5 + .5 * np.sin(esp * 44 + np.sin(an * 3) * .6), fibra[g])
    fino = noise(212, 200, 900, .1); col = solid([1, 1, 1]) * g3(.10 + .72 * h ** 1.5) * g3(.80 + .28 * tom) * g3(.80 + .24 * fibra) * g3(.92 + .12 * fino)
    save('cachos', S, col, h * .0022 + fibra * h * .00010, .74 - .26 * h, h, h, .8, q=76)

def sarja():
    """sarja (jeans, calça de trabalho, casaco): linhas na diagonal, fio de trama claro aparecendo, desbotado"""
    S = .09; n = 128; w = (noise(221, 2, 30, 1.1) - .5) * .004; w2 = (noise(222, 2, 30, 1.1) - .5) * .004; a, b = (X + w) * n, (Y + w2) * n; ia, ib = np.floor(a).astype(int) % n, np.floor(b).astype(int) % n; u, v = a % 1 - .5, b % 1 - .5; r = np.random.default_rng(223); ta, tb = r.random(n).astype(np.float32), r.random(n).astype(np.float32)
    k = (ia + ib) % 4; trama = k == 0; vv = (k - 1 + v + .5) / 3 - .5; pu = np.sqrt(np.clip(1 - (u / .52) ** 2, 0, 1)) * (.45 + .55 * np.cos(np.clip(vv, -.5, .5) * np.pi)); pt = np.sqrt(np.clip(1 - (v / .5) ** 2, 0, 1)) * .5
    fib = noise(224, 200, 1000, .1); slub = ss(.66, .95, noise(225, 8, 400, .4, 1, 26)); gasto = ss(.45, .85, noise(226, 1, 14, 1.1)); mancha = noise(227, 1, 9, 1.3); lint = lines(228, 90, .01, .03, 1, bend=1.5)
    base = (.40 + .34 * pu) * (.82 + .28 * ta[ia]) * (.92 + .16 * fib) * (1 + .22 * slub); cl = (.62 + .36 * pt) * (.88 + .16 * tb[ib]) * (.92 + .14 * fib); col = solid([1, 1, 1]) * g3(np.where(trama, cl, base)) * g3(.88 + .20 * mancha); col = mix(col, [.95, .94, .92], np.clip(gasto * pu * .13 + lint * .25, 0, 1))
    h = np.where(trama, pt * .00012, pu * .00030) + slub * .00008 + fib * .00003 + (noise(229, 2, 16, 1.2) - .5) * .0009; save('sarja', S, col, h, .95 - .10 * pu * gasto - .05 * fib, 0, 1, 1, q=74)

def malha():
    """malha (polo, moletom, casaquinho): colunas de pontos em V, bolinhas e fiapos"""
    S = .10; nx, ny = 84, 112; w = (noise(231, 2, 26, 1.1) - .5) * .005; w2 = (noise(232, 2, 26, 1.1) - .5) * .005; a, b = (X + w) * nx, (Y + w2) * ny; ia = np.floor(a).astype(int) % nx; u = a % 1 - .5; e = np.abs(u); q = b + e * 1.5; iq = np.floor(q).astype(int) % ny; v = q % 1 - .5; r = np.random.default_rng(233); tp = r.random((ny, nx)).astype(np.float32); tc = r.random(ny).astype(np.float32)
    p = np.sqrt(np.clip(1 - ((e - .25) / .25) ** 2, 0, 1)) * (.35 + .65 * np.sqrt(np.clip(np.cos(v * np.pi), 0, 1))); fib = noise(234, 200, 1000, .1); torc = .5 + .5 * np.sin((v * 2.2 + e * 3) * 6.2832); lint = lines(235, 260, .01, .035, 1, bend=1.8); pb = worley(236, 26); bol = (1 - ss(.10, .24, pb[0])) * (pb[2] > .955); mancha = noise(237, 1, 9, 1.3)
    col = solid([1, 1, 1]) * g3(.46 + .42 * p) * g3(.92 + .09 * tp[iq, ia] + .05 * tc[iq]) * g3(.93 + .12 * fib) * g3(.96 + .06 * torc) * g3(.92 + .13 * mancha); col = mix(col, [1, 1, 1], np.clip(lint * .22 + bol * .14, 0, 1))
    h = p * .00042 + torc * p * .00004 + fib * .00005 + bol * .0006 + (noise(238, 2, 14, 1.2) - .5) * .0010; save('malha', S, col, h, .98 - .06 * p - .04 * fib, 0, 1, .85, q=74)

def dobras():
    """pregas e amassados grandes do pano (60 cm); somam por cima da trama"""
    S = .60; wx, wy = (noise(241, 1, 6, 1.5) - .5) * .16, (noise(242, 1, 6, 1.5) - .5) * .16; h = np.zeros((N, N), np.float32)
    for sd, ax, ay, k in ((243, .55, 1.5, 1.), (244, 1.4, .6, .7), (245, 1, 1, .45)):
        n = warp(noise(sd, 3, 15, 1.5, ax, ay), wx, wy); h += k * (1 - np.sqrt(np.abs(n - .5) ** 2 + .0045) * 2) ** 3 * ss(.30, .72, noise(sd + 10, 1, 5))
    h = blur(h / h.max(), 10) + (noise(247, 4, 40, 1.4) - .5) * .10; m = h - blur(h, 70); col = solid([1, 1, 1]) * g3(np.clip(.74 + m * 1.1, .3, 1)); save('dobras', S, col, h * .011, .9, 0, 1, 1, q=70)

ALL = [parede, concreto, asfalto, piso, tijolo, madeira, pedra, metal, chapa, roupa, couro, pele, cabelo, cachos, sarja, malha, dobras]
if __name__ == '__main__':
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
