# Gera a trilha sintetizada (sem música de terceiros): pad escuro, batida, impactos e whooshes nos cortes.
import numpy as np, wave, sys

SR, DUR = 44100, 30.5
CUTS = [0.9, 2.6, 4.3, 5.9, 7.4, 8.6, 9.4, 10.2, 11.0, 11.8, 13.4, 14.1, 15.7, 17.2, 18.7, 20.1, 21.7, 23.0, 24.6, 26.2, 28.2]
WHITE = {4.3, 11.8, 18.7}  # cortes para tela branca ganham whoosh mais forte
n = int(SR * DUR); t = np.arange(n) / SR
out = np.zeros(n); rng = np.random.default_rng(3)

def add(sig, at, gain=1.0):
    i = int(at * SR); j = min(n, i + len(sig))
    if i < n: out[i:j] += gain * sig[:j - i]

def env(length, a, d):
    k = np.arange(int(length * SR)) / SR
    return np.minimum(1, k / max(a, 1e-4)) * np.exp(-k / d)

# pad: Ré menor escuro com ondas dente-de-serra suavizadas
pad = np.zeros(n)
for f in [73.42, 87.31, 110.0, 146.83]:
    for det in (-0.25, 0.25):
        ph = 2 * np.pi * (f + det) * t
        pad += sum(np.sin(k * ph) / k for k in range(1, 7))
pad /= np.max(np.abs(pad))
lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.12 * t)
fade = np.clip(t / 1.5, 0, 1) * np.clip((DUR - t) / 1.5, 0, 1)
out += 0.16 * pad * lfo * fade

# batida 120 BPM a partir do primeiro corte, pausa dramática em 26.2-28.2
bpm = 120; beat = 60 / bpm
kick_len = 0.35; kk = np.arange(int(kick_len * SR)) / SR
kick = np.sin(2 * np.pi * (45 + 90 * np.exp(-kk * 30)) * kk) * np.exp(-kk * 9)
hat = rng.standard_normal(int(0.05 * SR)); hat = np.diff(hat, prepend=0) * env(0.05, 0.001, 0.012)
b = 0.9
while b < DUR - 0.3:
    if not (26.1 < b < 28.15):
        add(kick, b, 0.55)
        add(hat, b + beat / 2, 0.10)
    b += beat

# impactos (sub-boom) em cada corte + whoosh antes
for c in CUTS:
    L = 0.9; k = np.arange(int(L * SR)) / SR
    boom = np.sin(2 * np.pi * (38 + 60 * np.exp(-k * 12)) * k) * np.exp(-k * 3.5)
    add(boom, c, 0.45 if c < 28 else 0.9)
    wl = 0.35 if c not in WHITE else 0.5
    noise = rng.standard_normal(int(wl * SR))
    noise = np.convolve(noise, np.ones(18) / 18, mode='same')
    w = noise * np.linspace(0, 1, len(noise)) ** 2.5
    add(w, c - wl, 0.9 if c in WHITE else 0.45)

# final: acorde sustentado no "Uber"
k = np.arange(int(2.3 * SR)) / SR
chord = sum(np.sin(2 * np.pi * f * k) for f in [146.83, 220.0, 293.66, 349.23]) * np.exp(-k * 1.1) * np.minimum(1, k / 0.02)
add(chord, 28.55, 0.12)

out = np.tanh(out * 1.4)
out *= 0.9 / np.max(np.abs(out))
pcm = (out * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'trilha.wav', 'wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
