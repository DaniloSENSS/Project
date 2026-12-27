'use strict';
// Som em WebAudio: as vozes dos infectados são gravações em som/, o resto (efeitos, falas, ambiente e trilha) é sintetizado na hora
const VOWEL = { a: [760, 1250], e: [470, 1950], i: [300, 2350], o: [470, 880], u: [330, 760] };
// ganho de cada efeito, medido para ser ouvido no alto-falante do celular
const LOUD = { step: 6, softstep: 8, zstep: 8, bigstep: 3, swing: 5, roll: 2, hit: 3.5, crack: 4, fall: 3, clank: 4, shot: 1.9, silshot: 7, dry: 4, reload: 2.5, glass: 2, fire: 3, moan: 1.6, growl: 1.5, click: 4, hurt: 2, bite: 2, groan: 2, pick: 3, ok: 3, ui: 8, back: 8, whoosh: 4, card: 2.5, heal: 3.5, bang: 3.5, boom: 1.8, zap: 2.2, static: 2.2, alarm: 2, siren: 2, engine: 2, thunder: 5, drip: 5, creak: 5, dog: 2.5, bird: 4, panic: 1.5 };
// gravações: nome do efeito -> [arquivos, volume]. Se o arquivo não chegar, vale a versão sintetizada
const SOM = { moan: [['moan1', 'moan3', 'moan2'], 0.75], growl: [['growl1', 'growl2'], 0.9], ataque: [['ataque', 'growl1'], 1], morte: [['morte'], 0.95], bite: [['mordida'], 1.2], click: [['clique'], 1.35], roar: [['rugido'], 1.25], scream: [['coro'], 1.15], ossos: [['ossos'], 1.2], agonia: [['agonia'], 1.05], corre: [['corre'], 0.75] };
const Au = {
  amostras: {}, nz: 0,
  carrega() { if (this.pedido) return; this.pedido = true; for (const n of new Set(Object.values(SOM).flatMap((s) => s[0]))) fetch(`som/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const q = this.ctx.decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); })).then((b) => { this.amostras[n] = b; }).catch(() => { /* fica o som sintetizado */ }); },
  // toca a gravação; o = { r: tom do indivíduo, f: voz feminina, de: início, dur: duração }
  grava(n, v, o = {}) {
    const S = SOM[n]; if (!S) return false; const L = S[0].filter((k) => this.amostras[k]); if (!L.length) return false; if (this.nz > 6 && (n === 'moan' || n === 'corre')) return true;
    const c = this.ctx, k = L.length > 1 && o.f !== undefined ? (o.f ? L[L.length - 1] : L[Math.random() * (L.length - 1) | 0]) : pick(L), b = c.createBufferSource(), g = c.createGain(); b.buffer = this.amostras[k]; b.playbackRate.value = (o.r || 1) * rnd(0.94, 1.06); g.gain.value = v * S[1]; b.connect(g).connect(this.d); this.nz++; b.onended = () => { this.nz--; }; if (o.dur) { const t = c.currentTime; g.gain.setValueAtTime(v * S[1], t + o.dur); g.gain.linearRampToValueAtTime(0.0001, t + o.dur + 0.08); b.start(t, o.de || 0, o.dur + 0.1); } else b.start(c.currentTime, o.de || 0); return true;
  },
  ctx: null, out: null, mus: null, sfx: null, noiseBuf: null, amb: [], tension: 0, d: null, mood: 'explora', nx: 0, bar: 0, evT: 3,
  init(ctx) {
    if (this.ctx && !ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC && !ctx) return;
    const c = this.ctx = ctx || new AC(), G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.out = G(Opt.vol, comp); this.mus = G(Opt.music, this.out); this.sfx = G(1, this.out);
    const b = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // eco do lugar: resposta de impulso feita com ruído que se apaga
    const ir = (sec, pw) => { const n = c.sampleRate * sec | 0, r = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const a = r.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const q = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - q * 0.6); a[i] = lp * Math.pow(1 - q, pw); } } return r; };
    this.irs = { in: ir(1.7, 2.6), out: ir(0.9, 4) }; this.rev = c.createConvolver(); this.rev.buffer = this.irs.in; this.wet = G(0.32, this.sfx); this.rev.connect(this.wet); this.send = G(1, this.rev); this.mrev = c.createConvolver(); this.mrev.buffer = ir(3, 2); this.mrev.connect(G(0.4, this.mus));
    this.d = this.sfx; this.carrega(); if (this.want) this.ambience(...this.want);
  },
  setVol() { if (this.ctx) { this.out.gain.value = Opt.vol; this.mus.gain.value = Opt.music; } },
  room(outdoor) { if (!this.ctx) return; this.rev.buffer = outdoor ? this.irs.out : this.irs.in; this.wet.gain.value = outdoor ? 0.16 : 0.34; },
  // volume pela distância até o ouvinte
  at(x, z) { const p = Game.ear; if (x === undefined || !p) return 1; return clamp(1.12 - dist2(x, z, p.x, p.z) / 32); },
  // saída com lado (esquerda ou direita), abafamento pela distância e eco
  place(x, z) {
    const c = this.ctx, p = Game.ear, g = c.createGain(); let far = 0, pan = 0;
    if (x !== undefined && p) { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); far = clamp(l / 26); if (l > 0.6 && Game.cam) { const e = Game.cam.matrixWorld.elements; pan = clamp((dx * e[0] + dz * e[2]) / l, -1, 1) * 0.8 * clamp(l / 4); } }
    let n = g; if (far > 0.12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000 * Math.pow(1 - far, 2) + 700; n.connect(f); n = f; }
    if (pan && c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = pan; n.connect(s); n = s; } n.connect(this.sfx); const w = c.createGain(); w.gain.value = 0.5 + far * 0.9; n.connect(w).connect(this.send); return g;
  },
  tone(f0, f1, dur, vol = 0.2, type = 'sine', when = 0, dest) {
    if (!this.ctx || vol < 0.003) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || this.d); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol, freq, q = 1, type = 'bandpass', f1 = freq, when = 0, att = 0) {
    if (!this.ctx || vol < 0.003) return; const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (att) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); } else g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.d); s.start(t, rnd(1.5)); s.stop(t + dur + 0.05);
  },
  // metal batido: parciais que não combinam entre si
  metal(f, dur, vol, when = 0) { [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tone(f * m, f * m * 0.99, dur / (1 + i * 0.5), vol / (1 + i * 0.8), 'sine', when)); this.noise(0.03, vol * 1.5, 4000, 1, 'highpass', 4000, when); },
  // garganta: serra com tremor e ressonâncias
  voice(f, dur, vol, formant = 700, rough = 30, when = 0) {
    if (!this.ctx || vol < 0.004) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * rnd(0.9, 1.1), t); o.frequency.linearRampToValueAtTime(f * rnd(1, 1.3), t + dur * 0.35); o.frequency.linearRampToValueAtTime(f * rnd(0.6, 0.85), t + dur);
    l.frequency.value = rough; lg.gain.value = f * 0.25; l.connect(lg).connect(o.frequency); lp.type = 'lowpass'; lp.frequency.value = 3200;
    for (const [m, q, v] of [[1, 4, 1], [2.3, 6, 0.55]]) { const b = c.createBiquadFilter(), w = c.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(formant * m, t); b.frequency.linearRampToValueAtTime(formant * m * rnd(0.6, 1.3), t + dur); w.gain.value = v * 1.7; o.connect(b).connect(w).connect(lp); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.22); g.gain.linearRampToValueAtTime(vol * 0.6, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    lp.connect(g).connect(this.d); o.start(t); l.start(t); o.stop(t + dur); l.stop(t + dur); this.noise(dur * 0.8, vol * 0.12, formant * 2, 1.5, 'bandpass', formant, when, dur * 0.2);
  },
  play(n, x, z, o) {
    if (!this.ctx) return; const v = this.at(x, z); if (v <= 0.02) return; this.d = this.place(x, z); try { if (!this.grava(n, v, o)) { this.d.gain.value = LOUD[n] || 1; this.fx(n, v); } } finally { this.d = this.sfx; }
  },
  // passo conforme o piso
  foot(v, k = 1) {
    const m = (Game.L && Game.L.def.floorMat) || 'concrete', o = Game.L && Game.L.def.rain; v *= k;
    if (m === 'metal') { this.metal(rnd(210, 260), 0.16, 0.05 * v); this.noise(0.06, 0.09 * v, 900, 1.5); } else if (m === 'wood') { this.tone(rnd(120, 150), 70, 0.09, 0.16 * v, 'triangle'); this.noise(0.05, 0.08 * v, 700, 1); } else if (m === 'tile' || m === 'gloss') { this.noise(0.035, 0.16 * v, rnd(1500, 2100), 1.8); this.tone(170, 90, 0.05, 0.1 * v, 'triangle'); } else { this.noise(0.09, 0.15 * v, rnd(300, 480), 1.1); this.noise(0.05, 0.05 * v, rnd(2200, 3200), 0.8, 'bandpass', 1500, 0.02); }
    if (o) this.noise(0.14, 0.09 * v, 1500, 0.9, 'bandpass', 3400, 0.01);
  },
  fx(n, v) {
    switch (n) {
      case 'step': this.foot(v); break;
      case 'softstep': this.foot(v, 0.28); break;
      case 'zstep': this.foot(v, 0.5); this.noise(0.16, 0.05 * v, 500, 0.8, 'bandpass', 260, 0.05); break;
      case 'bigstep': this.tone(70, 32, 0.28, 0.5 * v); this.noise(0.16, 0.25 * v, 180, 0.8, 'lowpass'); break;
      case 'swing': this.noise(0.2, 0.22 * v, 420, 1.8, 'bandpass', 1900, 0, 0.07); break;
      case 'roll': this.noise(0.32, 0.2 * v, 500, 0.8, 'bandpass', 240, 0, 0.05); this.tone(90, 50, 0.14, 0.25 * v, 'sine', 0.2); break;
      case 'hit': this.noise(0.1, 0.6 * v, 900, 0.7, 'lowpass', 200); this.tone(150, 45, 0.17, 0.55 * v, 'triangle'); this.noise(0.16, 0.2 * v, 1300, 1.4, 'bandpass', 500, 0.02); break;
      case 'crack': for (let i = 0; i < 4; i++) this.noise(0.03, 0.4 * v, rnd(1200, 2600), 3, 'bandpass', 900, i * rnd(0.018, 0.035)); this.tone(110, 40, 0.18, 0.45 * v); break;
      case 'fall': this.noise(0.2, 0.4 * v, 220, 0.7, 'lowpass', 80); this.tone(75, 38, 0.2, 0.45 * v); this.noise(0.25, 0.1 * v, 900, 0.8, 'bandpass', 400, 0.08); break;
      case 'clank': this.metal(rnd(480, 620), 0.4, 0.14 * v); break;
      case 'shot': this.noise(0.05, 1 * v, 5000, 0.4, 'highpass'); this.noise(0.3, 0.95 * v, 2400, 0.5, 'lowpass', 180); this.tone(190, 38, 0.22, 0.8 * v, 'triangle'); this.noise(0.9, 0.16 * v, 700, 0.6, 'lowpass', 120, 0.09); this.metal(1900, 0.12, 0.03 * v, 0.28); break;
      case 'silshot': this.noise(0.1, 0.4 * v, 1500, 0.8, 'lowpass', 300); this.metal(1500, 0.06, 0.05 * v, 0.03); break;
      case 'dry': this.metal(1700, 0.05, 0.09); break;
      case 'reload': this.noise(0.05, 0.3, 2200, 4); this.metal(900, 0.08, 0.06, 0.02); this.noise(0.12, 0.1, 900, 1, 'bandpass', 600, 0.2); this.metal(700, 0.1, 0.1, 0.45); this.noise(0.07, 0.35, 2600, 3, 'bandpass', 1600, 0.8); this.metal(1250, 0.12, 0.1, 0.88); break;
      case 'glass': this.noise(0.05, 0.6 * v, 3500, 0.6, 'highpass'); for (let i = 0; i < 12; i++) this.tone(rnd(2200, 6200), rnd(1800, 5000), rnd(0.08, 0.4), 0.08 * v, 'sine', rnd(0.02) + i * rnd(0.01, 0.05)); break;
      case 'fire': this.noise(0.5, 0.6 * v, 200, 0.6, 'lowpass', 1200, 0, 0.12); this.noise(2.6, 0.3 * v, 420, 0.6, 'lowpass', 700, 0.3); for (let i = 0; i < 14; i++) this.noise(0.02, 0.22 * v, rnd(1500, 4000), 3, 'bandpass', 1500, rnd(2.6)); break;
      case 'moan': this.voice(rnd(70, 115), rnd(1, 1.9), 0.42 * v, rnd(420, 680), rnd(16, 28)); break;
      case 'growl': this.voice(rnd(110, 170), 0.75, 0.55 * v, rnd(700, 1100), 38); this.noise(0.5, 0.1 * v, 1800, 1, 'bandpass', 900, 0, 0.1); break;
      case 'click': for (let i = 0; i < 7; i++) this.noise(0.018, 0.4 * v, 2300 - i * 120, 7, 'bandpass', 1500, i * rnd(0.05, 0.075)); this.voice(90, 0.5, 0.12 * v, 500, 20, 0.35); break;
      case 'scream': this.voice(620, 1.9, 0.85 * v, 1500, 60); this.voice(480, 1.8, 0.6 * v, 1100, 44); this.voice(910, 1.4, 0.3 * v, 2000, 70, 0.1); break;
      case 'panic': for (let i = 0; i < 5; i++) this.voice(rnd(260, 520), rnd(0.5, 1), 0.22 * v, rnd(800, 1300), rnd(6, 12), i * rnd(0.15, 0.4)); break;
      case 'roar': this.voice(62, 2, 1.1 * v, 380, 24); this.voice(93, 1.7, 0.8 * v, 600, 31); this.tone(55, 30, 1.6, 0.5 * v); this.noise(1.6, 0.2 * v, 700, 0.8, 'bandpass', 250, 0, 0.3); break;
      case 'hurt': this.voice(170, 0.32, 0.45, 780, 9); this.noise(0.08, 0.4, 500, 0.8, 'lowpass'); break;
      case 'ataque': this.voice(rnd(150, 210), 0.7, 0.8 * v, 1100, 44); break;
      case 'morte': this.voice(rnd(80, 110), 1.4, 0.7 * v, 480, 18); break;
      case 'corre': this.voice(rnd(110, 150), 0.5, 0.3 * v, 700, 30); break;
      case 'agonia': this.voice(150, 1.6, 0.8 * v, 700, 22); this.voice(90, 1.8, 0.9 * v, 520, 34, 1.4); break;
      case 'ossos': for (let i = 0; i < 9; i++) { const t = i * rnd(0.12, 0.3); this.noise(0.03, 1.4 * v, rnd(1200, 2600), 3, 'bandpass', 900, t); this.tone(110, 40, 0.1, 0.7 * v, 'sine', t); } break;
      case 'die': this.voice(150, 1.3, 0.5, 620, 8); break;
      case 'groan': this.voice(rnd(130, 230), 0.9, 0.22 * v, 560, 6); break;
      case 'bite': this.noise(0.12, 0.7, 700, 1.5, 'lowpass'); this.fx('crack', v * 0.6); this.voice(230, 0.7, 0.45, 850, 16, 0.05); break;
      case 'pick': this.noise(0.08, 0.12, 1200, 1); this.tone(520, 540, 0.12, 0.1, 'triangle', 0.02); this.tone(780, 800, 0.22, 0.1, 'triangle', 0.09); break;
      case 'ok': [440, 554, 659].forEach((f, i) => this.tone(f, f, 0.4, 0.1, 'triangle', i * 0.09)); break;
      case 'ui': this.noise(0.018, 0.16, 2400, 3); this.tone(520, 460, 0.05, 0.08, 'triangle'); break;
      case 'back': this.noise(0.018, 0.14, 1400, 3); this.tone(400, 300, 0.07, 0.08, 'triangle'); break;
      case 'start': this.tone(98, 49, 1.6, 0.5); this.metal(196, 2, 0.12); this.noise(1.4, 0.16, 300, 0.7, 'lowpass', 1600, 0, 0.6); break;
      case 'whoosh': this.noise(0.7, 0.2 * v, 260, 0.9, 'bandpass', 1100, 0, 0.35); break;
      case 'card': this.tone(82, 55, 0.7, 0.4); this.noise(0.08, 0.2, 1800, 1); break;
      case 'heal': this.noise(0.34, 0.2, 2600, 1.4, 'bandpass', 1100, 0, 0.1); this.noise(0.16, 0.14, 1500, 1.5, 'bandpass', 2600, 0.3, 0.05); break;
      case 'door': for (let i = 0; i < 9; i++) this.tone(rnd(180, 330) + i * 12, 170, 0.09, 0.06 * v, 'sawtooth', i * 0.06); this.noise(0.7, 0.25 * v, 240, 1, 'lowpass'); this.metal(130, 0.7, 0.2 * v, 0.62); this.tone(80, 42, 0.3, 0.5 * v, 'sine', 0.62); break;
      case 'bang': this.noise(0.22, 0.8 * v, 320, 0.7, 'lowpass', 90); this.tone(95, 38, 0.3, 0.7 * v); this.metal(170, 0.3, 0.07 * v); break;
      case 'boom': this.noise(0.08, 0.9 * v, 3000, 0.4, 'highpass'); this.noise(2.2, 1.1 * v, 700, 0.5, 'lowpass', 50); this.tone(80, 22, 1.5, 1 * v); for (let i = 0; i < 10; i++) this.noise(0.06, 0.2 * v, rnd(700, 2500), 2, 'bandpass', 600, 0.3 + rnd(1.2)); break;
      case 'zap': this.tone(110, 108, 0.6, 0.16 * v, 'sawtooth'); for (let i = 0; i < 9; i++) this.noise(0.05, 0.5 * v, rnd(2000, 6000), 2, 'bandpass', 2500, i * rnd(0.04, 0.08)); break;
      case 'static': this.noise(1, 0.2, 2800, 0.5, 'bandpass', 1600, 0, 0.04); this.tone(1800, 500, 0.5, 0.05, 'sine', 0.05); this.tone(700, 1500, 0.4, 0.035, 'sine', 0.35); break;
      case 'power': this.metal(90, 0.8, 0.3); this.tone(38, 120, 3, 0.4, 'sawtooth'); this.tone(80, 440, 2.6, 0.12, 'triangle'); this.noise(2.4, 0.16, 200, 0.8, 'lowpass', 1600, 0, 1); break;
      case 'alarm': for (let i = 0; i < 4; i++) { this.tone(880, 860, 0.18, 0.16 * v, 'square', i * 0.4); this.tone(660, 650, 0.18, 0.16 * v, 'square', i * 0.4 + 0.2); } break;
      case 'siren': for (let i = 0; i < 3; i++) { this.tone(600, 1150, 0.7, 0.14 * v, 'triangle', i * 1.4); this.tone(1150, 600, 0.7, 0.14 * v, 'triangle', i * 1.4 + 0.7); } break;
      case 'engine': this.tone(52, 88, 3.4, 0.4 * v, 'sawtooth'); this.tone(104, 176, 3.4, 0.12 * v, 'triangle'); this.noise(3.4, 0.2 * v, 180, 0.7, 'lowpass', 420, 0, 0.6); break;
      case 'heart': this.tone(62, 40, 0.13, 0.6); this.tone(55, 36, 0.14, 0.45, 'sine', 0.2); break;
      case 'thunder': this.noise(0.4, 0.35 * v, 900, 0.5, 'lowpass', 200); this.noise(3.6, 0.6 * v, 180, 0.6, 'lowpass', 45, 0.1, 0.4); break;
      case 'drip': this.tone(rnd(900, 1500), rnd(1700, 2400), 0.07, 0.12 * v); break;
      case 'creak': for (let i = 0; i < 6; i++) this.tone(rnd(140, 260), 120, 0.1, 0.05 * v, 'sawtooth', i * 0.08); break;
      case 'dog': for (let i = 0; i < 3; i++) this.voice(330, 0.14, 0.25 * v, 900, 20, i * 0.32 + rnd(0.1)); break;
      case 'bird': for (let i = 0; i < 5; i++) this.tone(rnd(2600, 3600), rnd(3000, 4300), 0.07, 0.05 * v, 'sine', i * 0.12); break;
      case 'sting': [110, 116.5, 233, 311].forEach((f) => this.tone(f, f * 0.94, 2.2, 0.15, 'sawtooth')); this.tone(55, 28, 1.8, 0.7); this.noise(1.6, 0.35, 1400, 0.7, 'lowpass', 100); break;
      case 'jingle': [[392, 0], [392, 0.16], [523, 0.32], [659, 0.52], [784, 0.76], [1046, 1.05]].forEach(([f, t]) => { this.tone(f, f, 0.5, 0.1, 'sawtooth', t); this.tone(f * 1.005, f * 1.005, 0.5, 0.07, 'sawtooth', t); this.tone(f / 2, f / 2, 0.6, 0.15, 'triangle', t); }); this.tone(65, 65, 1.6, 0.4, 'triangle', 1.05); this.noise(0.8, 0.1, 6000, 0.5, 'highpass', 6000, 1.05); break;
      case 'hope': [262, 330, 392, 494, 587].forEach((f, i) => { this.tone(f, f, 3.6, 0.08, 'triangle', i * 0.32, this.mus); this.piano(f * 2, 0.12, i * 0.32); }); break;
    }
  },
  // fala: cada sílaba usa a vogal que está sendo escrita na legenda, no tom do personagem
  babble(pitch, radio, chr = 'a') {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, k = chr.normalize ? chr.normalize('NFD')[0].toLowerCase() : chr, F = VOWEL[k]; if (!F) { if (/[stfcxzpkqjg]/.test(k)) this.noise(0.045, radio ? 0.2 : 0.15, /[szxjg]/.test(k) ? 5200 : 2800, 1.2); return; }
    const f = pitch * rnd(0.92, 1.12), o = c.createOscillator(), g = c.createGain(), up = clamp(pitch / 170, 0.85, 1.35), du = rnd(0.1, 0.15); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * rnd(0.88, 1.06), t + du);
    const vol = radio ? 0.5 : 0.62; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.025); g.gain.linearRampToValueAtTime(0.0001, t + du);
    F.forEach((q, i) => { const b = c.createBiquadFilter(), w = c.createGain(); b.type = 'bandpass'; b.frequency.value = q * up; b.Q.value = radio ? 9 : 6; w.gain.value = i ? 0.6 : 1.3; o.connect(b).connect(w).connect(g); }); let n = g; if (radio) { const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 650; g.connect(h); n = h; this.noise(0.09, 0.025, 2600, 1); } n.connect(this.sfx); if (!radio) { const w = c.createGain(); w.gain.value = 0.35; n.connect(w).connect(this.send); } o.start(t); o.stop(t + du + 0.02);
  },
  // ---------- trilha ----------
  piano(f, vol, when = 0) { const c = this.ctx, g = c.createGain(); g.connect(this.mus); g.connect(this.mrev); [[1, 1, 2.6], [2, 0.42, 1.7], [3, 0.16, 1.1], [4.02, 0.08, 0.6]].forEach(([m, v, d]) => this.tone(f * m, f * m, d, vol * v, m === 1 ? 'triangle' : 'sine', when, g)); },
  string(f, vol, dur, when = 0) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + when, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur); for (const d of [-7, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); } lp.connect(g); g.connect(this.mus); g.connect(this.mrev); },
  // chamada a cada quadro: agenda o próximo compasso e os sons distantes do lugar
  tick(dt) {
    if (!this.ctx || !this.want || this.ctx.state === 'suspended') return; const now = this.ctx.currentTime;
    if (now >= this.nx - 0.15) { const w = Math.max(0.02, this.nx - now); this.nx = now + w + this.compass(w); }
    if ((this.evT -= dt) <= 0 && Game.L && Game.state !== 'menu') { this.evT = rnd(7, 16); const D = Game.L.def, p = Game.ear; if (p && !D.mudo) { const a = rnd(TAU), x = p.x + Math.cos(a) * 17, z = p.z + Math.sin(a) * 17; this.play(pick(D.rain ? ['thunder', 'thunder', 'creak'] : D.sun && D.sky ? ['dog', 'bird', 'siren', 'creak'] : ['drip', 'drip', 'creak', 'bang']), x, z); } }
  },
  compass(w) {
    const r = this.want[0][0], third = this.want[0][1] / r, m3 = third < 1.23 ? 1.2 : 1.26, sc = [1, 1.125, m3, 1.333, 1.5, m3 === 1.2 ? 1.6 : 1.68, 1.8, 2], T = this.tension, b = this.bar++;
    let k = r * 4; while (k < 220) k *= 2; while (k > 440) k /= 2; const roots = [1, 0.8, 1.2 / 1.5, 0.75], rt = roots[b % 4];
    if (T > 0.22) { // perseguição: tambor, baixo em pulso e cordas
      const bt = 0.4, v = clamp(T) * 0.9; for (let i = 0; i < 8; i++) { const t = w + i * bt / 2; if (i % 2 === 0 || i === 7) { this.tone(105, 42, 0.2, 0.42 * v, 'sine', t, this.mus); } this.tone(r * 2 * (i % 4 === 3 ? 1.2 : 1), r * 2, 0.17, 0.13 * v, 'sawtooth', t, this.mus); if (i % 4 === 2) { this.d = this.mus; this.noise(0.12, 0.2 * v, 1700, 0.7, 'bandpass', 900, t); this.d = this.sfx; } }
      if (b % 2) this.string(k * (T > 0.6 ? 1.06 : 1), 0.05 * v, 1.6, w); this.string(k * 1.2, 0.045 * v, 1.6, w); return 1.6;
    }
    const st = Game.state === 'menu' || this.mood === 'tema', hub = this.mood === 'abrigo';
    if (hub) { const pat = [0, 2, 4, 7, 4, 2]; pat.forEach((n, i) => this.piano(k * sc[n] * rt / 2, 0.075, w + i * 0.42)); if (b % 2 === 0) this.string(k * rt, 0.02, 5, w); return 2.52; }
    // tema do jogo: quatro notas que sobem e ficam sem resposta
    if (st || b % 4 === 0) { const mel = [[0, 0], [2, 0.7], [4, 1.4], [b % 2 ? 6 : 5, 2.1]]; mel.forEach(([n, t]) => this.piano(k * sc[n], st ? 0.15 : 0.1, w + t)); this.piano(k * rt / 2, st ? 0.12 : 0.08, w); if (st) this.string(k * rt / 2, 0.035, 5.2, w); return st ? 4.6 : 6; }
    if (Math.random() < 0.6) this.piano(k * pick(sc) * pick([0.5, 1]), 0.07, w + rnd(1)); if (b % 3 === 0) this.string(k * pick([0.5, 0.75]), 0.03, 6, w); return 4;
  },
  stopAmb() { const c = this.ctx; for (const a of this.amb) { try { a.g.gain.setTargetAtTime(0, c.currentTime, 0.4); a.n.forEach((n) => n.stop(c.currentTime + 2)); } catch { /* já parado */ } } this.amb = []; },
  // cama sonora: acorde grave, vento e chuva
  ambience(chord = [55, 65.4, 82.4], wind = 0.04, rain = 0, mood = 'explora') {
    this.want = [chord, wind, rain, mood]; this.mood = mood; if (!this.ctx) return; this.stopAmb(); const c = this.ctx, t = c.currentTime; this.bar = 0; this.nx = t + 1.2; this.evT = 6;
    const layer = (vol, to, make) => { const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, t, 1.6); g.connect(to); this.amb.push({ g, n: make(g) }); };
    layer(0.06, this.mus, (g) => chord.flatMap((f, i) => { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), og = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = rnd(-8, 8); l.frequency.value = 0.05 + i * 0.03; lg.gain.value = 0.4; og.gain.value = 0.6; l.connect(lg).connect(og.gain); o.connect(lp).connect(og).connect(g); o.start(); l.start(); return [o, l]; }));
    const hiss = (vol, f, q, type) => vol && layer(vol, this.sfx, (g) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; l.frequency.value = 0.09; lg.gain.value = f * 0.4; l.connect(lg).connect(b.frequency); s.connect(b).connect(g); s.start(); l.start(); return [s, l]; });
    hiss(wind, 320, 1.2, 'bandpass'); hiss(rain, 1800, 0.3, 'highpass'); hiss(rain * 1.4, 500, 0.5, 'lowpass');
  },
  tense(v) { const o = this.tension; this.tension = v; if (this.ctx && v > 0.25 && o <= 0.25) this.nx = Math.min(this.nx, this.ctx.currentTime + 0.3); },
};
