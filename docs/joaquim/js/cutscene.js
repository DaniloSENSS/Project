'use strict';
// ===== Cutscenes animadas =====
// Cada cena tem um cenário, atores (personagens e objetos) e uma lista de passos.
// Passos que bloqueiam: say (espera toque), wait, move/tween (a menos que par:true), fade, caption.

const csLine = (key, i, extra) => Object.assign({ a: 'say' }, STORY[key][i], extra || {});

const CUTSCENES = {
  intro: {
    bg: 'house',
    actors: {
      j: { look: 'joaquim', x: -90, dir: 1 },
      m: { look: 'marina', x: 70, dir: -1 },
      radio: { prop: 'radio', x: 150, y: -78, scale: 1 },
    },
    steps: [
      { a: 'wait', dur: 0.6 },
      csLine('intro', 0), csLine('intro', 1),
      { a: 'move', id: 'm', x: 20, dur: 0.8 },
      csLine('intro', 2),
      { a: 'move', id: 'j', x: -50, dur: 0.6 },
      csLine('intro', 3),
      { a: 'face', id: 'm', dir: 1 }, { a: 'move', id: 'm', x: 340, dur: 2.2 },
      { a: 'sfx', n: 'door' }, { a: 'set', id: 'm', alpha: 0 },
      { a: 'fade', to: 1, dur: 0.7 }, { a: 'wait', dur: 0.4 }, { a: 'fade', to: 0, dur: 0.7 },
      { a: 'set', id: 'radio', blink: 1 }, { a: 'sfx', n: 'click' }, csLine('intro', 4),
      { a: 'move', id: 'j', x: 105, dur: 0.9 },
      { a: 'shake', p: 6 }, { a: 'flash', color: '#ff2030', dur: 0.4 }, { a: 'sfx', n: 'hurt' },
      csLine('intro', 5),
      { a: 'shake', p: 10 }, { a: 'sfx', n: 'equip' }, { a: 'set', id: 'j', weapon: 'bat', aim: -0.6, dir: 1 },
      csLine('intro', 6),
      { a: 'move', id: 'j', x: 360, dur: 0.9 },
      { a: 'cut', bg: 'street' },
      { a: 'add', id: 'sup', look: 'supremo', x: -40, scale: 4.4, dir: 1, bg: 'street' },
      { a: 'add', id: 'mc', look: 'marina', x: -30, y: -150, scale: 2.2, dir: 1, roll: -1.35, bg: 'street' },
      { a: 'move', id: 'sup', x: 420, dur: 7, par: true }, { a: 'move', id: 'mc', x: 430, dur: 7, par: true, keepPose: true },
      { a: 'sfx', n: 'roar' }, { a: 'shake', p: 8 },
      csLine('intro', 7),
      csLine('intro', 8),
      { a: 'fade', to: 1, dur: 0.8 },
    ],
  },
  ch1: {
    bg: 'street',
    actors: {
      j: { look: 'joaquim', x: -340, dir: 1, weapon: 'auto' },
      scarf: { prop: 'scarf', x: 40, y: -2 },
      v: { look: 'valter', x: 0, dir: 1, bg: 'lab' },
    },
    steps: [
      { a: 'move', id: 'j', x: 0, dur: 2 },
      { a: 'set', id: 'j', roll: 0.35 }, { a: 'wait', dur: 0.4 }, { a: 'set', id: 'scarf', alpha: 0 }, { a: 'sfx', n: 'pickup' }, { a: 'set', id: 'j', roll: 0 },
      csLine('ch1', 0),
      { a: 'cut', bg: 'lab' },
      csLine('ch1', 1, { who: 'valter', name: 'Dr. Válter (rádio)' }),
      { a: 'cut', bg: 'street' },
      csLine('ch1', 2),
      { a: 'cut', bg: 'lab' },
      { a: 'move', id: 'v', x: 40, dur: 0.6 },
      csLine('ch1', 3, { who: 'valter', name: 'Dr. Válter (rádio)' }),
      { a: 'cut', bg: 'street' },
      { a: 'move', id: 'j', x: 360, dur: 1.6 },
      { a: 'fade', to: 1, dur: 0.6 },
    ],
  },
  ch2: {
    bg: 'hospital',
    actors: {
      j: { look: 'joaquim', x: -330, dir: 1, weapon: 'auto' },
      z1: { look: 'zombie', x: 110, y: 6, roll: 1.5, alpha: 0.9 },
      z2: { look: 'zombie', x: 210, y: 10, roll: -1.5, alpha: 0.9 },
      v: { look: 'valter', x: -40, dir: 1, bg: 'lab' },
    },
    steps: [
      { a: 'move', id: 'j', x: -20, dur: 2 },
      { a: 'cut', bg: 'lab' },
      csLine('ch2', 0, { who: 'valter', name: 'Dr. Válter (rádio)' }),
      { a: 'cut', bg: 'hospital' },
      { a: 'shake', p: 6 }, csLine('ch2', 1),
      { a: 'cut', bg: 'lab' },
      { a: 'face', id: 'v', dir: -1 }, { a: 'move', id: 'v', x: -80, dur: 0.8 }, { a: 'face', id: 'v', dir: 1 },
      csLine('ch2', 2, { who: 'valter', name: 'Dr. Válter (rádio)' }),
      { a: 'cut', bg: 'hospital' },
      csLine('ch2', 3),
      { a: 'cut', bg: 'lab' },
      csLine('ch2', 4, { who: 'valter', name: 'Dr. Válter (rádio)' }),
      { a: 'cut', bg: 'hospital' },
      { a: 'move', id: 'j', x: 360, dur: 1.8 },
      { a: 'fade', to: 1, dur: 0.6 },
    ],
  },
  ch3: {
    bg: 'city',
    actors: {
      j: { look: 'joaquim', x: -320, dir: 1, weapon: 'auto' },
      face: { look: 'supremo', x: 0, y: 260, scale: 9, alpha: 0, dir: -1, ghost: true },
      m: { look: 'marina', x: 0, dir: 1, bg: 'nest' },
      cage: { prop: 'cage', x: 0, y: 1, bg: 'nest' },
    },
    steps: [
      { a: 'move', id: 'j', x: -60, dur: 1.8 },
      { a: 'tint', color: '120,0,20', to: 0.45, dur: 0.8 },
      { a: 'tween', id: 'face', to: { alpha: 0.55, y: 150 }, dur: 1.2, par: true },
      { a: 'sfx', n: 'roar' }, { a: 'shake', p: 10 },
      csLine('ch3', 0),
      { a: 'set', id: 'j', roll: -0.15, weapon: 'none' }, csLine('ch3', 1),
      { a: 'tween', id: 'face', to: { alpha: 0, y: 260 }, dur: 0.8, par: true }, { a: 'tint', color: '120,0,20', to: 0, dur: 0.8 },
      { a: 'cut', bg: 'nest' },
      csLine('ch3', 2),
      { a: 'cut', bg: 'city' },
      { a: 'set', id: 'j', roll: 0, weapon: 'auto' },
      csLine('ch3', 3),
      { a: 'move', id: 'j', x: 360, dur: 1.6 },
      { a: 'fade', to: 1, dur: 0.6 },
    ],
  },
  arena: {
    bg: 'nest',
    actors: {
      j: { look: 'joaquim', x: -340, dir: 1, weapon: 'auto' },
      m: { look: 'marina', x: 170, dir: -1 },
      cage: { prop: 'cage', x: 170, y: 1 },
      sup: { look: 'supremo', x: 40, y: 260, scale: 4.6, dir: -1, alpha: 0 },
    },
    steps: [
      { a: 'move', id: 'j', x: -130, dur: 1.8 },
      { a: 'tween', id: 'm', to: { y: -18 }, dur: 0.15 }, { a: 'tween', id: 'm', to: { y: 0 }, dur: 0.15 },
      csLine('arena', 0),
      csLine('arena', 1),
      { a: 'sfx', n: 'roar' }, { a: 'shake', p: 16 }, { a: 'set', id: 'sup', alpha: 1 },
      { a: 'tween', id: 'sup', to: { y: 0 }, dur: 1.2 },
      { a: 'flash', color: '#b03070', dur: 0.4 },
      csLine('arena', 2),
      { a: 'set', id: 'j', aim: -0.4 }, csLine('arena', 3),
      csLine('arena', 4),
    ],
  },
  victory: {
    bg: 'nest',
    actors: {
      j: { look: 'joaquim', x: -170, dir: 1, weapon: 'auto' },
      sup: { look: 'supremo', x: 40, scale: 4.6, dir: -1, flashing: true },
      m: { look: 'marina', x: 210, dir: -1 },
      cage: { prop: 'cage', x: 210, y: 1 },
    },
    steps: [
      { a: 'shake', p: 8 },
      csLine('victory', 0),
      { a: 'sfx', n: 'roar' }, { a: 'set', id: 'sup', flashing: false },
      { a: 'tween', id: 'sup', to: { roll: 1.5, y: 14 }, dur: 1.1 },
      { a: 'sfx', n: 'slam' }, { a: 'shake', p: 22 }, { a: 'flash', color: '#ffffff', dur: 0.5 },
      { a: 'tween', id: 'sup', to: { alpha: 0.35 }, dur: 1 },
      csLine('victory', 1),
      csLine('victory', 2),
    ],
  },
  ending: {
    bg: 'nest',
    actors: {
      j: { look: 'joaquim', x: -80, dir: 1, weapon: 'none', all: true },
      m: { look: 'marina', x: 120, dir: -1, all: true },
      cage: { prop: 'cage', x: 120, y: 1 },
      heart: { prop: 'heart', x: 6, y: -170, alpha: 0 },
    },
    steps: [
      { a: 'sfx', n: 'door' }, { a: 'tween', id: 'cage', to: { lift: 1 }, dur: 0.9 },
      { a: 'move', id: 'm', x: -26, dur: 0.9 },
      { a: 'tween', id: 'heart', to: { alpha: 1, y: -200 }, dur: 0.8 },
      csLine('ending', 0),
      csLine('ending', 1),
      { a: 'fade', to: 1, dur: 0.8 }, { a: 'cut', bg: 'sunrise', instant: true }, { a: 'set', id: 'heart', alpha: 0 },
      { a: 'set', id: 'j', x: -250 }, { a: 'set', id: 'm', x: -200, dir: 1 },
      { a: 'fade', to: 0, dur: 1 },
      { a: 'move', id: 'j', x: -40, dur: 3, par: true }, { a: 'move', id: 'm', x: 10, dur: 3 },
      { a: 'face', id: 'm', dir: -1 },
      csLine('ending', 2),
      csLine('ending', 3),
      { a: 'tween', id: 'heart', to: { alpha: 1, y: -190 }, dur: 0.8, par: true }, { a: 'set', id: 'heart', x: -14 },
      csLine('ending', 4),
      { a: 'fade', to: 1, dur: 1.2 },
    ],
  },
};

function resolveLook(name) {
  if (name === 'joaquim') return buildLook(BASE_LOOK.joaquim, G.player ? G.player.eq : {});
  if (name === 'marina') return buildLook(BASE_LOOK.marina, G.marina || {});
  if (name === 'valter') return buildLook(BASE_LOOK.valter, {});
  if (name === 'supremo') return zombieLook('supremo', 'arena');
  return zombieLook('comum', 'hospital');
}
function playerWeaponLook() { if (!G.player) return 'bat'; const w = activeWeapon(); return ITEMS[w.id].look; }

const CS = {
  active: false,
  start(key, onEnd) {
    const sc = CUTSCENES[key];
    this.key = key; this.steps = sc.steps; this.i = 0; this.bg = sc.bg; this.t = 0; this.onEnd = onEnd;
    this.actors = {}; for (const id in sc.actors) { const o = Object.assign({}, sc.actors[id]); if (!o.bg && !o.all) o.bg = sc.bg; this.addActor(id, o); }
    this.tweens = []; this.waitT = 0; this.waitingTap = false; this.blockTween = null;
    this.fade = 1; this.fadeTo = 0; this.fadeDur = 0.6; this.fadeBlock = false;
    this.flash = 0; this.flashColor = '#fff'; this.flashMax = 1; this.shake = 0;
    this.tint = 0; this.tintColor = '0,0,0'; this.tintTo = 0; this.tintSp = 0;
    this.caption = null; this.cutFlash = 0; this.speaker = null;
    this.active = true; this.run();
  },
  addActor(id, o) {
    const a = Object.assign({ x: 0, y: 0, dir: 1, scale: 3, walk: 0, moving: false, alpha: 1, roll: 0, weapon: 'none', aim: 0, lift: 0 }, o);
    if (a.look) a.lookObj = resolveLook(a.look);
    if (a.weapon === 'auto') a.weapon = playerWeaponLook();
    this.actors[id] = a; return a;
  },
  stop() { this.active = false; this.tweens = []; },
  finish() { this.active = false; const f = this.onEnd; this.onEnd = null; if (f) f(); },
  run() {
    while (this.active && this.i < this.steps.length) { const s = this.steps[this.i++]; if (this.exec(s)) return; }
    if (this.active && !this.tweens.length && this.fade === this.fadeTo) this.finish();
    else if (this.active) { this.waitT = 0.01; this.endPending = true; }
  },
  exec(s) {
    const A = this.actors[s.id];
    switch (s.a) {
      case 'say': this.speaker = s.who; this.waitingTap = true; UI.csSay(s); return true;
      case 'wait': this.waitT = s.dur; return true;
      case 'caption': this.caption = { text: s.text, t: 0, dur: s.dur }; this.waitT = s.dur; return true;
      case 'sfx': Sfx.play(s.n); return false;
      case 'shake': this.shake = Math.max(this.shake, s.p); buzz(Math.min(120, s.p * 6)); return false;
      case 'flash': this.flash = this.flashMax = s.dur; this.flashColor = s.color; return false;
      case 'face': if (A) A.dir = s.dir; return false;
      case 'set': if (A) { const o = Object.assign({}, s); delete o.a; delete o.id; if (o.weapon === 'auto') o.weapon = playerWeaponLook(); Object.assign(A, o); } return false;
      case 'add': { const o = Object.assign({}, s); delete o.a; const id = o.id; delete o.id; this.addActor(id, o); return false; }
      case 'cut': this.bg = s.bg; if (!s.instant) { this.cutFlash = 0.25; Sfx.play('swing'); } return false;
      case 'tint': this.tintColor = s.color; this.tintTo = s.to; this.tintSp = Math.abs(s.to - this.tint) / (s.dur || 0.5); return false;
      case 'fade': this.fadeTo = s.to; this.fadeDur = s.dur; this.fadeBlock = true; return true;
      case 'move': case 'tween': {
        if (!A) return false;
        const to = s.a === 'move' ? { x: s.x } : s.to; const from = {}; for (const k in to) from[k] = A[k];
        const tw = { A, from, to, t: 0, dur: s.dur, walk: s.a === 'move' && !s.keepPose };
        if (tw.walk) A.dir = to.x >= A.x ? 1 : -1;
        this.tweens.push(tw); if (!s.par) { this.blockTween = tw; return true; } return false;
      }
    }
    return false;
  },
  tap() {
    if (!this.active) return;
    if (this.waitingTap) { this.waitingTap = false; UI.csHide(); this.run(); return; }
    // toque durante a ação: adianta
    for (const tw of this.tweens) tw.t = tw.dur;
    this.updateTweens(0); this.waitT = 0; if (this.caption) this.caption = null;
    if (this.fadeBlock) { this.fade = this.fadeTo; this.fadeBlock = false; }
    this.blockTween = null; if (!this.waitingTap) this.run();
  },
  updateTweens(dt) {
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.dur); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      for (const key in tw.to) tw.A[key] = lerp(tw.from[key], tw.to[key], tw.walk ? k : e);
      if (tw.walk) { tw.A.moving = k < 1; tw.A.walk += dt * 12; }
      if (k >= 1) { if (tw.walk) tw.A.moving = false; this.tweens.splice(i, 1); if (this.blockTween === tw) { this.blockTween = null; this.run(); } }
    }
  },
  update(dt) {
    if (!this.active) return;
    this.t += dt;
    this.updateTweens(dt);
    if (this.fade !== this.fadeTo) { const sp = dt / Math.max(0.01, this.fadeDur); this.fade = this.fadeTo > this.fade ? Math.min(this.fadeTo, this.fade + sp) : Math.max(this.fadeTo, this.fade - sp); if (this.fade === this.fadeTo && this.fadeBlock) { this.fadeBlock = false; this.run(); } }
    if (this.tint !== this.tintTo) { const sp = this.tintSp * dt; this.tint = this.tintTo > this.tint ? Math.min(this.tintTo, this.tint + sp) : Math.max(this.tintTo, this.tint - sp); }
    if (this.caption) this.caption.t += dt;
    if (this.waitT > 0) { this.waitT -= dt; if (this.waitT <= 0) { this.caption = null; if (this.endPending) { this.endPending = false; this.run(); } else this.run(); } }
    this.flash = Math.max(0, this.flash - dt); this.cutFlash = Math.max(0, this.cutFlash - dt); this.shake = Math.max(0, this.shake - dt * 25);
  },

  // ----- desenho -----
  render() {
    const c = ctx; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH);
    const db = document.getElementById('dbox'); const reserve = (db && db.offsetHeight ? db.offsetHeight : 130) + 28;
    const AH = Math.max(160, VH - reserve);
    const S = Math.min(AH / 430, VW / 540);
    const groundY = Math.min(VH - reserve, AH * 0.5 + 215 * S);
    const sh = this.shake ? rnd(-this.shake, this.shake) : 0;
    const HW = VW / 2 / S, top = -groundY / S, bot = (VH - groundY) / S;
    c.save(); c.translate(VW / 2 + sh, groundY + (this.shake ? rnd(-this.shake, this.shake) * 0.5 : 0)); c.scale(S, S);
    CS_BG[this.bg](c, HW, top, bot, this.t);
    const list = Object.values(this.actors).filter(a => !a.bg || a.bg === this.bg).sort((a, b) => (a.ghost ? -1 : 0) - (b.ghost ? -1 : 0) || a.y - b.y);
    for (const a of list) this.drawActor(c, a);
    c.restore();
    // sobreposições
    if (this.tint > 0) { c.fillStyle = `rgba(${this.tintColor},${this.tint * (0.85 + Math.sin(this.t * 4) * 0.15)})`; c.fillRect(0, 0, VW, VH); }
    const bar = Math.round(VH * 0.055); c.fillStyle = '#000'; c.fillRect(0, 0, VW, bar);
    if (this.caption) {
      const k = this.caption.t / this.caption.dur; const a = k < 0.2 ? k / 0.2 : k > 0.8 ? (1 - k) / 0.2 : 1;
      c.globalAlpha = clamp(a, 0, 1); c.textAlign = 'center'; c.font = `${Math.round(Math.min(56, VW / 12))}px Creepster, Rubik, sans-serif`;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, AH * 0.42 - 50, VW, 76);
      c.fillStyle = '#e8e6df'; c.fillText(this.caption.text, VW / 2, AH * 0.42 + 6); c.globalAlpha = 1;
    }
    if (this.fade > 0) { c.fillStyle = `rgba(0,0,0,${this.fade})`; c.fillRect(0, 0, VW, VH); }
    if (this.cutFlash > 0) { c.fillStyle = `rgba(0,0,0,${this.cutFlash * 3})`; c.fillRect(0, 0, VW, VH); }
    if (this.flash > 0) { c.globalAlpha = this.flash / this.flashMax * 0.6; c.fillStyle = this.flashColor; c.fillRect(0, 0, VW, VH); c.globalAlpha = 1; }
  },
  drawActor(c, a) {
    if (a.alpha <= 0) return;
    if (a.prop) return drawCsProp(c, a, this.t);
    const talking = this.waitingTap && this.speaker && a.look === this.speaker && !a.ghost;
    const bob = talking ? Math.abs(Math.sin(this.t * 9)) * 2.5 : 0;
    if (a.look === 'supremo' && !a.ghost) drawGlow(c, a.x, a.y - 40 * a.scale / 2.6, 120 * a.scale / 2.6, '160,40,120', 0.45 * a.alpha);
    drawHuman(c, a.x, a.y - bob, a.lookObj, { scale: a.scale, dir: a.dir, walk: a.walk, moving: a.moving, t: this.t, weapon: a.weapon, aim: a.dir > 0 ? a.aim : Math.PI - a.aim, alpha: a.alpha, roll: a.roll, zombieArms: a.look === 'zombie' || a.look === 'supremo', flash: a.flashing ? (Math.sin(this.t * 25) > 0 ? 0.8 : 0) : 0 });
  },
};

// ----- objetos de cena -----
function drawCsProp(c, a, t) {
  c.save(); c.translate(a.x, a.y); c.globalAlpha = a.alpha;
  if (a.prop === 'radio') {
    c.fillStyle = '#2a2a2a'; rr(c, -18, -22, 36, 22, 3); c.fill(); c.fillStyle = '#111'; c.fillRect(-14, -18, 16, 14);
    c.fillStyle = '#555'; c.fillRect(10, -40, 2, 18);
    const on = a.blink && Math.sin(t * 14) > 0; circle(c, 9, -12, 3, on ? '#ff3030' : '#3a1a1a'); if (on) drawGlow(c, 9, -12, 26, '255,40,40', 0.7);
  } else if (a.prop === 'scarf') {
    c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-4, -8, 6, -2); c.quadraticCurveTo(14, 2, 18, -4); c.lineTo(20, 2); c.quadraticCurveTo(4, 8, -14, 3); c.fill();
    drawGlow(c, 0, -2, 30, '255,200,120', 0.35 + Math.sin(t * 4) * 0.15);
  } else if (a.prop === 'cage') {
    const lift = (a.lift || 0) * 150;
    c.fillStyle = '#3a3a42'; c.fillRect(-48, -3, 96, 6);
    c.translate(0, -lift);
    c.strokeStyle = '#7a7a84'; c.lineWidth = 4;
    for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(-44 + i * 11, -150); c.lineTo(-44 + i * 11, -2); c.stroke(); }
    c.fillStyle = '#4a4a52'; c.fillRect(-50, -158, 100, 10); c.fillRect(-50, -80, 100, 5);
    c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -158); c.lineTo(0, -460); c.stroke();
  } else if (a.prop === 'heart') {
    const s = 1 + Math.sin(t * 5) * 0.08; c.scale(s, s); c.fillStyle = '#ff4a6a';
    c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-26, -10, -12, -30, 0, -16); c.bezierCurveTo(12, -30, 26, -10, 0, 8); c.fill();
    drawGlow(c, 0, -8, 40, '255,80,120', 0.5);
  }
  c.restore();
}

// ----- cenários (coordenadas de palco: chão em y=0, céu para cima) -----
function skyGrad(c, top, stops) { const g = c.createLinearGradient(0, top, 0, 0); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
const CS_BG = {
  house(c, HW, top, bot, t) {
    c.fillStyle = '#3a2c28'; c.fillRect(-HW, top, HW * 2, -top);
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let x = -HW - (-HW % 40); x < HW; x += 40) c.fillRect(x, top, 2, -top);
    c.fillStyle = '#2a1e18'; c.fillRect(-HW, -14, HW * 2, 14);
    c.fillStyle = '#4a3526'; c.fillRect(-HW, 0, HW * 2, bot);
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = -HW; x < HW; x += 60) c.fillRect(x, 0, 2, bot);
    // janela com lua
    c.fillStyle = '#0d1630'; c.fillRect(-230, -300, 130, 120); circle(c, -140, -268, 18, '#e8dcc8');
    c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 20; i++) c.fillRect(-230 + ((i * 37 + t * 40) % 130), -300 + ((i * 53 + t * 140) % 120), 1, 8);
    c.strokeStyle = '#6a4a36'; c.lineWidth = 6; c.strokeRect(-230, -300, 130, 120); c.beginPath(); c.moveTo(-165, -300); c.lineTo(-165, -180); c.moveTo(-230, -240); c.lineTo(-100, -240); c.stroke();
    // quadro, mesa e porta
    c.fillStyle = '#6a4a36'; c.fillRect(-20, -290, 70, 54); c.fillStyle = '#8fa8c8'; c.fillRect(-14, -284, 58, 42); circle(c, 4, -266, 6, '#e2b48c'); circle(c, 24, -266, 6, '#c68c62');
    c.fillStyle = '#5a3a26'; c.fillRect(100, -80, 110, 10); c.fillRect(108, -70, 8, 70); c.fillRect(194, -70, 8, 70);
    c.fillStyle = '#2a1c12'; c.fillRect(240, -210, 90, 210); c.fillStyle = '#4a3020'; c.fillRect(248, -202, 74, 202); circle(c, 312, -100, 4, '#d4a017');
    drawGlow(c, 160, -200, 230, '255,190,110', 0.28 + Math.sin(t * 7) * 0.02);
  },
  street(c, HW, top, bot, t) {
    c.fillStyle = skyGrad(c, top, ['#05070f', '#141a33', '#2a1a2a']); c.fillRect(-HW, top, HW * 2, -top);
    circle(c, -HW * 0.55, top * 0.75, 30, '#e8dcc8'); drawGlow(c, -HW * 0.55, top * 0.75, 110, '255,220,200', 0.25);
    const r = mulberry32(3); c.fillStyle = '#0a0b12';
    for (let x = -HW; x < HW; x += 50 + r() * 40) { const h = 120 + r() * 200; c.fillRect(x, -h, 44 + r() * 30, h); }
    for (let i = 0; i < 30; i++) { if (r() < 0.5) continue; c.fillStyle = `rgba(255,190,90,${0.15 + 0.15 * Math.sin(t + i)})`; c.fillRect(-HW + r() * HW * 2, -40 - r() * 260, 5, 7); }
    c.fillStyle = '#26282c'; c.fillRect(-HW, 0, HW * 2, bot); c.fillStyle = 'rgba(220,200,90,.4)'; for (let x = -HW; x < HW; x += 80) c.fillRect(x, 36, 40, 5);
    c.fillStyle = '#1a1b1f'; c.fillRect(-180, -230, 6, 230); c.fillRect(-180, -230, 40, 5); drawGlow(c, -142, -224, 140, '255,210,140', 0.35 + (Math.sin(t * 13) > 0.92 ? -0.2 : 0));
    c.fillStyle = 'rgba(160,170,200,.07)'; c.fillRect(-HW, -60, HW * 2, 60);
  },
  city(c, HW, top, bot, t) {
    CS_BG.street(c, HW, top, bot, t);
    for (let i = 0; i < 5; i++) drawGlow(c, -HW + ((i * 211) % (HW * 2)), -20 - (i % 3) * 30, 110, '255,120,40', 0.35 + Math.sin(t * 6 + i) * 0.08);
    c.fillStyle = '#3a2a22'; c.beginPath(); c.moveTo(150, 0); c.lineTo(190, -40); c.lineTo(260, -30); c.lineTo(300, 0); c.fill();
  },
  hospital(c, HW, top, bot, t) {
    c.fillStyle = '#9aa7ad'; c.fillRect(-HW, top, HW * 2, -top); c.fillStyle = '#5aa0a0'; c.fillRect(-HW, -90, HW * 2, 14);
    c.fillStyle = '#7f8b91'; c.fillRect(-HW, 0, HW * 2, bot); c.strokeStyle = 'rgba(0,0,0,.12)'; for (let x = -HW; x < HW; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, bot); c.stroke(); }
    c.fillStyle = '#6a7a80'; c.fillRect(-60, -230, 100, 230); c.fillStyle = '#c0392b'; c.font = 'bold 22px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText('UTI', -10, -244);
    c.fillStyle = 'rgba(120,0,0,.5)'; c.beginPath(); c.arc(130, 4, 30, 0, TAU); c.fill(); c.fillRect(150, -150, 6, 60);
    const fl = Math.sin(t * 17) > 0.6 ? 0.1 : 0.4; for (const x of [-200, 80]) { c.fillStyle = '#ddd'; c.fillRect(x - 40, top + 30, 80, 6); drawGlow(c, x, top + 40, 180, '230,255,255', fl); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-HW, top, HW * 2, -top);
  },
  lab(c, HW, top, bot, t) {
    c.fillStyle = '#16232a'; c.fillRect(-HW, top, HW * 2, -top); c.fillStyle = '#1f2b2c'; c.fillRect(-HW, 0, HW * 2, bot);
    c.fillStyle = (Math.floor(t * 2) % 2) ? '#d4a017' : '#222'; c.fillRect(-HW, -8, HW * 2, 6);
    for (const x of [-200, 170]) {
      c.fillStyle = '#2a3a3a'; c.fillRect(x - 40, -260, 80, 260); c.fillStyle = 'rgba(127,220,74,.45)'; c.fillRect(x - 32, -250, 64, 230);
      c.fillStyle = 'rgba(20,40,20,.8)'; circle(c, x, -170, 14, 'rgba(20,40,20,.8)'); c.fillRect(x - 10, -158, 20, 50);
      for (let i = 0; i < 4; i++) circle(c, x - 20 + i * 12, -40 - ((t * 60 + i * 50) % 200), 3, 'rgba(220,255,200,.6)');
      drawGlow(c, x, -140, 150, '127,220,74', 0.3);
    }
    c.fillStyle = '#0a1418'; c.fillRect(-80, -210, 160, 90); c.fillStyle = '#3aff9a'; for (let i = 0; i < 6; i++) c.fillRect(-70, -200 + i * 13, 40 + ((i * 37 + t * 50) % 90), 4);
  },
  nest(c, HW, top, bot, t) {
    c.fillStyle = skyGrad(c, top, ['#120208', '#2a0a18', '#3e1a2c']); c.fillRect(-HW, top, HW * 2, -top);
    c.strokeStyle = 'rgba(176,48,112,.35)'; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) { c.beginPath(); const x = -HW + i * HW / 3.5; c.moveTo(x, top); c.bezierCurveTo(x + 40, top * 0.6, x - 40, top * 0.3, x + 20 * Math.sin(t + i), 0); c.stroke(); }
    c.fillStyle = '#2a1520'; c.fillRect(-HW, 0, HW * 2, bot);
    for (let i = 0; i < 6; i++) drawGlow(c, -HW + i * HW / 2.5, -30, 90, '176,48,112', 0.25 + Math.sin(t * 2 + i) * 0.1);
  },
  sunrise(c, HW, top, bot, t) {
    c.fillStyle = skyGrad(c, top, ['#2a3a6a', '#e8826a', '#ffd08a']); c.fillRect(-HW, top, HW * 2, -top);
    const sy = -60 - Math.min(80, t * 6); drawGlow(c, 0, sy, 260, '255,230,180', 0.9); circle(c, 0, sy, 46, '#fff2cf');
    const r = mulberry32(7); c.fillStyle = '#1a1420'; for (let x = -HW; x < HW; x += 40 + r() * 30) { const h = 40 + r() * 140; c.fillRect(x, -h, 30 + r() * 30, h); }
    c.fillStyle = '#2a1e1e'; c.fillRect(-HW, 0, HW * 2, bot);
  },
};
