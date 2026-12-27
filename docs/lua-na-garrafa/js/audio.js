'use strict';
// Som gerado por código: um baião com zabumba, triângulo, baixo e sanfona, mais os efeitos.
const Som = {
  ac: null, on: true, tema: -1, step: 0, next: 0,
  start() {
    if (!this.ac) {
      try {
        const A = window.AudioContext || window.webkitAudioContext; this.ac = new A();
        this.out = this.ac.createDynamicsCompressor(); this.out.connect(this.ac.destination);
        this.mus = this.ac.createGain(); this.mus.gain.value = 0.5; this.mus.connect(this.out); this.fx = this.ac.createGain(); this.fx.gain.value = 0.8; this.fx.connect(this.out);
        const n = this.ac.sampleRate, b = this.ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
        setInterval(() => this.tick(), 60);
      } catch { this.ac = null; return; }
    }
    if (this.on && this.ac.state !== 'running') this.ac.resume().catch(() => {});
  },
  setOn(v) { this.on = v; if (this.ac) (v ? this.ac.resume() : this.ac.suspend()).catch(() => {}); },
  sleep() { if (this.ac) this.ac.suspend().catch(() => {}); },
  tone(f, t, d, { type = 'sine', v = 0.2, to = 0, bus = this.fx, lp = 0, a = 0.005 } = {}) {
    const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let e = o; if (lp) { const q = this.ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); e = q; } e.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.03);
  },
  hiss(t, d, { v = 0.2, f = 3000, to = 0, q = 1, type = 'bandpass', bus = this.fx } = {}) {
    const s = this.ac.createBufferSource(), g = this.ac.createGain(), b = this.ac.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
  },
  // compasso de 16 passos; melodia em graus do modo nordestino (mixolídio com quarta aumentada)
  modo: [0, 2, 4, 6, 7, 9, 10],
  frases: [
    [4, -1, -1, 4, -1, 3, 4, -1, 6, -1, 4, -1, 3, -1, 2, -1, 0, -1, -1, 2, -1, 3, 4, -1, 2, -1, -1, -1, -1, -1, -1, -1],
    [7, -1, 6, 7, -1, 6, 4, -1, 5, -1, 4, -1, 3, -1, 4, -1, 2, -1, 3, 4, -1, 3, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1],
    [0, -1, 2, 4, -1, 4, 4, -1, 3, -1, 4, 6, -1, 4, 3, -1, 2, -1, 2, 3, -1, 2, 0, -1, -1, 1, 0, -1, -1, -1, -1, -1],
  ],
  cfg: [{ bpm: 104, k: 57 }, { bpm: 92, k: 55 }, { bpm: 126, k: 52 }, { bpm: 114, k: 59 }, { bpm: 132, k: 50 }, { bpm: 88, k: 57 }],
  nota(g, k) { return 440 * Math.pow(2, (k + this.modo[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7) - 69) / 12); },
  play(tema) { if (this.tema === tema) return; this.tema = tema; this.step = 0; if (this.ac) this.next = this.ac.currentTime + 0.08; },
  tick() {
    if (!this.ac || !this.on || this.tema < 0 || this.ac.state !== 'running') return;
    const c = this.cfg[this.tema], dt = 60 / c.bpm / 4, m = this.mus; if (this.next < this.ac.currentTime - 0.3) this.next = this.ac.currentTime + 0.05;
    while (this.next < this.ac.currentTime + 0.18) {
      const t = this.next, s = this.step % 16, bar = Math.floor(this.step / 16), full = bar >= 2 || this.tema === 5;
      if (s === 0 || s === 3 || s === 8 || s === 11) this.tone(s % 8 ? 105 : 88, t, 0.28, { to: 42, v: 0.55, bus: m });
      if (s === 6 || s === 14) this.hiss(t, 0.06, { v: 0.16, f: 1900, bus: m });
      const open = s % 4 === 2; this.tone(5200, t, open ? 0.16 : 0.035, { v: open ? 0.035 : 0.018, bus: m }); this.tone(7850, t, open ? 0.12 : 0.03, { v: 0.014, bus: m });
      const ch = [0, 0, 6, 0, 3, 0, 6, 0][bar % 8]; if (s === 0 || s === 3 || s === 8 || s === 11) this.tone(this.nota(ch + (s === 11 ? 4 : 0), c.k - 24), t, 0.3, { type: 'triangle', v: 0.32, bus: m });
      if (s % 4 === 2) for (const g of [0, 2, 4]) this.tone(this.nota(ch + g, c.k), t, 0.11, { type: 'sawtooth', v: 0.03, lp: 1600, bus: m });
      if (full) { const fr = this.frases[Math.floor(bar / 2) % 4 === 3 ? 2 : Math.floor(bar / 2) % 2], n = fr[(bar % 2) * 16 + s]; if (n >= 0) for (const e of [0.997, 1.004]) this.tone(this.nota(n, c.k + 12) * e, t, 0.26, { type: 'sawtooth', v: 0.05, lp: 2300, a: 0.02, bus: m }); }
      this.step++; this.next += dt;
    }
  },
  fxs: {
    pulo(t) { this.tone(190, t, 0.13, { to: 360, v: 0.16, type: 'triangle' }); this.hiss(t, 0.05, { v: 0.1, f: 900 }); },
    mola(t) { this.tone(180, t, 0.32, { to: 860, v: 0.26, type: 'triangle' }); },
    lume(t) { const n = [0, 2, 4, 7][this.k = ((this.k || 0) + 1) % 4]; this.tone(this.nota(n, 81), t, 0.14, { v: 0.1 }); },
    vento(t) { this.hiss(t, 0.65, { v: 0.5, f: 400, to: 2600, q: 2 }); this.tone(220, t, 0.5, { to: 700, v: 0.08, type: 'sawtooth', lp: 900 }); },
    dor(t) { this.tone(300, t, 0.3, { to: 80, v: 0.32, type: 'square', lp: 1100 }); this.hiss(t, 0.14, { v: 0.35, f: 700 }); },
    quebra(t) { this.hiss(t, 0.16, { v: 0.35, f: 1300, to: 400 }); },
    vidro(t) { for (let i = 0; i < 5; i++) this.tone(1500 + i * 530 + Math.random() * 300, t + i * 0.025, 0.25, { v: 0.09 }); this.hiss(t, 0.2, { v: 0.3, f: 6000 }); [0, 2, 4, 7].forEach((n, i) => this.tone(this.nota(n, 69), t + 0.12 + i * 0.07, 0.25, { type: 'triangle', v: 0.16 })); },
    canto(t) { [4, 6, 5, 3].forEach((n, i) => this.tone(this.nota(n, 67), t + i * 0.42, 0.6, { v: 0.12, a: 0.15 })); },
    casco(t) { for (let i = 0; i < 8; i++) this.tone(i % 2 ? 210 : 160, t + i * 0.13, 0.07, { to: 70, v: 0.3, type: 'square', lp: 700 }); },
    aviso(t) { this.tone(620, t, 0.12, { type: 'square', v: 0.07, lp: 1800 }); this.tone(620, t + 0.18, 0.12, { type: 'square', v: 0.07, lp: 1800 }); },
    cuca(t) { [330, 300, 340, 270, 220].forEach((f, i) => this.tone(f, t + i * 0.12, 0.13, { to: f * 0.7, type: 'sawtooth', v: 0.2, lp: 1300 })); },
    vitoria(t) { [0, 2, 4, 7, 6, 7, 9].forEach((n, i) => this.tone(this.nota(n, 69), t + i * 0.11, 0.3, { type: 'sawtooth', v: 0.1, lp: 2600 })); },
    fim(t) { [4, 3, 2, 0].forEach((n, i) => this.tone(this.nota(n, 57), t + i * 0.2, 0.4, { type: 'sawtooth', v: 0.14, lp: 1300 })); this.tone(900, t + 0.85, 0.08, { to: 300, v: 0.3 }); },
    toque(t) { this.tone(420, t, 0.06, { type: 'triangle', v: 0.14 }); },
  },
  fxp(n) { if (this.ac && this.on && this.ac.state === 'running') this.fxs[n].call(this, this.ac.currentTime + 0.001); },
};
