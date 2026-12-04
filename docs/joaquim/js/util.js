'use strict';
// ===== Utilidades matemáticas e aleatórias =====
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = (a, b, r = Math.random) => a + r() * (b - a);
const rndi = (a, b, r = Math.random) => Math.floor(a + r() * (b - a + 1));
const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
function weighted(list, r = Math.random) {
  let t = 0; for (const e of list) t += e[1];
  let x = r() * t;
  for (const e of list) { x -= e[1]; if (x <= 0) return e[0]; }
  return list[list.length - 1][0];
}
function fmtTime(s) {
  s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (h ? h + 'h ' : '') + String(m).padStart(2, '0') + 'm ' + String(sec).padStart(2, '0') + 's';
}
function shade(hex, amt) { // clareia/escurece cor hex
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = clamp(r, 0, 255); g = clamp(g, 0, 255); b = clamp(b, 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ===== Áudio sintetizado (WebAudio) =====
const Sfx = {
  ctx: null, master: null, musicGain: null, vol: 0.6, last: {}, musicOn: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5; const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (e) { this.ctx = null; }
  },
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
  tone(f, dur, type = 'square', vol = 0.15, slide = 0, delay = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.3, freq = 1500, type = 'lowpass', delay = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  play(n) {
    if (!this.ctx) return;
    const now = performance.now(); if (this.last[n] && now - this.last[n] < 35) return; this.last[n] = now;
    switch (n) {
      case 'shoot': this.noise(0.14, 0.4, 2600); this.tone(160, 0.08, 'square', 0.12, -90); break;
      case 'shotgun': this.noise(0.3, 0.6, 1400); this.tone(90, 0.15, 'sawtooth', 0.2, -50); break;
      case 'rifle': this.noise(0.35, 0.55, 3200); this.tone(120, 0.2, 'square', 0.18, -80); break;
      case 'bow': this.tone(500, 0.12, 'triangle', 0.12, -300); break;
      case 'swing': this.noise(0.12, 0.18, 900, 'bandpass'); break;
      case 'hit': this.noise(0.08, 0.3, 700); this.tone(110, 0.08, 'square', 0.1, -60); break;
      case 'crit': this.tone(880, 0.1, 'square', 0.1, 400); this.noise(0.1, 0.3, 1200); break;
      case 'hurt': this.tone(220, 0.25, 'sawtooth', 0.18, -150); break;
      case 'groan': this.tone(rnd(70, 110), 0.6, 'sawtooth', 0.05, -30); break;
      case 'die': this.tone(140, 0.5, 'sawtooth', 0.1, -100); this.noise(0.3, 0.2, 500); break;
      case 'boom': this.noise(0.9, 0.9, 600); this.tone(60, 0.7, 'sine', 0.5, -40); break;
      case 'pickup': this.tone(660, 0.07, 'square', 0.08); this.tone(990, 0.09, 'square', 0.08, 0, 0.06); break;
      case 'equip': this.tone(300, 0.06, 'triangle', 0.15); this.tone(450, 0.08, 'triangle', 0.12, 0, 0.05); break;
      case 'reload': this.tone(400, 0.04, 'square', 0.08); this.tone(250, 0.05, 'square', 0.08, 0, 0.12); break;
      case 'empty': this.tone(900, 0.03, 'square', 0.06); break;
      case 'open': this.noise(0.25, 0.15, 500); this.tone(200, 0.1, 'triangle', 0.08, 80); break;
      case 'heal': [523, 659, 784].forEach((f, i) => this.tone(f, 0.15, 'sine', 0.12, 0, i * 0.08)); break;
      case 'level': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'square', 0.08, 0, i * 0.1)); break;
      case 'spit': this.noise(0.2, 0.2, 800, 'bandpass'); this.tone(300, 0.15, 'sine', 0.08, -200); break;
      case 'roll': this.noise(0.15, 0.12, 400); break;
      case 'click': this.tone(700, 0.03, 'square', 0.05); break;
      case 'door': this.tone(120, 0.4, 'sawtooth', 0.12, 60); this.noise(0.4, 0.2, 300); break;
      case 'roar': this.tone(55, 1.2, 'sawtooth', 0.35, 30); this.noise(1.2, 0.35, 400); break;
      case 'slam': this.noise(0.6, 0.8, 300); this.tone(45, 0.5, 'sine', 0.6, -20); break;
      case 'locked': this.tone(150, 0.12, 'square', 0.1); this.tone(110, 0.15, 'square', 0.1, 0, 0.1); break;
      case 'fire': this.noise(0.6, 0.25, 1000, 'bandpass'); break;
    }
  },
  startMusic() {
    if (!this.ctx || this.musicOn) return; this.musicOn = true;
    const c = this.ctx; this.musicGain = c.createGain(); this.musicGain.gain.value = 0.06; this.musicGain.connect(this.master);
    const notes = [55, 65.4, 82.4, 61.7];
    notes.forEach((f, i) => {
      const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.05 + i * 0.03;
      const lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg);
      const g = c.createGain(); g.gain.value = 0.35; lg.connect(g.gain);
      const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 380;
      o.connect(flt); flt.connect(g); g.connect(this.musicGain); o.start(); lfo.start();
    });
  },
};

// ===== Sprites de brilho pré-desenhados (muito mais leve que criar gradientes a cada quadro) =====
const GLOW = {};
function glowSprite(rgb) {
  if (GLOW[rgb]) return GLOW[rgb];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.55, `rgba(${rgb},.45)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (GLOW[rgb] = c);
}
function drawGlow(c, x, y, r, rgb, a = 1) { if (a <= 0 || r <= 0) return; const o = c.globalAlpha; c.globalAlpha = o * Math.min(1, a); c.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2); c.globalAlpha = o; }
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}`; }
function buzz(p) { try { if (typeof SETTINGS !== 'undefined' && SETTINGS.vibe && Input.touchMode && navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
const EMOJI = {};
function emojiSprite(ch, size) {
  const k = ch + size; if (EMOJI[k]) return EMOJI[k];
  const c = document.createElement('canvas'); const S = Math.ceil(size * 1.4) * 2; c.width = c.height = S; const x = c.getContext('2d');
  x.font = `${size * 2}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, S / 2, S / 2 + size * 0.1);
  return (EMOJI[k] = c);
}
function drawEmoji(c, ch, x, y, size) { const s = emojiSprite(ch, size); const w = s.width / 2; c.drawImage(s, x - w / 2, y - w / 2, w, w); }
