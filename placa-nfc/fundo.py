# Fundo sonoro do vídeo da placa NFC: música leve sintetizada + efeitos sincronizados com a tela.
# Uso: python3 fundo.py fundo.wav
import sys, numpy as np, soundfile as sf

SR, DUR = 44100, 16.8
n = int(SR * DUR); t = np.arange(n) / SR
out = np.zeros(n); rng = np.random.default_rng(5)


def add(sig, at, gain=1.0):
    i = int(at * SR)
    if i >= n: return
    j = min(n, i + len(sig)); out[i:j] += gain * sig[:j - i]


def tone(f, dur, decay=6.0, attack=.004, harm=(1, .35, .12)):
    k = np.arange(int(dur * SR)) / SR
    s = sum(a * np.sin(2 * np.pi * f * (h + 1) * k) for h, a in enumerate(harm))
    return s * np.minimum(1, k / attack) * np.exp(-k * decay)


def noise(dur, smooth=10):
    x = rng.standard_normal(int(dur * SR))
    return np.convolve(x, np.ones(smooth) / smooth, mode='same')


# ---- música: 112 BPM, C - G - Am - F, plucks + baixo + chimbal suave ----
bpm = 112; beat = 60 / bpm
chords = [(261.63, 329.63, 392.0), (246.94, 293.66, 392.0), (220.0, 261.63, 329.63), (220.0, 261.63, 349.23)]
bass = [65.41, 98.0, 55.0, 87.31]
b, step = 0.0, 0
while b < DUR - .2:
    bar = int(step / 8) % 4
    ch = chords[bar]
    f = ch[[0, 1, 2, 1, 0, 2, 1, 2][step % 8]] * 2
    add(tone(f, .5, decay=9), b, .10)
    if step % 2 == 0: add(tone(bass[bar], .5, decay=4, harm=(1, .2)), b, .22)
    if step % 2 == 1: add(np.diff(noise(.04, 2), prepend=0) * np.exp(-np.arange(int(.04 * SR)) / SR * 90), b, .05)
    if step % 4 == 0:
        k = np.arange(int(.25 * SR)) / SR
        add(np.sin(2 * np.pi * (50 + 80 * np.exp(-k * 35)) * k) * np.exp(-k * 14), b, .25)
    b += beat / 2; step += 1

music = out.copy(); out[:] = 0
fade = np.clip(t / .4, 0, 1) * np.clip((DUR - t) / 1.0, 0, 1)
# música mais baixa no começo, sobe no cartão final
level = np.where(t < 10.9, .7, 1.0)
out += music * fade * level

# ---- efeitos ----
def whoosh(dur, gain):
    w = noise(dur, 14) * np.sin(np.linspace(0, np.pi, int(dur * SR))) ** 2
    return w * gain

add(whoosh(.45, .35), 3.0)                       # celular entrando
add(tone(1568, .18, 18), 4.88, .25)              # bip NFC (duas notas)
add(tone(2093, .25, 14), 4.98, .25)
add(tone(880, .12, 40, harm=(1,)), 5.0, .15)     # "abriu"
for i, s in enumerate([7.05, 7.5, 7.85, 8.25, 8.6]):  # estrelas, tom subindo
    add(tone([1046.5, 1174.7, 1318.5, 1568.0, 2093.0][i], .3, 10), s, .22)
add(tone(600, .05, 80, harm=(1,)), 9.2, .2)      # toque em "Publicar"
for f, d in [(1318.5, 0), (1568.0, .09), (2093.0, .18)]:  # "Avaliação enviada!"
    add(tone(f, .6, 5), 9.45 + d, .2)
add(whoosh(.5, .45), 10.55)                      # celular saindo
k = np.arange(int(1.2 * SR)) / SR                # impacto + brilho no flash
add(np.sin(2 * np.pi * (45 + 70 * np.exp(-k * 10)) * k) * np.exp(-k * 3), 11.0, .45)
add(noise(1.2, 3) * np.exp(-k * 4), 11.0, .06)
for i, s in enumerate([11.8, 11.9, 12.0, 12.1, 12.2]):  # estrelas do cartão final
    add(tone(1568 * 2 ** (i / 12 * 2), .25, 12), s, .12)
for s in np.sort(rng.uniform(12.2, 13.6, 18)):   # confete
    add(tone(rng.uniform(2500, 4200), .08, 40, harm=(1,)), s, .05)
add(tone(523.25, .25, 12), 12.7, .2)             # botão do WhatsApp
add(tone(784.0, .3, 10), 12.78, .2)

out = np.tanh(out * 1.2)
out *= .9 / np.max(np.abs(out))
sf.write(sys.argv[1] if len(sys.argv) > 1 else 'fundo.wav', out.astype(np.float32), SR, subtype='PCM_16')
