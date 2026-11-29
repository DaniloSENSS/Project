# Narração (TTS Kokoro, voz pt-BR) no mesmo estilo/ritmo do reel original, com o roteiro da Uber.
# Uso: python3 narration.py <kokoro-v1.0.onnx> <voices-v1.0.bin> <trilha.wav> <saida_mix.wav> [voz]
import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

MODEL, VOICES, MUSIC, OUT = sys.argv[1:5]
VOICE = sys.argv[5] if len(sys.argv) > 5 else 'pm_alex'
SR = 24000
DUR = 30.5

# (início em segundos, texto, fim máximo) — cada fala começa junto com a cena correspondente
LINES = [
    (0.95, 'Abri a Uber e levei um susto!', 2.6),
    (2.65, 'O app tá todo preto!', 4.3),
    (4.35, 'Calma, não quebrou!', 5.9),
    (5.95, 'É a Black Friday da Uber,', 7.3),
    (7.3, 'e o app ganhou cara nova!', 8.68),
    (8.65, 'Viagem,', 9.4),
    (9.45, 'moto,', 10.2),
    (10.25, 'fléchi,', 10.95),
    (10.95, 'até reserva,', 11.8),
    (11.85, 'com até cinquenta por cento off!', 13.7),
    (13.75, 'Tem viagem a partir de cinco e noventa,', 15.72),
    (15.75, 'e quem é do Úber Uân', 17.2),
    (17.25, 'ainda ganha quéchi béqui!', 18.7),
    (18.75, 'Mas corre,', 20.1),
    (20.15, 'que a promo acaba domingo!', 21.7),
    (23.05, 'O branco virou preto', 24.6),
    (24.65, 'e o preço despencou!', 26.2),
    (26.9, 'Pensou em Black?', 28.2),
    (28.3, 'Chama Uber!', 30.2),
]

k = Kokoro(MODEL, VOICES)
voice = np.zeros(int(DUR * SR), np.float32)
for start, text, end in LINES:
    speed = 1.15
    while True:
        a, sr = k.create(text, voice=VOICE, speed=speed, lang='pt-br')
        assert sr == SR
        # corta silêncio das pontas
        nz = np.where(np.abs(a) > 0.01)[0]
        a = a[max(0, nz[0] - 200): nz[-1] + 1200] if len(nz) else a
        if len(a) / SR <= (end - start) - 0.05 or speed >= 1.35:
            break
        speed += 0.05
    print(f'{start:5.2f}s  speed {speed:.2f}  {len(a)/SR:4.2f}s  {text}')
    i = int(start * SR)
    j = min(len(voice), i + len(a))
    voice[i:j] += a[:j - i]

voice *= 0.95 / np.max(np.abs(voice))

# trilha reamostrada para 24 kHz? Não: sobe a voz para 44.1 kHz e mixa com ducking.
music, msr = sf.read(MUSIC, dtype='float32')
if music.ndim > 1: music = music.mean(1)
idx = np.arange(int(DUR * msr)) * (SR / msr)
v44 = np.interp(idx, np.arange(len(voice)), voice).astype(np.float32)
music = np.pad(music, (0, max(0, len(v44) - len(music))))[:len(v44)]

# envelope da voz para abaixar a música enquanto alguém fala
win = int(0.08 * msr)
envv = np.convolve(np.abs(v44), np.ones(win) / win, mode='same')
envv = np.clip(envv / (envv.max() * 0.25), 0, 1)
smooth = int(0.15 * msr)
envv = np.convolve(envv, np.ones(smooth) / smooth, mode='same')
duck = 1 - 0.55 * envv

mix = v44 * 1.0 + music * 0.6 * duck
mix = np.tanh(mix * 1.1)
mix *= 0.95 / np.max(np.abs(mix))
sf.write(OUT, mix, msr, subtype='PCM_16')
sf.write(OUT.replace('.wav', '_so_voz.wav'), v44, msr, subtype='PCM_16')
