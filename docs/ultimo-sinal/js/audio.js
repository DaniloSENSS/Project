'use strict';
// Todo o som é sintetizado na hora com WebAudio: nenhum arquivo de áudio
const Au = {
  ctx: null, out: null, mus: null, noiseBuf: null, amb: [], tension: 0,
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.out = c.createGain(); this.out.gain.value = Opt.vol; this.out.connect(comp);
    this.mus = c.createGain(); this.mus.gain.value = Opt.music; this.mus.connect(this.out);
    const b = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (this.want) this.ambience(...this.want);
  },
  setVol() { if (this.ctx) { this.out.gain.value = Opt.vol; this.mus.gain.value = Opt.music; } },
  // volume pela distância até o ouvinte
  at(x, z) { const p = Game.ear; if (x === undefined || !p) return 1; return clamp(1.15 - dist2(x, z, p.x, p.z) / 32); },
  tone(f0, f1, dur, vol = 0.2, type = 'sine', when = 0, dest) {
    if (!this.ctx || vol < 0.003) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || this.out); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol, freq, q = 1, type = 'bandpass', f1 = freq, when = 0) {
    if (!this.ctx || vol < 0.003) return; const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, rnd(1.5)); s.stop(t + dur + 0.05);
  },
  voice(f, dur, vol, formant = 700, rough = 30) { // gemidos e gritos
    if (!this.ctx || vol < 0.004) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), b = c.createBiquadFilter(), b2 = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rnd(0.6, 1.2), t + dur);
    l.frequency.value = rough; lg.gain.value = f * 0.25; l.connect(lg).connect(o.frequency);
    b.type = 'bandpass'; b.frequency.setValueAtTime(formant, t); b.frequency.linearRampToValueAtTime(formant * rnd(0.6, 1.3), t + dur); b.Q.value = 3;
    b2.type = 'lowpass'; b2.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(b).connect(b2).connect(g).connect(this.out); o.start(t); l.start(t); o.stop(t + dur); l.stop(t + dur);
  },
  play(n, x, z) {
    if (!this.ctx) return; const v = this.at(x, z); if (v <= 0) return;
    switch (n) {
      case 'step': this.noise(0.09, 0.09 * v, rnd(260, 420), 1.2); break;
      case 'softstep': this.noise(0.07, 0.025 * v, 240, 1); break;
      case 'swing': this.noise(0.18, 0.16 * v, 500, 1.4, 'bandpass', 1500); break;
      case 'hit': this.noise(0.14, 0.5 * v, 320, 0.8, 'lowpass'); this.tone(140, 50, 0.16, 0.4 * v, 'triangle'); break;
      case 'clank': this.tone(900, 700, 0.2, 0.12 * v, 'square'); this.noise(0.08, 0.3 * v, 2600, 3); break;
      case 'shot': this.noise(0.28, 0.9 * v, 1800, 0.5, 'lowpass', 200); this.tone(180, 40, 0.18, 0.6 * v, 'square'); break;
      case 'silshot': this.noise(0.12, 0.35 * v, 1400, 0.8, 'lowpass', 300); break;
      case 'dry': this.tone(1600, 1200, 0.04, 0.12, 'square'); break;
      case 'reload': this.noise(0.05, 0.25, 2200, 4); this.noise(0.05, 0.3, 1500, 4, 'bandpass', 1500, 0.3); this.noise(0.06, 0.35, 2600, 4, 'bandpass', 2000, 0.75); break;
      case 'glass': for (let i = 0; i < 6; i++) this.tone(rnd(2200, 5200), rnd(1800, 4000), rnd(0.1, 0.35), 0.1 * v, 'sine', i * 0.025); this.noise(0.25, 0.4 * v, 4500, 1, 'highpass'); break;
      case 'fire': this.noise(1.2, 0.5 * v, 300, 0.7, 'lowpass', 900); break;
      case 'moan': this.voice(rnd(70, 110), rnd(0.8, 1.5), 0.35 * v, rnd(450, 700), rnd(18, 30)); break;
      case 'growl': this.voice(rnd(110, 170), 0.6, 0.45 * v, rnd(700, 1100), 38); break;
      case 'click': for (let i = 0; i < 5; i++) this.tone(1800 - i * 90, 900, 0.03, 0.14 * v, 'square', i * rnd(0.05, 0.08)); break;
      case 'scream': this.voice(620, 1.8, 0.9 * v, 1900, 60); this.voice(480, 1.8, 0.6 * v, 1300, 44); break;
      case 'roar': this.voice(62, 1.8, 1.1 * v, 380, 24); this.voice(93, 1.6, 0.7 * v, 600, 31); break;
      case 'hurt': this.voice(170, 0.3, 0.35, 850, 10); break;
      case 'bite': this.noise(0.3, 0.6, 700, 1.5, 'lowpass'); this.voice(230, 0.6, 0.4, 900, 16); break;
      case 'pick': this.tone(520, 780, 0.09, 0.12, 'triangle'); this.tone(780, 1040, 0.12, 0.1, 'triangle', 0.08); break;
      case 'ok': this.tone(440, 660, 0.12, 0.12, 'triangle'); this.tone(660, 880, 0.25, 0.12, 'triangle', 0.1); break;
      case 'ui': this.tone(620, 540, 0.05, 0.07, 'triangle'); break;
      case 'heal': this.noise(0.4, 0.14, 1800, 2, 'bandpass', 900); break;
      case 'door': this.tone(90, 60, 0.4, 0.3 * v, 'sawtooth'); this.noise(0.4, 0.3 * v, 240, 1, 'lowpass'); break;
      case 'bang': this.noise(0.25, 0.7 * v, 160, 0.8, 'lowpass'); this.tone(80, 40, 0.25, 0.5 * v); break;
      case 'boom': this.noise(1.6, 1 * v, 500, 0.5, 'lowpass', 60); this.tone(70, 25, 1.2, 0.9 * v); break;
      case 'zap': for (let i = 0; i < 6; i++) this.noise(0.06, 0.4 * v, rnd(1500, 5000), 2, 'bandpass', 2000, i * 0.07); break;
      case 'static': this.noise(0.9, 0.22, 2600, 0.6, 'bandpass', 1500); break;
      case 'power': this.tone(40, 220, 2.2, 0.3, 'sawtooth'); this.tone(80, 440, 2.2, 0.14, 'triangle'); break;
      case 'alarm': for (let i = 0; i < 4; i++) { this.tone(880, 860, 0.18, 0.2 * v, 'square', i * 0.4); this.tone(660, 650, 0.18, 0.2 * v, 'square', i * 0.4 + 0.2); } break;
      case 'siren': for (let i = 0; i < 3; i++) { this.tone(600, 1150, 0.7, 0.16 * v, 'triangle', i * 1.4); this.tone(1150, 600, 0.7, 0.16 * v, 'triangle', i * 1.4 + 0.7); } break;
      case 'heart': this.tone(62, 40, 0.13, 0.5); this.tone(55, 36, 0.14, 0.38, 'sine', 0.2); break;
      case 'sting': [110, 116.5, 233, 311].forEach((f) => this.tone(f, f * 0.97, 1.8, 0.16, 'sawtooth')); this.noise(1.2, 0.3, 900, 0.7, 'lowpass', 100); break;
      case 'jingle': [[392, 0], [392, 0.16], [523, 0.32], [659, 0.52], [784, 0.76], [1046, 1.05]].forEach(([f, t]) => { this.tone(f, f, 0.45, 0.13, 'sawtooth', t); this.tone(f / 2, f / 2, 0.5, 0.15, 'triangle', t); }); break;
      case 'hope': [262, 330, 392, 494, 587].forEach((f, i) => this.tone(f, f, 3.4, 0.09, 'triangle', i * 0.32, this.mus)); break;
    }
  },
  // "voz" de rádio: sílabas curtas no tom de cada personagem
  babble(pitch, radio) { if (!this.ctx) return; const f = pitch * rnd(0.88, 1.16); this.tone(f, f * rnd(0.85, 1.1), 0.075, radio ? 0.05 : 0.065, radio ? 'square' : 'triangle'); if (radio) this.noise(0.05, 0.03, 2400, 2); },
  stopAmb() { const c = this.ctx; for (const a of this.amb) { try { a.g.gain.setTargetAtTime(0, c.currentTime, 0.4); a.n.forEach((n) => n.stop(c.currentTime + 2)); } catch { /* já parado */ } } this.amb = []; this.tens = null; },
  // cama sonora: acorde grave + vento/chuva + camada de tensão que cresce em perseguições
  ambience(chord = [55, 65.4, 82.4], wind = 0.04, rain = 0) {
    this.want = [chord, wind, rain]; if (!this.ctx) return; this.stopAmb(); const c = this.ctx, t = c.currentTime;
    const layer = (vol, make) => { const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, t, 2); g.connect(this.mus); const n = make(g); this.amb.push({ g, n }); return g; };
    layer(0.075, (g) => chord.flatMap((f, i) => { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), og = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = rnd(-8, 8); l.frequency.value = 0.05 + i * 0.03; lg.gain.value = 0.4; og.gain.value = 0.6; l.connect(lg).connect(og.gain); o.connect(lp).connect(og).connect(g); o.start(); l.start(); return [o, l]; }));
    const hiss = (vol, f, q, type) => vol && layer(vol, (g) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; l.frequency.value = 0.09; lg.gain.value = f * 0.4; l.connect(lg).connect(b.frequency); s.connect(b).connect(g); s.start(); l.start(); return [s, l]; });
    hiss(wind, 320, 1.2, 'bandpass'); hiss(rain, 1800, 0.3, 'highpass');
    this.tens = layer(0, (g) => { const o = c.createOscillator(), o2 = c.createOscillator(), a = c.createGain(), l = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; o.type = o2.type = 'sawtooth'; o.frequency.value = chord[0] * 2; o2.frequency.value = chord[0] * 2.12; l.type = 'square'; l.frequency.value = 4.4; a.gain.value = 0.5; lg.gain.value = 0.5; l.connect(lg).connect(a.gain); o.connect(lp); o2.connect(lp); lp.connect(a).connect(g); o.start(); o2.start(); l.start(); return [o, o2, l]; });
  },
  tense(v) { this.tension = v; if (this.tens && this.ctx) this.tens.gain.setTargetAtTime(v * 0.13, this.ctx.currentTime, 0.8); },
};
