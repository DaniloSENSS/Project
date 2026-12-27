'use strict';
// Regras do jogo. Mundo com 360 de largura e y para cima.
const G = 1500, PULO = 790, MAXV = 560;
const Jogo = {
  estado: 'menu', t: 0, tr: 0, vh: 700, cam: 0, plats: [], P: { x: 180, y: 0, vx: 0, vy: 0, tx: 180, sq: 0 }, fx: [], tiros: [], treme: 0, para: 0,

  iniciar(fase, doMeio = false) {
    const sf = fase < 0; this.semFim = sf; this.fase = sf ? 0 : fase; this.cfg = sf ? this.cfgSemFim(0) : FASES[fase]; this.ti = this.fase;
    if (sf) { this.r = rng((Date.now() ^ (Math.random() * 1e9)) >>> 0); this.L = novaFase(); this.L.plats.push({ x: 180, y: 0, w: 340, type: 'galho', on: true, x0: 180, fase: 0 }); this.L.jars = []; montar(this.L, this.cfg, this.r, 1500); }
    else this.L = criarFase(fase);
    const u = Save.up, y0 = doMeio === 'fim' ? this.L.fim : doMeio ? this.L.meio : 0;
    this.maxVida = 3 + u.vida; this.vida = this.maxVida; this.maxCarga = 2 + (u.folego >= 2 ? 1 : 0) + (u.folego >= 3 ? 1 : 0); this.carga = u.folego ? 1 : 0; if (doMeio) this.carga = Math.max(1, this.carga);
    this.P = { x: 180, y: y0 + 2, vx: 0, vy: PULO, tx: 180, sq: 0, gira: 0, inv: 1, pisca: 0 };
    this.cam = y0 - 120; this.meio = doMeio; this.lumes = 0; this.novos = 0; this.t = 0; this.fx = []; this.tiros = []; this.treme = 0; this.para = 0; this.fimT = 0; this.alt = 0;
    this.fogo = this.cam - 260; this.mulaT = 5; this.mula = null; this.iaraT = 5; this.iara = null; this.chefe = null; this.dicaN = 0; this.estado = 'jogo';
    Som.play(this.ti); UI.jogo();
  },
  cfgSemFim(y) {
    const d = clamp(y / 9000, 0, 1), i = Math.floor(y / 2600) % 5;
    return { gap: [80 + d * 12, 116 + d * 24], w: [88 - d * 24, 100 - d * 18], podre: 0.08 + d * 0.16, mola: 0.08, anda: 0.1 + d * 0.3, nuvem: i === 3 ? 0.28 : d * 0.1, perigo: i === 2 ? 'brasa' : 'mix', cada: [620 - d * 230, 860 - d * 260], iara: i === 1, boto: i === 1, boitata: i === 2, mula: i === 3, i };
  },

  mover(dx) { if (this.estado === 'jogo') this.P.tx += dx * 1.55; },
  girar() {
    if (this.estado !== 'jogo' || this.fimT || this.P.gira > 0) return;
    if (this.carga < 1) { this.semCarga = 0.4; return; }
    this.carga -= 1; const p = this.P; p.gira = 0.62 + Save.up.vento * 0.16; p.vy = Math.max(p.vy, 860); Som.fxp('vento'); this.po(p.x, p.y, 12, CREAM); vibrar(18);
  },
  po(x, y, n, col, f = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (60 + Math.random() * 170) * f; this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 60, l: 0.5 + Math.random() * 0.4, m: 0.9, s: 5 + Math.random() * 8, a: Math.random() * TAU, col }); } if (this.fx.length > 160) this.fx.splice(0, this.fx.length - 160); },
  lume(n) { this.lumes += n; Save.lumes += n; this.carga = Math.min(this.maxCarga, this.carga + n / 9); Som.fxp('lume'); },
  ferir(vy = 640) {
    const p = this.P; if (p.inv > 0 || p.gira > 0 || this.fimT) return false;
    this.vida--; p.inv = 1.7; p.vy = vy; this.treme = 0.35; this.para = 0.07; Som.fxp('dor'); this.po(p.x, p.y + 25, 14, RED); vibrar(60);
    if (this.vida <= 0) this.perder(); return true;
  },
  perder() { this.estado = 'fim'; this.fimT = 0.001; Som.fxp('fim'); Save.gravar(); },

  passo(dt) {
    const p = this.P, L = this.L; this.t += dt; const t = this.t;
    p.inv = Math.max(0, p.inv - dt); p.gira = Math.max(0, p.gira - dt); p.sq += (0 - p.sq) * Math.min(1, dt * 9); this.semCarga = Math.max(0, (this.semCarga || 0) - dt);
    // movimento
    if (this.iara && this.iara.v > 0 && p.gira <= 0) p.tx += this.iara.lado * 105 * this.iara.v * dt;
    p.vx = clamp((p.tx - p.x) * 15, -MAXV, MAXV); p.x += p.vx * dt; p.vy -= G * dt * (p.gira > 0 ? 0.12 : 1); if (p.vy < -980) p.vy = -980;
    const y0 = p.y; p.y += p.vy * dt;
    if (p.x < -14) { p.x += 388; p.tx += 388; } else if (p.x > 374) { p.x -= 388; p.tx -= 388; } // dá a volta no tronco
    // galhos
    for (const q of L.plats) {
      if (q.y < this.cam - 80 || q.y > this.cam + this.vh + 200) continue;
      if (q.mv) q.x = q.x0 + Math.sin(t * q.vel + q.fase) * q.mv;
      if (q.type === 'nuvem') { const f = (t + q.fase) % 4.4; q.on = f < 3; q.warn = f > 2.3; }
      if (q.dip) q.dip *= 1 - Math.min(1, dt * 10); if (q.broke) { q.broke += dt; if (q.broke > 0.14) q.on = false; if (q.broke > 3) { q.broke = 0; q.on = true; } } // o galho podre rebrota: nunca falta caminho
      if (q.vida) { q.vida -= dt; if (q.vida <= 0) q.gone = true; }
      if (p.vy < 0 && q.on && !q.gone && !q.broke && y0 >= q.y - 2 && p.y <= q.y && Math.abs(p.x - q.x) < q.w / 2 + 11) this.pisar(q);
    }
    if (L.plats.some((q) => q.gone)) L.plats = L.plats.filter((q) => !q.gone);
    // vagalumes
    const ima = (p.gira > 0 ? 95 : 0) + Save.up.ima * 26, cy = p.y + 26;
    for (const f of L.flies) {
      if (f.y < this.cam - 40 || f.y > this.cam + this.vh + 60) continue;
      const dx = p.x - f.x, dy = cy - f.y, d = Math.hypot(dx, dy); if (d < 28) { f.gone = true; this.lume(f.big ? 4 : 1); this.po(f.x, f.y, 3, CREAM, 0.6); } else if (d < 30 + ima) { f.x += dx / d * 520 * dt; f.y += dy / d * 520 * dt; }
    }
    if (L.flies.some((f) => f.gone)) L.flies = L.flies.filter((f) => !f.gone);
    // amigos presos
    for (const j of L.jars) if (!j.gone && !(Save.sacis[this.fase] & (1 << j.n)) && Math.hypot(p.x - j.x, cy - j.y) < 40) { j.gone = true; j.solto = t; Save.sacis[this.fase] |= 1 << j.n; this.novos++; Som.fxp('vidro'); this.po(j.x, j.y, 18, CREAM); UI.aviso('Saci libertado!'); Save.gravar(); }
    // perigos
    for (const h of L.haz) this.perigo(h, dt, cy);
    if (L.haz.some((h) => h.gone)) L.haz = L.haz.filter((h) => !h.gone);
    if (this.cfg.iara) this.passoIara(dt); else this.iara = null; if (this.cfg.mula) this.passoMula(dt, cy); else this.mula = null;
    if (this.cfg.boitata) {
      this.fogo = Math.max(this.fogo + (62 + (this.semFim ? 10 : 0)) * dt, this.cam - 170); if (this.t < 2.5) this.fogo = Math.min(this.fogo, this.cam - 40);
      if (p.y < this.fogo + 22 && p.vy < 0 && !this.fimT) { this.fogo -= 210; this.queda(); }
    } else this.fogo = this.cam - 260;
    if (this.chefe) this.passoChefe(dt, cy);
    // câmera só sobe
    const trav = this.semFim ? 1e9 : L.fim - (this.cfg.chefe ? 95 : this.vh * 0.42), alvo = Math.min(p.y - this.vh * 0.42, trav); if (alvo > this.cam) this.cam += (alvo - this.cam) * Math.min(1, dt * 9);
    if (p.y < this.cam - 50 && !this.fimT) this.queda();
    this.alt = Math.max(this.alt, p.y);
    if (this.semFim) this.passoSemFim();
    else if (this.fimT) { this.fimT += dt; if (this.fimT > (this.chefe ? 4.6 : 1.1)) { this.estado = 'pronto'; this.vencer(); } }
    if (this.fase === 0 && !this.semFim && !this.meio) { if (this.dicaN === 0 && t > 0.6) { this.dicaN = 1; UI.aviso('Arraste o dedo para guiar o Saci', 4); } if (this.dicaN === 1 && this.carga >= 1 && t > 5) { this.dicaN = 2; UI.aviso('Toque rápido: redemoinho!', 4); } }
  },
  pisar(q) {
    const p = this.P; p.y = q.y; p.sq = 1; q.dip = 5; p.vy = PULO;
    if (q.type === 'mola') { p.vy = 1130; Som.fxp('mola'); this.po(p.x, p.y, 8, CREAM); } else if (q.type === 'podre') { q.broke = 0.001; Som.fxp('quebra'); this.po(p.x, p.y, 8, INK); } else Som.fxp('pulo');
    for (const s of [-1, 1]) this.fx.push({ x: p.x + s * 8, y: q.y + 3, vx: s * 90, vy: 40, l: 0.25, m: 0.25, s: 7, a: 0, col: INK });
    if (q.curupira && !this.meio) { this.meio = true; this.vida = Math.min(this.maxVida, this.vida + 1); this.carga = this.maxCarga; UI.aviso('O Curupira guardou seu caminho'); Som.fxp('vitoria'); }
    if (q.fim && !this.fimT) { if (this.cfg.chefe) { if (!this.chefe) this.abrirChefe(); } else { this.fimT = 0.001; p.inv = 9; Som.fxp('vitoria'); this.po(p.x, p.y + 40, 40, CREAM, 1.6); } }
  },
  // caiu da tela (ou no fogo): perde uma vida e volta num pé de vento
  queda() {
    const p = this.P; this.vida--; Som.fxp('dor'); vibrar(60); this.treme = 0.3; if (this.vida <= 0) return this.perder();
    p.y = Math.max(this.cam - 30, this.fogo + 30); p.x = clamp(p.x, 60, 300); p.tx = p.x; p.vy = 1240; p.inv = 2.4; p.gira = 0; this.po(p.x, p.y, 16, CREAM);
    this.L.plats.push({ x: 180, y: this.cam + 105, w: 220, type: 'nuvem', on: true, x0: 180, fase: -this.t, vida: 4 }); // nuvem de socorro
  },
  perigo(h, dt, cy) {
    const p = this.P, t = this.t; if (h.y < this.cam - 200 || h.y > this.cam + this.vh + 260) return;
    if (h.t === 'boto') {
      const f = ((t + h.fase) % h.per) / 1.7; h.vis = f < 1; if (!h.vis) return; h.x = h.dir > 0 ? -60 + 480 * f : 420 - 480 * f; h.yy = h.y - 90 + Math.sin(f * Math.PI) * 210; h.rot = Math.cos(f * Math.PI) * -0.8;
      if (p.vy < 0 && Math.abs(p.x - h.x) < 50 && p.y > h.yy - 14 && p.y < h.yy + 34) { p.vy = 1180; p.sq = 1; Som.fxp('mola'); this.po(p.x, p.y, 12, CREAM); this.lume(3); } return;
    }
    if (h.t === 'peneira') { const a = Math.sin(t * h.vel + h.fase); h.x = h.x0 + a * h.amp; h.yy = h.y + (1 - Math.cos(a * 0.9)) * 26; }
    else { h.x = ((h.x0 + t * h.vel * 130 + h.fase * 60) % 420 + 420) % 420 - 30; h.yy = h.y + Math.sin(t * 3 + h.fase) * 26; }
    if (Math.hypot(p.x - h.x, cy - h.yy) < h.r + 13) { if (p.gira > 0) { h.gone = true; Som.fxp('quebra'); this.po(h.x, h.yy, 16, INK); this.lume(3); } else this.ferir(p.y > h.yy ? 720 : -120); }
  },
  passoIara(dt) {
    this.iaraT -= dt; if (this.iara) { this.iara.t += dt; const q = this.iara.t; this.iara.v = clamp(Math.min(q / 0.6, (4.2 - q) / 0.6), 0, 1); if (q > 4.2) { this.iara = null; this.iaraT = 5 + Math.random() * 3; } }
    else if (this.iaraT <= 0 && !this.fimT) { this.iara = { lado: this.P.x > 180 ? -1 : 1, t: 0, v: 0 }; Som.fxp('canto'); }
  },
  passoMula(dt, cy) {
    const m = this.mula, p = this.P;
    if (!m) { this.mulaT -= dt; if (this.mulaT <= 0 && !this.fimT) { this.mula = { t: 0, y: Math.max(p.y, this.cam + this.vh * 0.3) + 70, dir: Math.random() < 0.5 ? -1 : 1 }; this.mula.x = this.mula.dir > 0 ? -110 : 470; Som.fxp('aviso'); } return; }
    m.t += dt; if (m.t < 1.25) return; if (!m.som) { m.som = true; Som.fxp('casco'); } m.x += m.dir * 500 * dt;
    if (Math.abs(p.x - m.x) < 62 && Math.abs(cy - m.y) < 40) this.ferir(500);
    if (m.x < -130 || m.x > 490) { this.mula = null; this.mulaT = 3.2 + Math.random() * 2.4; }
  },
  abrirChefe() { this.meio = 'fim'; criarArena(this.L); this.L.haz = []; this.chefe = { hp: 3, x: 180, y: this.L.fim + 900, t: 0, tiro: 2.4, lume: 0.5, tonta: 0 }; Som.fxp('cuca'); UI.aviso('A Cuca! Junte vagalumes e gire perto dela', 4, true); },
  passoChefe(dt, cy) {
    const c = this.chefe, b = this.L.fim, p = this.P, nivel = 3 - c.hp; c.t += dt; c.tonta = Math.max(0, c.tonta - dt);
    const alto = b + Math.min(this.vh - 95 - 175, 440);
    if (c.hp <= 0) { c.y += (alto + 60 - c.y) * dt; c.lua = Math.min(1, (c.lua || 0) + dt / 3.2); if (!c.some) { c.x += 260 * dt; if (c.x > 480) c.some = true; } return; }
    c.y += ((c.tonta > 0 ? alto + 260 : alto + Math.sin(c.t * 1.7) * 22) - c.y) * Math.min(1, dt * 2.6); c.x = 180 + Math.sin(c.t * (0.75 + nivel * 0.22)) * 108;
    c.lume -= dt; if (c.lume <= 0) { c.lume = 1; if (this.L.flies.filter((f) => f.y > b).length < 6) { const q = this.L.plats.filter((k) => k.arena || k.fim)[Math.floor(Math.random() * 6)]; if (q) this.L.flies.push({ x: clamp(q.x + (Math.random() - 0.5) * q.w * 0.8, 24, 336), y: q.y + 60 + Math.random() * 40, big: true }); } }
    c.tiro -= dt; if (c.tiro <= 0 && !c.tonta) { c.tiro = 2.3 - nivel * 0.4; const n = nivel === 2 ? 2 : 1; for (let i = 0; i < n; i++) { const T = 1.15; this.tiros.push({ x: c.x, y: c.y - 20, vx: clamp((p.x - c.x) / T, -230, 230) + (n > 1 ? (i ? 75 : -75) : 0), vy: 170, a: 0 }); } Som.fxp('aviso'); }
    for (const s of this.tiros) { s.vy -= 620 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += dt * 7; if (Math.hypot(p.x - s.x, cy - s.y) < 25) { s.gone = true; if (p.gira > 0) this.po(s.x, s.y, 8, CREAM); else this.ferir(500); } if (s.y < b + 6) { s.gone = true; Som.fxp('quebra'); this.po(s.x, b + 6, 9, THEMES[this.ti].hot); } }
    this.tiros = this.tiros.filter((s) => !s.gone && s.y > this.cam - 60);
    if (!c.tonta && Math.abs(p.x - c.x) < 62 && Math.abs(cy - c.y) < 78) {
      if (p.gira > 0) {
        c.hp--; c.tonta = 2.4; this.para = 0.13; this.treme = 0.5; p.gira = 0; p.vy = -200; p.inv = 1.4; this.po(c.x, c.y, 30, '#f2c230', 1.5); Som.fxp('dor'); Som.fxp('cuca'); vibrar(90);
        if (c.hp <= 0) { this.tiros = []; this.fimT = 0.001; p.inv = 99; Som.fxp('vidro'); setTimeout(() => Som.fxp('vitoria'), 700); }
      } else if (p.vy > -140) { p.vy = -160; p.sq = 1; Som.fxp('pulo'); } // sem redemoinho, ela só empurra
    }
  },
  passoSemFim() {
    const L = this.L, topo = this.cam + this.vh; if (L.topo < topo + 900) { montar(L, this.cfgSemFim(L.topo), this.r, L.topo + 600); const m = this.cam - 300; for (const k of ['plats', 'flies']) L[k] = L[k].filter((q) => q.y > m); L.haz = L.haz.filter((q) => q.y > m); }
    const c = this.cfgSemFim(Math.max(0, this.cam + this.vh * 0.4)); if (c.i !== this.ti) { this.ti = c.i; this.virada = 1; Som.play(c.i); UI.aviso(FASES[c.i].nome); this.fogo = this.cam - 40; } this.cfg = c;
  },
  vencer() {
    const f = this.fase; Save.aberta = Math.max(Save.aberta, Math.min(4, f + 1)); Save.melhor[f] = Math.max(Save.melhor[f], this.vida); if (f === 4) Save.fim = true; Save.gravar(); UI.venceu();
  },

  quadro(dt) {
    this.tr += dt; if (this.treme > 0) this.treme -= dt; if (this.virada > 0) this.virada -= dt * 1.6;
    for (const f of this.fx) { f.l -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= 500 * dt; f.a += dt * 6; } this.fx = this.fx.filter((f) => f.l > 0);
    if (this.para > 0) { this.para -= dt; return; }
    if (this.estado === 'jogo') { this.ac = (this.ac || 0) + dt; while (this.ac >= 1 / 120) { this.ac -= 1 / 120; if (this.estado !== 'jogo') break; this.passo(1 / 120); } }
    else if (this.estado === 'fim') { this.fimT += dt; if (this.fimT > 1.7) { this.estado = 'pronto'; UI.perdeu(); } }
  },

  desenhar(c) {
    const vh = this.vh, t = this.t, p = this.P, th = THEMES[this.ti], Y = (y) => vh - (y - this.cam), L = this.L; c.save();
    if (this.treme > 0) c.translate((Math.random() - 0.5) * 12 * this.treme * 2, (Math.random() - 0.5) * 12 * this.treme * 2);
    drawBg(c, this.ti, this.cam, vh);
    if (this.iara) this.desIara(c, th);
    if (this.chefe && this.chefe.lua !== undefined) { const e = this.chefe.lua, k = 1 - Math.pow(1 - e, 3); c.globalAlpha = k * 0.75; c.fillStyle = CREAM; c.fillRect(-20, -20, 400, vh + 40); c.globalAlpha = 1; Sprites.draw(c, 'lua', 300, 300, 180, vh * 0.5 - k * vh * 0.2, (q) => Fig.lua(q, 72), 0, 0.3 + k, 0.3 + k); }
    if (this.mula && this.mula.t < 1.25) { const y = Y(this.mula.y); if (Math.sin(this.mula.t * 24) > -0.3) { c.fillStyle = th.hot; c.globalAlpha = 0.5; c.fillRect(0, y - 34, 360, 68); c.globalAlpha = 1; for (let i = 0; i < 6; i++) { const x = 30 + i * 60, d = this.mula.dir; poly(c, [x - 12 * d, y - 14, x + 12 * d, y, x - 12 * d, y + 14, x - 4 * d, y], CREAM); } } }
    for (const q of L.plats) { const y = Y(q.y); if (y < -50 || y > vh + 50) continue; if (q.curupira) Sprites.draw(c, 'curu' + this.ti, 70, 110, 270, y - 40 + Math.sin(this.tr * 4) * 1.5, (k) => Fig.curupira(k, th)); if (q.fim && !this.cfg.chefe) this.portal(c, y); drawPlat(c, q, q.x, y + 6, this.ti, this.tr); }
    for (const j of L.jars) { const y = Y(j.y); if (y < -60 || y > vh + 60) continue; if (j.gone) { const s = t - j.solto; if (s < 1.6) drawSaci(c, j.x, y + 20 - s * 260 + s * s * 40, { k: 0.75, vy: 500, t, spin: 1, cap: '#2f6fd0' }); } else { const tem = Save.sacis[this.fase] & (1 << j.n); c.globalAlpha = tem ? 0.35 : 1; cut(c, j.x, y - 34, j.x + 1, y - 400, 2.4, INK); Sprites.draw(c, tem ? 'gv' : 'gs', 50, 76, j.x, y + Math.sin(this.tr * 2 + j.n) * 3, (k) => Fig.garrafa(k, !tem), Math.sin(this.tr * 2.6 + j.n) * 0.09); c.globalAlpha = 1; } }
    for (const f of L.flies) { const y = Y(f.y); if (y > -20 && y < vh + 20) drawFlyPt(c, f.x, y + Math.sin(this.tr * 3 + f.x) * 3, this.tr, f.big); }
    for (const h of L.haz) {
      if (h.x === undefined || h.yy === undefined) continue; const y = Y(h.yy); if (y < -60 || y > vh + 60) continue;
      if (h.t === 'peneira') { const ax = h.x0, ay = Y(h.y + 190); cut(c, h.x, y, ax, ay, 4, INK); Sprites.draw(c, 'pen' + this.ti, 60, 60, h.x, y, (k) => Fig.peneira(k, th), this.tr * 2.4); }
      else if (h.t === 'brasa') { flame(c, h.x, y + 13, 40, 54, this.tr, CREAM, h.fase); flame(c, h.x, y + 11, 31, 43, this.tr, th.hot, h.fase); blob(c, h.x, y, 12, 12, INK, 3); for (const s of [-1, 1]) { c.fillStyle = '#ffe04a'; c.beginPath(); c.arc(h.x + s * 4.5, y - 1, 3, 0, TAU); c.fill(); } }
      else if (h.vis) Sprites.draw(c, 'boto' + this.ti, 150, 90, h.x, y, (k) => Fig.boto(k, th), h.rot * h.dir, h.dir, 1);
    }
    if (this.mula && this.mula.t >= 1.25) { const m = this.mula, y = Y(m.y) + Math.sin(this.tr * 24) * 5; c.save(); c.translate(m.x, y); c.scale(m.dir, 1); flame(c, 52, -36, 50, 66, this.tr, CREAM, 1); flame(c, 52, -38, 40, 54, this.tr, th.hot, 1); flame(c, 52, -38, 18, 30, this.tr, '#ffe04a', 2); c.restore(); Sprites.draw(c, 'mula', 190, 110, m.x, y, (k) => Fig.mula(k, th), Math.sin(this.tr * 24) * 0.05, m.dir, 1); }
    if (this.chefe) {
      const b = this.chefe, y = Y(b.y);
      if (b.hp > 0) { const gl = clamp((180 - b.x) / 50, -1, 1), gx = b.x + gl * 66, gy = y + 14 + Math.sin(t * 3) * 5; cut(c, b.x + gl * 46, y - 26, gx, gy - 26, 4, INK); Sprites.draw(c, 'gl', 50, 76, gx, gy, (k) => Fig.garrafa(k, false, true), Math.sin(t * 3) * 0.12); }
      if (!b.some) Sprites.draw(c, 'cuca', 130, 170, b.x, y, (k) => Fig.cuca(k, th), b.tonta > 0 ? Math.sin(t * 30) * 0.2 : b.hp <= 0 ? t * 6 : Math.sin(t * 2) * 0.06);
      for (const s of this.tiros) Sprites.draw(c, 'poc', 30, 36, s.x, Y(s.y), (k) => Fig.pocao(k, th), s.a);
    }
    if (this.estado !== 'fim' && this.estado !== 'pronto' || this.vida > 0) {
      if (!(p.inv > 0 && p.inv < 5 && Math.sin(this.tr * 38) > 0.35)) for (const d of [0, p.x < 40 ? 388 : p.x > 320 ? -388 : null]) if (d !== null) drawSaci(c, p.x + d, Y(p.y), { vy: p.vy, lean: clamp(p.vx / 420, -1, 1), squash: p.sq > 0.05 ? p.sq : 0, cap: corGorro(), t: this.tr, spin: p.gira > 0 ? 1 : 0, blink: this.tr % 3.4 > 3.25 });
    } else { const k = clamp(this.fimT / 0.35, 0, 1), y = clamp(Y(p.y + 25), 130, vh - 130), s = 3.2 - k * 1.4; Sprites.draw(c, 'gs', 50, 76, p.x + (180 - p.x) * k, y + (vh * 0.4 - y) * k, (q) => Fig.garrafa(q, true), Math.sin(this.fimT * 9) * 0.16 * Math.max(0, 1.6 - this.fimT), s, s); }
    if (this.cfg.boitata && this.estado !== 'menu') { const y = Y(this.fogo); if (y < vh + 60) { this.bx = (this.bx ?? 180) + (clamp(p.x, 50, 310) - (this.bx ?? 180)) * 0.03; drawBoitata(c, th, this.bx, y, vh, this.tr); } }
    for (const f of this.fx) { c.globalAlpha = clamp(f.l / f.m * 1.6, 0, 1); const y = Y(f.y), dx = Math.cos(f.a) * f.s, dy = Math.sin(f.a) * f.s; cut(c, f.x - dx, y - dy, f.x + dx, y + dy, f.s * 0.55, f.col); } c.globalAlpha = 1;
    if (this.virada > 0) { c.fillStyle = CREAM; c.globalAlpha = clamp(this.virada, 0, 1); c.fillRect(-20, -20, 400, vh + 40); c.globalAlpha = 1; }
    c.restore(); this.hud(c, th);
  },
  portal(c, y) { // sol de talhos que marca o fim da fase
    for (let i = 0; i < 20; i++) { const a = Math.PI + i / 19 * Math.PI, r = 84 + Math.sin(this.tr * 3 + i * 1.7) * 9; cut(c, 180 + Math.cos(a) * 46, y + Math.sin(a) * 46, 180 + Math.cos(a) * r, y + Math.sin(a) * r, 7, CREAM); }
    c.fillStyle = CREAM; c.beginPath(); c.arc(180, y, 40, Math.PI, TAU); c.fill();
  },
  desIara(c, th) {
    const i = this.iara, x = i.lado > 0 ? 326 : 34, y = this.vh * 0.46, v = i.v; c.globalAlpha = v; c.lineCap = 'round';
    for (let k = 0; k < 5; k++) { const r = 60 + ((k * 70 - this.tr * 130) % 350 + 350) % 350; c.beginPath(); c.arc(x, y - 30, r, i.lado > 0 ? Math.PI * 0.75 : -Math.PI * 0.25, i.lado > 0 ? Math.PI * 1.25 : Math.PI * 0.25); c.strokeStyle = CREAM; c.lineWidth = 5; c.stroke(); }
    c.globalAlpha = 1; Sprites.draw(c, 'iara', 90, 160, x + (1 - v) * i.lado * 90, y, (k) => Fig.iara(k, th), Math.sin(this.tr * 2) * 0.05);
  },
  hud(c, th) {
    if (this.estado === 'menu') return; const top = this.topo || 0;
    for (let i = 0; i < this.maxVida; i++) { const x = 22 + i * 27, y = 32 + top, on = i < this.vida, g = [x - 11, y + 7, x - 7, y - 4, x, y - 10, x + 11, y - 7, x + 6, y - 1, x + 11, y + 7]; c.lineJoin = 'round'; poly(c, g); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); poly(c, g, on ? corGorro() : mix(th.paper, INK, 0.45)); if (on) cut(c, x - 5, y + 2, x - 1, y - 5, 2, CREAM); }
    c.font = '20px Alfa, serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round'; c.strokeStyle = INK; c.fillStyle = CREAM; c.lineWidth = 5;
    drawFlyPt(c, 20, 62 + top, 0, false); c.fillStyle = CREAM; c.strokeText(this.lumes, 34, 63 + top); c.fillText(this.lumes, 34, 63 + top);
    if (this.semFim) { const s = Math.floor(this.alt / 40) + ' m'; c.textAlign = 'center'; c.font = '28px Alfa, serif'; c.strokeText(s, 180, 34 + top); c.fillText(s, 180, 34 + top); }
    else if (!this.chefe) { // altura percorrida, no canto direito
      const x = 347, a = 90 + top, b = this.vh * 0.62, f = clamp(this.P.y / this.L.fim, 0, 1); c.fillStyle = INK; c.fillRect(x - 3, a, 6, b - a); c.fillStyle = CREAM; c.fillRect(x - 1, b - (b - a) * f, 2, (b - a) * f);
      const m = a + (b - a) * (1 - this.L.meio / this.L.fim); poly(c, [x - 7, m, x, m - 7, x + 7, m, x, m + 7], this.meio ? RED : INK); const y = b - (b - a) * f; blob(c, x, y, 8, 8, INK, 2, 0.02); poly(c, [x - 6, y + 3, x - 1, y - 7, x + 7, y - 4, x + 5, y + 3], corGorro());
    } else if (this.chefe.hp > 0) for (let i = 0; i < 3; i++) { const x = 156 + i * 24, y = 34 + top; blob(c, x, y, 10, 10, INK, 3, 0.02); blob(c, x, y, 7, 7, i < this.chefe.hp ? '#3e7d3a' : th.paper, 3, 0.02); }
    // cargas do redemoinho
    for (let i = 0; i < this.maxCarga; i++) {
      const x = 180 + (i - (this.maxCarga - 1) / 2) * 50, y = this.vh - 38 - (this.base || 0), q = clamp(this.carga - i, 0, 1), ok = q >= 1, s = this.semCarga > 0 ? Math.sin(this.tr * 50) * 3 : 0; c.beginPath(); c.arc(x + s, y, 20, 0, TAU); c.fillStyle = INK; c.fill();
      if (q > 0) { c.beginPath(); c.moveTo(x + s, y); c.arc(x + s, y, 16.5, -Math.PI / 2, -Math.PI / 2 + q * TAU); c.fillStyle = ok ? CREAM : mix(th.paper, INK, 0.3); c.fill(); }
      c.lineWidth = 3.2; c.lineCap = 'round'; c.strokeStyle = ok ? INK : CREAM; for (let k = 0; k < 3; k++) { const a = ok ? this.tr * 6 + k : k; c.beginPath(); c.ellipse(x + s, y + 7 - k * 6.5, 4 + k * 3, 2 + k * 0.7, 0, a, a + 4.6); c.stroke(); }
    }
  },
};
