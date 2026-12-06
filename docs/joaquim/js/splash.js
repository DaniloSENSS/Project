'use strict';
// ===== Animação de abertura (toca ao abrir o jogo, antes do menu) =====
const SPLASH_END = 8.6;
const Splash = {
  active: false,
  start(onEnd) {
    this.t = 0; this.onEnd = onEnd; this.active = true; this.hands = []; this.rain = []; this.dirt = []; this.zs = []; this.shake = 0; this.flash = 0; this.flashC = '255,255,255'; this.done = false;
    this.jLook = buildLook(BASE_LOOK.joaquim, {}); this.sLook = zombieLook('supremo', 'arena');
    const r = mulberry32(9);
    for (let i = 0; i < 7; i++) this.hands.push({ fx: 0.08 + r() * 0.84, at: 2.2 + i * 0.32 + r() * 0.2, k: 0.7 + r() * 0.5, sk: pick(ZSKINS), lean: rnd(-0.3, 0.3) });
    for (let i = 0; i < 4; i++) { const type = pick(['comum', 'comum', 'brutamontes', 'corredor']); this.zs.push({ fx: -0.1 - i * 0.12, y: 0.765 - r() * 0.02, sp: 0.03 + r() * 0.02, L: zombieLook(type, 'bairro'), w: r() * 6 }); }
    UI.hideAll(); G.state = 'splash'; UI.updateTouch();
  },
  skip() { if (!this.active) return; if (this.t < SPLASH_END - 0.9) this.t = SPLASH_END - 0.9; },
  finish() { if (this.done) return; this.done = true; this.active = false; const f = this.onEnd; this.onEnd = null; if (f) f(); },
  ev(at) { return this.t >= at && this.t - this._dt < at; },
  update(dt) {
    this._dt = dt; this.t += dt; const t = this.t;
    if (this.ev(1.6)) { this.flash = 0.35; this.flashC = '230,235,255'; this.shake = 4; Sfx.play('boom'); }
    if (this.ev(4.6)) { this.shake = 10; Sfx.play('roar'); buzz(80); }
    if (this.ev(6.25)) { this.flash = 0.3; this.flashC = '255,40,50'; this.shake = 16; Sfx.play('slam'); buzz(120); }
    for (const h of this.hands) if (this.ev(h.at)) { this.shake = Math.max(this.shake, 3); for (let i = 0; i < 8; i++) this.dirt.push({ x: h.fx * VW, y: VH * (VH > VW ? 0.7 : 0.78), vx: rnd(-90, 90), vy: rnd(-220, -80), l: 0.8 }); }
    for (let i = this.dirt.length - 1; i >= 0; i--) { const d = this.dirt[i]; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 500 * dt; d.l -= dt; if (d.l <= 0) this.dirt.splice(i, 1); }
    for (const z of this.zs) { z.fx += z.sp * dt; z.w += dt * 3; }
    this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt * 22);
    if (t >= SPLASH_END) this.finish();
  },
  render() {
    const c = ctx, t = this.t; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH);
    const S = Math.min(VW / 560, VH / 560) * 1.1, gy = VH * (VH > VW ? 0.7 : 0.78);
    const sx = this.shake ? rnd(-this.shake, this.shake) : 0, sy = this.shake ? rnd(-this.shake, this.shake) : 0;
    c.save(); c.translate(sx, sy);
    if (t < 1.6) {
      // texto de abertura com batimento
      const beat = Math.max(Math.sin(t * 7.5), 0) ** 6;
      const vg = c.createRadialGradient(VW / 2, VH / 2, 0, VW / 2, VH / 2, VH); vg.addColorStop(0, `rgba(120,0,10,${0.18 * beat})`); vg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
      const a = clamp(Math.min(t / 0.4, (1.6 - t) / 0.35), 0, 1);
      c.globalAlpha = a; c.textAlign = 'center'; c.fillStyle = '#cfc9b8';
      c.font = `italic ${Math.round(clamp(VW / 26, 15, 26))}px Rubik, sans-serif`; c.fillText('Vale Cinzento · Dia 47 depois do Surto', VW / 2, VH / 2);
      c.globalAlpha = 1;
    } else {
      // céu (fica vermelho quando o Supremo aparece)
      const red = clamp((t - 4.3) / 0.8, 0, 1);
      const g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, red ? `rgb(${11 + 30 * red},${13 - 8 * red},${24 - 14 * red})` : '#0b0d18'); g.addColorStop(1, `rgb(${26 + 40 * red},10,16)`); c.fillStyle = g; c.fillRect(0, 0, VW, gy);
      circle(c, VW * 0.8, VH * 0.18, 34 * S, red ? `rgb(${232},${216 - 120 * red},${200 - 130 * red})` : '#e8d8c8'); drawGlow(c, VW * 0.8, VH * 0.18, 120 * S, red ? '255,80,80' : '255,220,200', 0.3);
      // Supremo no céu
      if (t > 4.2) {
        const k = clamp((t - 4.2) / 1.2, 0, 1), sc = Math.min(7.5 * S, gy / 52);
        drawHumanFaded(c, VW * 0.5, gy + 6 * sc - k * 4 * sc, this.sLook, { scale: sc, dir: 1, t, armsDown: true, alpha: 0.22 * k });
        const ey = gy + 6 * sc - k * 4 * sc - 30 * sc, open = clamp((t - 4.5) / 0.25, 0, 1);
        for (const ex of [-4.2, 3.2]) { drawGlow(c, VW * 0.5 + ex * sc, ey, 60 * S, '255,30,40', 0.8 * open); c.fillStyle = `rgba(255,60,60,${open})`; c.fillRect(VW * 0.5 + ex * sc - 2.2 * sc, ey - 1 * sc * open, 4.4 * sc, 2 * sc * open); }
      }
      // prédios
      const r = mulberry32(42); c.fillStyle = '#07080d';
      for (let x = 0; x < VW; x += 60 + r() * 40) { const h = (80 + r() * 220) * S; c.fillRect(x, gy - h, 50 + r() * 40, h); }
      for (let i = 0; i < 40; i++) { if (r() < 0.5) continue; c.fillStyle = `rgba(255,190,90,${0.2 + 0.2 * Math.sin(t * 2 + i)})`; c.fillRect(r() * VW, gy - r() * 260 * S, 4, 6); }
      c.fillStyle = '#0a0a0e'; c.fillRect(0, gy, VW, VH - gy);
      // zumbis ao fundo
      for (const z of this.zs) drawHumanFaded(c, z.fx * VW, gy - (0.78 - z.y) * VH, z.L, { scale: 2 * S, dir: 1, walk: z.w, moving: true, t, zombieArms: true, alpha: 0.55 });
      // Joaquim chega e ergue o taco
      const jx = VW * lerp(-0.1, 0.5, clamp((t - 1.8) / 2.4, 0, 1)), walking = t > 1.8 && t < 4.2;
      const aim = t > 4.7 ? -0.9 : 0;
      drawGlow(c, jx, gy - 30 * S, 90 * S, '255,200,140', 0.18);
      drawHuman(c, jx, gy + 6 * S, this.jLook, { scale: 3.4 * S, dir: 1, walk: t * 11, moving: walking, t, weapon: 'bat', aim });
      // mãos saindo do chão
      for (const h of this.hands) {
        const k = clamp((t - h.at) / 0.35, 0, 1); if (!k) continue;
        const x = h.fx * VW; if (Math.abs(x - jx) < 40 * S) continue;
        const len = 46 * S * h.k * k * (1 + Math.sin(t * 3 + h.fx * 9) * 0.04);
        c.save(); c.translate(x, gy + 8 * S); c.rotate(h.lean + Math.sin(t * 2 + h.fx * 7) * 0.08);
        c.fillStyle = shade(h.sk, -25); c.fillRect(-5 * S, -len, 10 * S, len);
        c.fillStyle = h.sk; circle(c, 0, -len, 8 * S, h.sk);
        for (let f = 0; f < 4; f++) { c.save(); c.translate(-6 * S + f * 4 * S, -len - 4 * S); c.rotate(-0.3 + f * 0.2 + Math.sin(t * 6 + f) * 0.15); c.fillRect(-1.4 * S, -9 * S, 2.8 * S, 9 * S); c.restore(); }
        c.restore();
        c.fillStyle = '#16120e'; c.beginPath(); c.ellipse(x, gy + 8 * S, 16 * S, 4 * S, 0, 0, TAU); c.fill();
      }
      for (const d of this.dirt) { c.fillStyle = `rgba(60,48,36,${d.l})`; c.fillRect(d.x, d.y, 4, 4); }
      // chuva
      c.strokeStyle = 'rgba(160,170,200,.25)'; c.lineWidth = 1;
      if (this.rain.length < 140) for (let i = 0; i < 6; i++) this.rain.push({ x: rnd(0, VW + 200), y: rnd(-VH, 0), v: rnd(500, 800) });
      c.beginPath(); for (const d of this.rain) { d.y += d.v * this._dt; d.x -= d.v * this._dt * 0.2; if (d.y > VH) { d.y = rnd(-100, 0); d.x = rnd(0, VW + 200); } c.moveTo(d.x, d.y); c.lineTo(d.x + 3, d.y - 14); } c.stroke();
      const vg = c.createRadialGradient(VW / 2, VH / 2, VH * 0.2, VW / 2, VH / 2, VH); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
      // título
      if (t > 6.25) {
        const k = clamp((t - 6.25) / 0.22, 0, 1), sc = lerp(3, 1, k * k), fs = Math.round(clamp(VW / 7, 54, 130));
        c.save(); c.translate(VW / 2, VH * 0.32); c.scale(sc, sc); c.globalAlpha = k;
        c.textAlign = 'center'; c.font = `${fs}px Creepster, Rubik, sans-serif`;
        c.fillStyle = '#3a0508'; c.fillText('JOAQUIM', 0, 6); c.shadowColor = 'rgba(224,48,59,.7)'; c.shadowBlur = 24; c.fillStyle = '#e0303b'; c.fillText('JOAQUIM', 0, 0); c.shadowBlur = 0;
        // sangue escorrendo
        const w = c.measureText('JOAQUIM').width, dr = mulberry32(5);
        for (let i = 0; i < 9; i++) { const dx = -w / 2 + dr() * w, dl = Math.min(1, (t - 6.4) / 1.4) * (10 + dr() * 40); if (dl > 0) { c.fillStyle = '#b01c26'; c.fillRect(dx, -fs * 0.1, 3, dl); circle(c, dx + 1.5, dl - fs * 0.1, 3, '#b01c26'); } }
        c.globalAlpha = clamp((t - 6.7) / 0.5, 0, 1); c.font = `${Math.round(fs * 0.18)}px Rubik, sans-serif`; c.fillStyle = '#cfc9b8'; c.fillText('O Último Amanhecer', 0, fs * 0.55);
        c.restore();
      }
    }
    c.restore();
    if (this.flash > 0) { c.fillStyle = `rgba(${this.flashC},${this.flash * 2})`; c.fillRect(0, 0, VW, VH); }
    // barras de cinema e fade final
    const bar = VH * 0.07 * clamp(Math.min(t / 0.5, (SPLASH_END - 0.9 - t) / 0.5), 0, 1); c.fillStyle = '#000'; c.fillRect(0, 0, VW, bar); c.fillRect(0, VH - bar, VW, bar);
    const fo = clamp((t - (SPLASH_END - 0.9)) / 0.8, 0, 1); if (fo) { c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, VW, VH); }
    if (t > 0.5 && t < SPLASH_END - 1) { c.globalAlpha = 0.45; c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '13px Rubik, sans-serif'; c.fillText(IS_TOUCH ? 'toque para pular' : 'clique ou tecle para pular', VW / 2, VH - 14 - (UI.safe ? UI.safe.b || 0 : 0)); c.globalAlpha = 1; }
  },
};
