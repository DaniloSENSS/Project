# Narração no mesmo estilo/ritmo do reel original, com o roteiro da Uber.
#
# Kokoro (offline):
#   python3 narration.py kokoro <trilha.wav> <saida_mix.wav> --model kokoro-v1.0.onnx --voices voices-v1.0.bin [--voice pm_alex]
# ElevenLabs (precisa da chave salva como network secret do host api.elevenlabs.io, header xi-api-key):
#   python3 narration.py elevenlabs <trilha.wav> <saida_mix.wav> [--voice VOICE_ID] [--model eleven_multilingual_v2]
import argparse, json, subprocess, tempfile, os
import numpy as np, soundfile as sf

DUR = 30.5
SR = 44100

# (início, fim máximo, texto natural, grafia fonética p/ o Kokoro) — cada fala começa junto com a cena dela
LINES = [
    (0.95, 2.6, 'Abri a Uber e levei um susto!', None),
    (2.65, 4.3, 'O app tá todo preto!', None),
    (4.35, 5.9, 'Calma, não quebrou!', None),
    (5.95, 7.3, 'É a Black Friday da Uber,', None),
    (7.3, 8.68, 'e o app ganhou cara nova!', None),
    (8.65, 9.4, 'Viagem,', None),
    (9.45, 10.2, 'moto,', None),
    (10.25, 10.95, 'flash,', 'fléchi,'),
    (10.95, 11.8, 'até reserva,', None),
    (11.85, 13.7, 'com até cinquenta por cento off!', None),
    (13.75, 15.72, 'Tem viagem a partir de cinco e noventa,', None),
    (15.75, 17.2, 'e quem é do Uber One', 'e quem é do Úber Uân'),
    (17.25, 18.7, 'ainda ganha cashback!', 'ainda ganha quéchi béqui!'),
    (18.75, 20.1, 'Mas corre,', None),
    (20.15, 21.7, 'que a promo acaba domingo!', None),
    (23.05, 24.6, 'O branco virou preto', None),
    (24.65, 26.2, 'e o preço despencou!', None),
    (26.9, 28.2, 'Pensou em Black?', None),
    (28.3, 30.2, 'Chama Uber!', None),
]


def trim(a, thr=0.01):
    nz = np.where(np.abs(a) > thr)[0]
    return a[max(0, nz[0] - int(.01 * SR)): nz[-1] + int(.05 * SR)] if len(nz) else a


def resample(a, sr):
    if sr == SR: return a.astype(np.float32)
    idx = np.arange(int(len(a) * SR / sr)) * (sr / SR)
    return np.interp(idx, np.arange(len(a)), a).astype(np.float32)


def stretch(a, factor):
    """Acelera sem mudar o tom (ffmpeg atempo)."""
    with tempfile.TemporaryDirectory() as d:
        i, o = os.path.join(d, 'i.wav'), os.path.join(d, 'o.wav')
        sf.write(i, a, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', i, '-af', f'atempo={factor:.3f}', o], check=True)
        return sf.read(o, dtype='float32')[0]


def kokoro_engine(args):
    from kokoro_onnx import Kokoro
    k = Kokoro(args.model, args.voices)
    voice = args.voice or 'pm_alex'

    def say(text, speed, prev, nxt):
        a, sr = k.create(text, voice=voice, speed=speed * 1.15, lang='pt-br')
        return resample(a, sr)
    return say, [1.0, 1.05, 1.1, 1.15, 1.17]


def eleven_engine(args):
    voice = args.voice or 'pNInz6obpgDQGcFmaJgB'  # troque pelo ID de uma voz pt-BR da sua Voice Library

    def say(text, speed, prev, nxt):
        vs = {'stability': .35, 'similarity_boost': .75, 'style': .4, 'use_speaker_boost': True}
        if args.settings: vs.update(json.loads(args.settings))
        vs['speed'] = speed
        body = {'text': text, 'model_id': args.model, 'language_code': 'pt', 'voice_settings': vs}
        if prev: body['previous_text'] = prev
        if nxt: body['next_text'] = nxt
        with tempfile.TemporaryDirectory() as d:
            mp3, wav = os.path.join(d, 'a.mp3'), os.path.join(d, 'a.wav')
            # o proxy do ambiente injeta a chave real no header xi-api-key; o valor abaixo é só um marcador
            r = subprocess.run(['curl', '-sS', '-f', '-o', mp3, '-X', 'POST',
                                f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128',
                                '-H', 'xi-api-key: placeholder', '-H', 'Content-Type: application/json',
                                '--data-binary', json.dumps(body)], capture_output=True, text=True)
            if r.returncode: raise SystemExit(f'ElevenLabs falhou: {r.stderr.strip()}')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
            return sf.read(wav, dtype='float32')[0]
    return say, [1.05, 1.12, 1.2]  # limites de speed aceitos pela API: 0.7–1.2


ap = argparse.ArgumentParser()
ap.add_argument('engine', choices=['kokoro', 'elevenlabs'])
ap.add_argument('music'); ap.add_argument('out')
ap.add_argument('--voice'); ap.add_argument('--model', default='eleven_multilingual_v2')
ap.add_argument('--voices')
ap.add_argument('--script', help='JSON com [[inicio, fim, texto, grafia_kokoro|null], ...]')
ap.add_argument('--dur', type=float, default=DUR)
ap.add_argument('--settings', help='JSON com voice_settings do ElevenLabs (sobrescreve o padrão)')
ap.add_argument('--music-level', type=float, default=.6)
args = ap.parse_args()
if args.script: LINES = [tuple(x) for x in json.load(open(args.script))]
DUR = args.dur
if args.engine == 'kokoro' and args.model == 'eleven_multilingual_v2': args.model = 'kokoro-v1.0.onnx'

say, speeds = (kokoro_engine if args.engine == 'kokoro' else eleven_engine)(args)
track = np.zeros(int(DUR * SR), np.float32)
for n, (start, end, text, phon) in enumerate(LINES):
    t = phon if (phon and args.engine == 'kokoro') else text
    prev = LINES[n - 1][2] if n else None
    nxt = LINES[n + 1][2] if n + 1 < len(LINES) else None
    room = end - start - 0.05
    for sp in speeds:
        a = trim(say(t, sp, prev, nxt))
        if len(a) / SR <= room: break
    if len(a) / SR > room:  # ainda longo: acelera um pouco sem mudar o tom
        a = stretch(a, min(1.3, len(a) / SR / room))
    print(f'{start:5.2f}s  speed {sp:.2f}  {len(a)/SR:4.2f}s / {room:4.2f}s  {text}')
    i = int(start * SR); j = min(len(track), i + len(a))
    track[i:j] += a[:j - i]

track *= 0.95 / np.max(np.abs(track))

music, msr = sf.read(args.music, dtype='float32')
if music.ndim > 1: music = music.mean(1)
music = resample(music, msr)
music = np.pad(music, (0, max(0, len(track) - len(music))))[:len(track)]

# abaixa a música enquanto a voz fala
envv = np.convolve(np.abs(track), np.ones(int(.08 * SR)) / int(.08 * SR), mode='same')
envv = np.clip(envv / (envv.max() * .25), 0, 1)
envv = np.convolve(envv, np.ones(int(.15 * SR)) / int(.15 * SR), mode='same')
mix = track + music * args.music_level * (1 - .55 * envv)
mix = np.tanh(mix * 1.1)
mix *= .95 / np.max(np.abs(mix))
sf.write(args.out, mix, SR, subtype='PCM_16')
sf.write(args.out.replace('.wav', '_so_voz.wav'), track, SR, subtype='PCM_16')
