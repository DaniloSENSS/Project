"""Atlas do Caio (docs/ultimo-sinal/tex/caio_cor.webp) a partir da imagem de referência.
uso: python3 tools/caio.py referencia.png
metade de cima: a cabeça aberta em volta (ângulo x altura); metade de baixo: escudo, letreiro e rádio."""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import cv2
R = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
K = 3; amp = lambda im: cv2.resize(im, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
F, L = amp(R[541:878, 551:797]), amp(R[541:878, 802:1016])
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
W, H = 1024, 512; Y0, Y1 = 1.49, 1.79; LARG, QUEIXO = .91, .93
TAB = np.array([[1.49, .008], [1.502, .030], [1.509, .045], [1.522, .0575], [1.54, .0665], [1.565, .0735], [1.59, .0775], [1.62, .0795], [1.65, .0797], [1.675, .0798], [1.705, .079], [1.73, .0728], [1.75, .0595], [1.763, .042], [1.77, .0225], [1.79, .01]])
ZF = np.array([[1.49, .074], [1.502, .086], [1.522, .0955], [1.565, .0945], [1.65, .0945], [1.675, .0972], [1.705, .0942], [1.73, .083], [1.75, .066], [1.763, .045], [1.79, .0]])
ZB = np.array([[1.49, .058], [1.502, .032], [1.522, -.024], [1.54, -.054], [1.565, -.076], [1.59, -.089], [1.65, -.102], [1.705, -.103], [1.73, -.096], [1.75, -.08], [1.79, -.02]])
u = ((np.arange(W) + .5) / W - .5) * 2 * np.pi; y = Y1 - (np.arange(H) + .5) / H * (Y1 - Y0); U, Y = np.meshgrid(u, y)
w = np.interp(Y, *TAB.T) * LARG * (1 + (QUEIXO - 1) * np.clip((1.6 - Y) / .05, 0, 1)); zf = np.interp(Y, *ZF.T); zb = np.interp(Y, *ZB.T); cz, rz = (zf + zb) / 2, (zf - zb) / 2
# ponto da superelipse visto do eixo no ângulo U (0 = frente)
a = np.linspace(0, np.pi, 721); X = np.zeros_like(U); Z = np.zeros_like(U)
for j in range(H):
    k = (np.abs(np.sin(a)) ** 2.2 + np.abs(np.cos(a)) ** 2.2) ** (-1 / 2.2); px = np.sin(a) * k * w[j, 0]; pz = cz[j, 0] + np.cos(a) * k * rz[j, 0]
    g = np.unwrap(np.arctan2(px, pz)); o = np.argsort(g); X[j] = np.interp(np.abs(U[j]), g[o], px[o]) * np.sign(U[j]); Z[j] = np.interp(np.abs(U[j]), g[o], pz[o])
q = np.abs(X) / w
Fl, Ll = lin(np.clip(F, 0, 1)).astype(np.float32), lin(np.clip(L, 0, 1)).astype(np.float32)
# tira os olhos e a orelha das fotos: no jogo eles são peças de verdade
def apaga(im, elipses, r):
    m = np.zeros(im.shape[:2], np.uint8)
    for c, e, an in elipses: cv2.ellipse(m, c, e, an, 0, 360, 255, -1)
    return lin(cv2.inpaint((srgb(im) * 255).astype(np.uint8), m, r, cv2.INPAINT_TELEA).astype(np.float32) / 255).astype(np.float32)
Fl = apaga(Fl, [((258, 368), (43, 16), 0), ((447, 368), (43, 16), 0)], 7)
Ll = apaga(Ll, [((252, 410), (58, 92), -8)], 9)
fy = np.interp(Y, [1.49, 1.502, 1.540, 1.5661, 1.5915, 1.6475, 1.665, 1.724, 1.79], [742, 728, 648, 572, 493, 368, 326, 178, 14])
nar = np.exp(-((Y - 1.5945) / .009) ** 2) * ss(.024, .013, np.abs(X)); fx = 352.5 + X * (2956 + 900 * nar)
sy = np.interp(Y, [1.49, 1.503, 1.566, 1.5915, 1.6475, 1.724, 1.79], [700, 684, 550, 490, 365, 180, 16]); s0 = 615 - (.118 - np.where(np.abs(U) > np.pi * .62, np.minimum(Z, cz - (np.abs(U) - np.pi * .62) * .11 - .02), Z)) * 2600
borda = np.interp(Y, [1.49, 1.53, 1.56, 1.59, 1.63, 1.66, 1.70, 1.73, 1.79], [118, 112, 104, 80, 58, 48, 58, 100, 210]); sx = np.clip(np.where(s0 < borda, 2 * borda - s0, s0), 24, 600)
A = cv2.remap(Fl, fx.astype(np.float32), fy.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
B = cv2.remap(Ll, sx.astype(np.float32), sy.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
wf = ss(.90, .70, q) * ss(0, .012, Z - cz)
ov = (wf > .2) & (wf < .8) & (Z > 0) & (Y > 1.60) & (Y < 1.64); B *= np.clip(A[ov].mean(0) / B[ov].mean(0), .7, 1.5)
C = A * wf[..., None] + B * (1 - wf[..., None])
lum = C @ np.array([.25, .65, .1], np.float32); suave = cv2.GaussianBlur(lum, (0, 0), 42); med = suave[(Y > 1.6) & (Y < 1.66) & (np.abs(X) < .05) & (Z > 0)].mean()
C /= (np.clip(suave / med, .35, 1.6) ** .42)[..., None]
alvo = lin(np.array([0xbe, 0x86, 0x62], np.float32) / 255); boch = (np.abs(Y - 1.612) < .008) & (np.abs(np.abs(X) - .043) < .008) & (Z > 0); C *= alvo / np.median(C[boch], 0)
pesc = (ss(1.516, 1.504, Y) * ss(.045, .015, Z))[..., None]; C = C * (1 - pesc) + alvo * .8 * pesc
m = ss(1.522, 1.512, Y)[..., None]; C = C * (1 - m) + cv2.GaussianBlur(C.astype(np.float32), (0, 0), 7) * m  # sem chuvisco embaixo do queixo
# nitidez: a referência é pequena
C = np.clip(C, .002, 1); s = srgb(C); s = np.clip(s + .35 * (s - cv2.GaussianBlur(s.astype(np.float32), (0, 0), 2.2)), 0, 1)
at = Image.new('RGBA', (1024, 1024), (26, 33, 62, 0)); at.paste(Image.fromarray((s * 255).astype(np.uint8)).convert('RGBA'), (0, 0))
# ---- estampas
G = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; fnt = lambda t: ImageFont.truetype(G, t); n = 384 * 3; V, BR = (206, 32, 28, 255), (240, 238, 232, 255)
e = Image.new('RGBA', (n, n), (206, 60, 40, 0)); d = ImageDraw.Draw(e); c = n / 2
circ = lambda r, f: d.ellipse([c - r, c - r, c + r, c + r], fill=f); circ(c - 6, (196, 58, 34, 255)); circ(c - 34, BR); circ(c - 150, (196, 58, 34, 255)); circ(c - 166, BR)
txt = 'ATENDIMENTO MÓVEL DE URGÊNCIA  ★  BRASIL  ★  '; ft = fnt(74)
for i, ch in enumerate(txt):
    t = Image.new('RGBA', (110, 110), (240, 238, 232, 0)); ImageDraw.Draw(t).text((55, 55), ch, font=ft, fill=(176, 40, 26, 255), anchor='mm'); an = i / len(txt) * 360 - 118; t = t.rotate(-an, resample=Image.BICUBIC); r = c - 92; e.alpha_composite(t, (int(c + np.sin(np.radians(an)) * r - 55), int(c - np.cos(np.radians(an)) * r - 55)))
for an in (0, 60, 120):
    b = Image.new('RGBA', (n, n), (206, 32, 28, 0)); ImageDraw.Draw(b).rounded_rectangle([c - 98, c - 372, c + 98, c + 372], 10, fill=V); e.alpha_composite(b.rotate(an, resample=Image.BICUBIC))
d = ImageDraw.Draw(e); d.rounded_rectangle([c - 13, c - 300, c + 13, c + 310], 12, fill=BR); d.ellipse([c - 28, c - 336, c + 28, c - 280], fill=BR)
P = [(c + np.sin(t * 3.1 * np.pi) * (92 - 40 * t), c - 210 + t * 470) for t in np.linspace(0, 1, 160)]
for p in P: d.ellipse([p[0] - 17, p[1] - 17, p[0] + 17, p[1] + 17], fill=BR)
at.paste(e.resize((384, 384), Image.LANCZOS), (4, 516))
t = Image.new('RGBA', (n, n), (26, 33, 62, 0)); d = ImageDraw.Draw(t); d.text((c, n * .27), 'SAMU', font=fnt(330), fill=BR, anchor='mm'); d.text((c, n * .68), '192', font=fnt(480), fill=(214, 34, 36, 255), anchor='mm'); at.paste(t.resize((384, 384), Image.LANCZOS), (396, 516))
r = Image.new('RGBA', (220, 384), (22, 23, 25, 255)); d = ImageDraw.Draw(r); d.rounded_rectangle([34, 26, 186, 124], 10, fill=(8, 9, 10, 255)); d.rectangle([48, 40, 172, 108], fill=(122, 136, 120, 255)); d.text((110, 74), '192.0', font=fnt(36), fill=(26, 32, 28, 255), anchor='mm')
for i in range(3):
    for j in range(4): x, yy = 40 + i * 50, 146 + j * 34; d.rounded_rectangle([x, yy, x + 40, yy + 22], 6, fill=(58, 60, 63, 255)); d.rectangle([x + 14, yy + 9, x + 26, yy + 12], fill=(170, 172, 172, 255))
for i in range(6): d.rounded_rectangle([44, 292 + i * 14, 176, 298 + i * 14], 3, fill=(5, 5, 6, 255))
at.paste(r, (792, 516))
v = np.array(at); v[v[..., 3] == 0, :3] = (26, 33, 62); at = Image.fromarray(v)
out = os.path.join(os.path.dirname(__file__), '../docs/ultimo-sinal/tex/caio_cor.webp'); at.save(out, quality=90, method=6, exact=True); at.convert('RGB').save(sys.argv[2]) if len(sys.argv) > 2 else None; print(os.path.getsize(out))
