'use strict';
// Motor do jogo: laço principal, jogador, infectados, chefes, barulho, itens e roteiro (async/await)
const NEWRUN = () => ({ node: 0, step: 0, max: 0, rescued: [], flags: {}, up: {}, kills: 0, deaths: 0, time: 0, inv: { med: 1, clip: 0, ammo: 0, bottle: 0, molo: 0, parts: 0, pipe: false, gun: false } });
const FOES = {
  recent: { hp: 45, v: 4.4, dmg: 10, see: 13, gait: 'recent', cd: 1.1, reach: 1.45, bite: 0.35 },
  gray: { hp: 62, v: 1.75, dmg: 13, see: 9, gait: 'gray', cd: 1.7, reach: 1.45, bite: 0.45 },
  ear: { hp: 75, v: 4.7, dmg: 16, see: 0, gait: 'ear', cd: 1.2, reach: 1.6, bite: 0.3 },
  shell: { hp: 210, v: 2.35, dmg: 22, see: 13, gait: 'brute', cd: 2.2, reach: 1.85, bite: 0, armor: 0.14, rad: 0.55 },
  choir: { hp: 38, v: 1.5, dmg: 8, see: 17, gait: 'choir', cd: 1.6, reach: 1.4, bite: 0 },
  guard: { hp: 70, v: 3.1, dmg: 12, see: 17, gait: 'human', cd: 1.7, reach: 15, bite: 0, human: true },
  first: { hp: 900, v: 5.2, dmg: 34, see: 0, gait: 'brute', cd: 1.9, reach: 2.7, bite: 0, armor: 0.08, rad: 0.8, boss: 'O Primeiro' },
  brandt: { hp: 700, v: 4.0, dmg: 24, see: 60, gait: 'brute', cd: 1.7, reach: 2.5, bite: 0, armor: 0.6, rad: 0.7, boss: 'Otávio Brandt' },
};
const VO = { helena: 235, lia: 215, nina: 255, caio: 135, bento: 98, brandt: 118, davi: 150, central: 190, voz: 180, crianca: 320, mulher: 240, cientista: 160, guarda: 110 };
const NAMES = { helena: 'Helena Duarte', lia: 'Lia', nina: 'Nina', caio: 'Caio', bento: 'Bento', brandt: 'Dr. Brandt', davi: 'Davi Lemos', central: 'Central', voz: 'Voz no rádio', crianca: 'Criança', mulher: 'Mulher', cientista: 'Cientista', guarda: 'Guarda', narr: '' };
const tv = new V3(), tv2 = new V3(), tv3 = new V3();

const Game = {
  state: 'menu', L: null, P: null, foes: [], items: [], inter: [], npcs: [], waiters: [], actors: {}, run: NEWRUN(), heat: 0, noiseLv: 0, ear: null, dt: 0, time: 0, skipping: false, cine: null, token: 0, fires: [], shake: 0, slow: 1, bossRef: null,
  init() {
    const cv = $('game'), r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: !Q.low, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.type = THREE.PCFSoftShadowMap; this.pr = Math.min(devicePixelRatio || 1, Q.low ? 1.25 : 1.75); r.shadowMap.enabled = !Q.low;
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.08, 500); this.resize(); addEventListener('resize', () => this.resize()); initMaterials();
    const t = this.torch = new THREE.SpotLight(0xfff0d2, 0, 30, 0.5, 0.65, 1.35); if (!Q.low) { t.castShadow = true; t.shadow.mapSize.set(1024, 1024); t.shadow.bias = -0.002; t.shadow.normalBias = 0.03; t.shadow.camera.near = 0.4; t.shadow.camera.far = 26; }
    this.flash = new THREE.PointLight(0xffc070, 0, 14, 1.6); this.fill = new THREE.PointLight(0xfff1e0, 0, 7, 1.2); this.fx = new FX(); bindTouch();
    let last = performance.now(); const loop = (n) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; if (!this.manual) this.frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    this.avg = 16;
  },
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); },
  save() { Store.set('run', this.run); },
  // ---------- cenas ----------
  load(def) {
    this.token++; this.waiters = []; this.foes = []; this.items = []; this.inter = []; this.npcs = []; this.actors = {}; this.cine = null; this.heat = this.noiseLv = 0; this.fires = []; this.bossRef = null; this.follow = null; this.slow = 1; this.shake = 0; this.beams = []; this.hordeOn = null; this.goalAt = null; this.extraMarks = [];
    UI.clear(); if (this.L) this.L.dispose(); this.L = new Level(def); const s = this.L.scene; s.add(this.torch, this.torch.target, this.flash, this.fill, this.fx.pts, this.fx.rainGeo(def.rain), ...this.fx.fireSprites()); this.fx.reset(def);
    Au.ambience(def.chord, def.wind === undefined ? 0.04 : def.wind, def.rain ? 0.05 : 0, def.mood); Au.room(def.outdoor || def.open); Au.tense(0);
    this.P = new Player(this, def.caio); s.add(this.P.ch.mesh); this.actors.caio = this.P.ch;
    const st = (this.L.at.S || [{ x: this.L.W, z: this.L.H }])[0]; this.P.place(st.x, st.z, def.yaw || 0); this.r.toneMappingExposure = def.exposure || 1.4;
    const m = { R: 'recent', C: 'gray', O: 'ear', H: 'shell', Q: 'choir', G: 'guard' }; if (!def.manualFoes) for (const k in m) for (const p of this.L.at[k] || []) this.spawn(m[k], p.x, p.z);
    const it = { '+': 'med', '*': 'ammo', '!': 'bottle', '%': 'parts', '&': 'molo' }; for (const k in it) for (const p of this.L.at[k] || []) this.item(it[k], p.x, p.z);
    (this.L.at.V || []).forEach((p, i) => { const v = (def.victims || [])[i]; if (v) this.victim(p.x, p.z, v); });
    this.L.updLights(0.3, st.x, st.z); this.ear = this.P.pos;
  },
  async start(node, step = 0) {
    const R = this.run; R.node = node; R.step = step; R.max = Math.max(R.max, node); const N = FLOW[node]; if (!N) { UI.menu(); return; } this.save(); this.skipping = false;
    const tk = ++this.token; this.state = 'load'; await UI.card(N, step > 0); if (tk !== this.token) return;
    const def = typeof N.def === 'function' ? N.def(R) : N.def; this.load(def); const tk2 = this.token; this.snap = this.snap && step > 0 && this.snap.node === node ? this.snap : { node, inv: { ...R.inv }, rescued: [...R.rescued], flags: { ...R.flags } };
    if (step > 0 || N.kind !== 'cine') { R.inv = { ...this.snap.inv }; R.rescued = [...this.snap.rescued]; R.flags = { ...this.snap.flags }; if (R.inv.gun && R.inv.ammo + R.inv.clip < 8) R.inv.ammo = 8; if (R.inv.med < 1) R.inv.med = 1; for (const v of [...this.npcs]) if (v.vic && R.rescued.includes(v.vic)) this.remove(v); }
    this.state = N.kind === 'cine' ? 'cine' : 'play'; this.P.stats(); UI.mode(N.kind === 'cine' ? 'cine' : 'play'); UI.cardOff(); UI.hud(); Input.reset();
    const steps = def.steps || [def.run]; if (!N.kind && !N.fast && step === 0) { await this.opening(N); if (tk2 !== this.token) return; }
    for (let i = 0; i < steps.length; i++) { const s = steps[i]; if (typeof s === 'object' && i < step) { if (s.skip) s.skip(this, this.L); continue; }
      if (typeof s === 'object' && s.cp && i > 0) { R.step = i; this.snap = { node, inv: { ...R.inv }, rescued: [...R.rescued], flags: { ...R.flags } }; this.save(); UI.toast('Progresso salvo'); }
      if (typeof s === 'object' && i === step && i > 0 && s.at) { const p = this.pt(s.at); this.P.place(p.x, p.z, s.yaw || 0); if (this.follow) this.follow.ch.pos.set(p.x + 1, 0, p.z); }
      await (s.run || s)(this, this.L, R); if (tk2 !== this.token) return; }
    this.skipping = false; this.next();
  },
  next() { let n = this.run.node + 1; while (FLOW[n] && FLOW[n].if && !FLOW[n].if(this.run)) n++; if (!FLOW[n]) { this.run.flags.done = true; this.save(); UI.menu(); return; } if (FLOW[this.run.node].credits) { UI.credits(() => { this.snap = null; this.start(n, 0); }); return; } this.snap = null; this.start(n, 0); },
  retry() { this.run.deaths++; this.start(this.run.node, this.run.step); },
  pt(a) { return typeof a === 'string' || typeof a === 'number' ? this.L.at[a][0] : Array.isArray(a) ? { x: a[0], z: a[1] } : a; },
  // ---------- API do roteiro ----------
  until(fn) { return new Promise((res) => this.waiters.push({ fn, res })); },
  wait(s) { if (this.skipping) return Promise.resolve(); let t = 0; return this.until((dt) => (t += dt) >= s || this.skipping); },
  goal(text, at) { this.goalAt = at ? (typeof at === 'function' ? at : () => this.pt(at)) : null; UI.goal(text); },
  reach(at, r = 2.2) { return this.until(() => { const p = this.pt(at); return dist2(this.P.pos.x, this.P.pos.z, p.x, p.z) < r; }); },
  use(o) { return new Promise((res) => this.addUse({ ...o, once: true, fn: () => res() })); },
  addUse(o) { const p = this.pt(o.at); const i = Object.assign({ x: p.x, z: p.z, r: 2, hold: 0, on: true }, o); this.inter.push(i); return i; },
  async say(who, text, o = {}) { if (this.skipping) return; UI.sub(who, text, o.radio, o.name); UI.meet(who); const a = this.actors[who]; const vo = o.vo || VO[who] || 150; if (a) { a.gest = /^(Não|Nunca|Ninguém|Nem)\b/.test(text) ? 'no' : /\?/.test(text) ? 'ask' : /!/.test(text) ? 'point' : /\b(eu|meu|minha|mim)\b/i.test(text) ? 'chest' : /\b(dois|duas|três|doze|quatro|seis|vinte|noventa|sete|uma dose)\b/i.test(text) ? 'count' : /^(Sim|É|Eu sei|Então|Funciona)\b/.test(text) ? 'nod' : 'open'; a.mood = /[!?]/.test(text) ? 1.3 : a.gest === 'no' ? -0.8 : 0.2; } const near = a ? Object.values(this.actors).filter((c) => c !== a && !c.look.infected && dist2(c.pos.x, c.pos.z, a.pos.x, a.pos.z) < 9) : []; let t = 0, ch = 0, bt = 0; const dur = o.t || 1.1 + text.length * 0.056; await this.until((dt) => { t += dt; bt -= dt; ch = t * 34; UI.type(ch); for (const c of near) { c.lookY = damp(c.lookY, clamp(angDiff(c.yaw, Math.atan2(a.pos.x - c.pos.x, a.pos.z - c.pos.z)), -0.8, 0.8), 5, dt); } if (ch < text.length) { if (a) a.talking = 0.25; if (bt <= 0) { bt = rnd(0.07, 0.12); if (who !== 'narr') Au.babble(vo, o.radio, text[ch | 0]); } } if (Input.took('next')) { if (ch < text.length) t = Math.max(t, text.length / 34); else return true; } return t > dur || this.skipping; }); if (a) a.mood = 0; UI.sub(null); },
  // conversa: congela o jogo e enquadra quem fala
  async talk(lines, o = {}) {
    const tk = this.token, prev = this.state; this.state = 'talk'; UI.mode('talk'); this.P.ch.speed = 0; this.P.ch.crouch = 0; this.P.ch.aim = 0; Input.reset(); let lastA = 'caio', other = null;
    for (const [who] of lines) if (who !== 'caio' && this.actors[who]) { other = who; break; }
    if (other && !o.noFace) { const a = this.actors[other]; this.P.ch.face(a.pos.x, a.pos.z); if (!a.stance || a.stance === 'cross') a.face(this.P.pos.x, this.P.pos.z); }
    for (const l of lines) { const [who, text, fn] = l; if (this.token !== tk) return; if (fn) await fn(this); if (!o.noCam && this.actors[who]) { this.frameOn(who, who === 'caio' ? other : 'caio'); lastA = who; } if (text) await this.say(who, text, { radio: l[3] || (!this.actors[who] && who !== 'narr') }); if (this.token !== tk) return; }
    this.cine = null; this.skipping = false; this.state = prev === 'talk' ? 'play' : prev; UI.mode(this.state === 'cine' ? 'cine' : 'play'); Input.reset(); this.camReset = true;
  },
  async radio(lines) { const tk = this.token; for (const [w, t] of lines) { if (tk !== this.token) return; Au.play('static'); UI.sub(w, t, true); UI.meet(w); let e = 0, bt = 0; const d = 1.4 + t.length * 0.058; await this.until((dt) => { e += dt; bt -= dt; UI.type(e * 36); if (e * 36 < t.length && bt <= 0) { bt = rnd(0.08, 0.12); Au.babble(VO[w] || 150, true, t[e * 36 | 0]); } return e > d; }); UI.sub(null); } },
  // cena dentro da fase: barras de cinema, câmera livre e botão de pular
  async scene(fn) {
    const tk = this.token; if (this.state === 'pause') await this.until(() => true); if (tk !== this.token) return; this.state = 'cine'; UI.mode('cine'); Input.reset(); await this.until(() => true); if (tk === this.token) await fn(); if (tk !== this.token) return;
    UI.place(null); this.cine = null; this.skipping = false; this.P.ch.lookY = 0; this.state = 'play'; UI.mode('play'); this.camReset = true; Input.reset();
  },
  // abertura de cada fase: o lugar, a ameaça e Caio
  opening(N) {
    return this.scene(async () => {
      const L = this.L, P = this.P, s = P.pos, out = L.def.outdoor || L.def.open, eye = { x: s.x, y: s.y + 1.7, z: s.z }; let y0 = P.yaw, len = 0; for (let i = 0; i < 16; i++) { const y = P.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 16, l = L.ray(eye, { x: Math.sin(y), y: 0, z: Math.cos(y) }, 26) - Math.abs(angDiff(P.yaw, y)) * 1.5; if (l > len + 1) { len = l; y0 = y; } }
      const fx = Math.sin(y0), fz = Math.cos(y0), D = clamp(len - 1.4, 1, 17), up = out ? len < 13 || L.def.ceil ? 2.3 : 7.5 : Math.min(ceilY(L, s.x, s.z) - 0.55, 2.7), q = (k, h, sd = 0) => { const x = s.x + fx * D * k - fz * sd, z = s.z + fz * D * k + fx * sd; return [x, s.y + h, z]; };
      UI.place(N.title, N.sub); Au.play('whoosh'); this.shot({ from: q(0.05, up), to: q(0.62, out ? 2.6 : 1.7), look: q(1.3, out ? 2.2 : 1.2), look2: q(1.7, 1.3), t: 4.6, fov: 56, fov2: 48 }); await this.wait(3.8);
      const seen = this.foes.map((f) => [dist2(f.pos.x, f.pos.z, s.x, s.z), f]).filter(([d, f]) => d < 45 && !f.def.boss).sort((a, b) => a[0] - b[0]);
      for (const [, f] of seen.slice(0, 6)) { const h = { x: f.pos.x, y: f.pos.y + 1.5, z: f.pos.z }; let ok = null; for (let i = 0; i < 8 && !ok; i++) { const a = f.ch.yaw + (i % 2 ? 1 : -1) * i * 0.4; if (L.ray(h, { x: Math.sin(a), y: 0, z: Math.cos(a) }, 3.4) >= 3.3) ok = a; } if (ok === null) continue; const p = (r, a, y) => [f.pos.x + Math.sin(a) * r, f.pos.y + y, f.pos.z + Math.cos(a) * r]; Au.play(f.def.human ? 'static' : f.type === 'ear' ? 'click' : 'moan', f.pos.x, f.pos.z); this.shot({ from: p(3, ok + 0.3, 0.7), to: p(2.1, ok - 0.15, 1.5), look: p(0, 0, 1.35), t: 3.4, fov: 40, hand: 0.8 }); f.ch.lookY = 0.3; await this.wait(2.7); break; }
      const g = L.ray(eye, { x: Math.sin(P.yaw), y: 0, z: Math.cos(P.yaw) }, 3) >= 2.9 ? P.yaw : y0, c = P.ch; c.yaw = g; c.mood = -0.6; const p = (r, sd, y) => [s.x + Math.sin(g) * r - Math.cos(g) * sd, s.y + y, s.z + Math.cos(g) * r + Math.sin(g) * sd]; c.mesh.visible = true; this.shot({ from: p(2.5, 0.8, 0.7), to: p(1.5, 0.35, 1.58), look: p(0, 0, 1.2), look2: p(0, 0, 1.56), t: 3, fov: 40, hand: 0.6 }); let t = 0; await this.until((dt) => { t += dt; c.lookY = Math.sin(t * 2.2) * 0.6; return t > 2.6 || this.skipping; }); c.mood = 0; c.yaw = P.yaw;
    });
  },
  // resgate: Caio ajuda a pessoa a levantar
  async rescue(c, name, line) {
    const P = this.P, tk = this.token; if (this.state !== 'play') return; this.state = 'talk'; UI.mode('talk'); P.ch.hold(null); P.ch.speed = 0; c.stance = 'kneel'; P.ch.stance = 'kneel'; P.ch.face(c.pos.x, c.pos.z); c.face(P.pos.x, P.pos.z);
    const m = { x: (P.pos.x + c.pos.x) / 2, z: (P.pos.z + c.pos.z) / 2 }, b = this.side(P.pos, c.pos, 3); this.shot({ from: [m.x + b.x * 3, P.pos.y + 0.9, m.z + b.z * 3], to: [m.x + b.x * 2.65, P.pos.y + 1.5, m.z + b.z * 2.65], look: [m.x, P.pos.y + 0.7, m.z], look2: [m.x, P.pos.y + 1.35, m.z], t: 2.4, fov: 44, hand: 0.7 });
    await this.wait(0.7); P.ch.stance = null; c.stance = null; Au.play('groan', c.pos.x, c.pos.z); await this.wait(0.6); this.actors.vitima = c; await this.say('vitima', line, { name, vo: c.look.female ? 220 : 140 }); delete this.actors.vitima; if (tk !== this.token) return; this.cine = null; this.skipping = false; this.state = 'play'; UI.mode('play'); this.camReset = true; Input.reset(); UI.toast(`${name} foi para o abrigo`, 'Aliados: ' + this.run.rescued.length);
  },
  // lado livre para filmar duas pessoas de perfil
  side(a, b, R) { const l = dist2(a.x, a.z, b.x, b.z) || 1, x = -(b.z - a.z) / l, z = (b.x - a.x) / l, o = { x: (a.x + b.x) / 2, y: (a.y || 0) + 1.4, z: (a.z + b.z) / 2 }, f = (s) => this.L.ray(o, { x: x * s, y: 0, z: z * s }, R + 0.3); const s = f(1) >= f(-1) ? 1 : -1, k = Math.min(1, Math.max(0.4, f(s) - 0.25) / R); return { x: x * s * k, z: z * s * k, free: k }; },
  frameOn(who, other) { // plano por cima do ombro, com variações para a conversa não ficar parada
    const a = this.actors[who], b = other && this.actors[other]; this.cut = (this.cut || 0) + 1;
    if (b && b !== a && this.cut % 4 === 0) { const l = dist2(a.pos.x, a.pos.z, b.pos.x, b.pos.z), R = 1.5 + l * 0.75; if (l < 5) { const s = this.side(a.pos, b.pos, R); if (s.free > 0.85) { const m = { x: (a.pos.x + b.pos.x) / 2, y: (a.pos.y + b.pos.y) / 2, z: (a.pos.z + b.pos.z) / 2 }, k = (r, sh, y) => [m.x + s.x * r + s.z * sh, m.y + y, m.z + s.z * r - s.x * sh]; this.shot({ from: k(R, -0.35, 1.5), to: k(R * 0.86, 0.3, 1.45), look: k(0, 0, 1.3), t: 8, fov: 42, hand: 0.5 }); return; } } } const h = a.headPos(tv).clone(); let dx, dz; if (b && b !== a) { const o = b.headPos(tv2); dx = o.x - h.x; dz = o.z - h.z; } else { dx = Math.sin(a.yaw); dz = Math.cos(a.yaw); } const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const sd = who === 'caio' ? 1 : -1; let best = null; for (const [ang, R] of [[0.5 * sd, 1.55], [-0.5 * sd, 1.55], [0.15, 1.3], [0.9 * sd, 1.2], [-0.9 * sd, 1.2]]) { const c = Math.cos(ang), s = Math.sin(ang), x = dx * c + dz * s, z = -dx * s + dz * c, d = { x, y: 0.03, z }; const free = this.L.ray(h, d, R); if (!best || free > best[0] + 0.25) best = [free, x, z]; if (free >= R) break; }
    const R = Math.min(best[0], this.cut % 3 === 2 ? 1.12 : 1.55), p = new V3(h.x + best[1] * R, h.y + 0.05, h.z + best[2] * R), rx = -best[2], rz = best[1];
    this.shot({ from: p, to: p.clone().add(new V3(rx * 0.16 * (this.cut % 2 ? 1 : -1) - best[1] * 0.14, 0.02, rz * 0.16 * (this.cut % 2 ? 1 : -1) - best[2] * 0.14)), look: h.clone().add(new V3(rx * 0.12 * sd, -0.06, rz * 0.12 * sd)), t: 7, fov: 40, hand: 0.5 });
  },
  shot(o) { const v = (a) => a && (Array.isArray(a) ? new V3(...a) : a); const from = v(o.from), look = v(o.look); this.cine = { from, to: v(o.to) || from, look, look2: v(o.look2) || look, t: 0, dur: o.t || 5, fov: o.fov || 45, fov2: o.fov2 || o.fov || 45, hand: o.hand || 0, ease: o.ease !== false }; },
  actor(name, look, x, z, yaw = 0, stance = null, o = {}) { const c = new Char(typeof look === 'string' ? LOOKS[look] : look, o); c.stance = stance; c.set(x, (o.y || 0) + this.L.h(x, z), z, yaw); this.L.scene.add(c.mesh); if (o.hold) c.hold(o.hold); c.snap(); if (name) this.actors[name] = c; const n = { ch: c, name, fixed: true }; this.npcs.push(n); return c; },
  remove(n) { this.L.scene.remove(n.ch.mesh); this.npcs = this.npcs.filter((x) => x !== n); this.inter = this.inter.filter((i) => i.npc !== n); if (this.follow === n) this.follow = null; },
  dropActor(name) { const n = this.npcs.find((q) => q.name === name); if (n) this.remove(n); delete this.actors[name]; },
  walk(name, pts, v = 1.5) { const n = this.npcs.find((q) => q.name === name); n.path = pts.map((p) => this.pt(p)); n.v = v; return this.until(() => !n.path || !n.path.length || this.skipping); },
  ally(name) { const n = this.npcs.find((q) => q.name === name); n.ch.stance = null; n.fixed = false; n.cd = 0; this.follow = n; n.ch.hold('pipe'); return n; },
  victim(x, z, name) {
    const looks = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], c = this.actor(null, looks[(name.length + x | 0) % 6], x, z, hash2(x, z) * 6, 'floor'), n = this.npcs[this.npcs.length - 1]; n.vic = name;
    this.addUse({ at: { x, z }, label: `Tratar ${name}`, hold: 3, npc: n, victim: true, once: true, act: 'kneel', fn: () => { this.run.rescued.push(name); this.run.time += 0; c.stance = null; c.face(this.P.pos.x, this.P.pos.z); Au.play('ok'); const line = pick(['Obrigado. Achei que ninguém viria.', 'Eu consigo andar. Vou para o abrigo.', 'Você é da ambulância? Graças a Deus.']); n.leave = 5; if (!this.foes.some((f) => !f.dead && f.aware() && dist2(f.pos.x, f.pos.z, x, z) < 16) && !this.hordeOn) this.rescue(c, name, line); else { UI.toast(`${name} foi para o abrigo`, 'Aliados: ' + this.run.rescued.length); UI.sub('vitima', line, false, name); UI.type(999); setTimeout(() => UI.subIf('vitima'), 2600); } this.onRescue && this.onRescue(name); } });
  },
  item(kind, x, z) { const b = new Geo(), c = { med: ['#e8e4da', '#d1452c'], ammo: ['#5d6b3c', '#d8b13a'], bottle: ['#4b8f5c', '#4b8f5c'], parts: ['#8d9296', '#5e6468'], molo: ['#b8792c', '#e8e4da'] }[kind]; const a = (x, y, z, w, h, d, k) => b.box(x, y, z, w, h, d, col(k), { bottom: 1, ao: 0.85 }); if (kind === 'med') { a(0, 0, 0, 0.42, 0.24, 0.3, c[0]); a(0, 0.24, 0, 0.2, 0.012, 0.06, c[1]); a(0, 0.24, 0, 0.06, 0.013, 0.2, c[1]); } else if (kind === 'ammo') { a(0, 0, 0, 0.34, 0.2, 0.22, c[0]); a(0, 0.2, 0, 0.3, 0.02, 0.05, c[1]); } else if (kind === 'parts') { a(0, 0, 0, 0.4, 0.08, 0.3, c[1]); a(-0.08, 0.08, 0, 0.14, 0.14, 0.14, c[0]); a(0.1, 0.08, 0.05, 0.1, 0.07, 0.18, '#b7472f'); } else for (let i = 0; i < 2; i++) { a(i * 0.13 - 0.06, 0, i * 0.08, 0.09, 0.2, 0.09, c[0]); a(i * 0.13 - 0.06, 0.2, i * 0.08, 0.04, 0.1, 0.04, c[1]); }
    const m = new THREE.Mesh(b.build(), Mat.gloss); m.position.set(x, this.L.h(x, z) + 0.02, z); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Mat.sprite, color: kind === 'med' ? '#ff8f7a' : '#ffe0a0', opacity: 0.35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.9); s.position.y = 0.2; m.add(s); this.L.scene.add(m); this.items.push({ kind, x, z, m }); },
  spawn(type, x, z, o = {}) { if (this.foes.filter((f) => !f.dead).length > (Q.low ? 18 : 28) && !FOES[type].boss) return null; const f = new Foe(this, type, x, z, o); this.foes.push(f); return f; },
  // horda contínua: mantém n infectados vivos vindo dos pontos dados
  horde(o) { this.hordeOn = Object.assign({ n: 6, every: 2, t: 0, left: Infinity, types: ['recent', 'gray'], pts: this.L.at['@'] || [] }, o); },
  alive() { return this.foes.filter((f) => !f.dead).length; },
  // ---------- barulho ----------
  noise(x, z, r, who = 'player') {
    if (who === 'player') { this.noiseLv = Math.max(this.noiseLv, r); const h = r > 7 ? r * 0.42 : 0; this.heat = Math.min(110, this.heat + h); }
    for (const f of this.foes) if (!f.dead && !f.def.human) { const d = dist2(x, z, f.pos.x, f.pos.z), k = f.type === 'ear' || f.type === 'first' ? 1.5 : 1; if (d < r * k) f.hear(x, z, r); }
    if (r >= 9) for (const f of this.foes) if (!f.dead && f.def.human && dist2(x, z, f.pos.x, f.pos.z) < r) f.hear(x, z, r);
  },
  gate(at, horiz, w = 4, hp = 220, label = 'barricada') { // barricada destrutível e reparável
    const p = this.pt(at), L = this.L, g = { x: p.x, z: p.z, hp, max: hp, label }; g.box = L.solid(p.x, p.z, horiz ? w : 0.5, horiz ? 0.5 : w, 2.2, { gate: g }); g.m = L.mesh('wood', (G) => { for (let i = 0; i < 6; i++) G.box(horiz ? 0 : 0, 0.15 + i * 0.36, 0, horiz ? w : 0.12, 0.26, horiz ? 0.12 : w, mulc(col('#a8845a'), 0.75 + hash2(i, w) * 0.4), { uv: 2, bottom: 1, ry: (hash2(i, 4) - 0.5) * 0.04 }); for (const s of [-0.4, 0, 0.4]) G.box(horiz ? s * w : 0.1, 0, horiz ? 0.1 : s * w, 0.18, 2.3, 0.14, col('#7c5d3a'), {}); }); g.m.position.set(p.x, L.h(p.x, p.z), p.z);
    g.hit = (d) => { if (!g.box.on) return; g.hp -= d; Au.play('bang', g.x, g.z); this.fx.burst(g.x, 1.2, g.z, 5, '#a8845a', 2); if (g.hp <= 0) { g.box.on = false; g.m.visible = false; Au.play('boom', g.x, g.z); UI.toast(`Uma ${label} caiu!`); } }; 
    this.addUse({ at: p, r: 2.3, label: `Consertar ${label}`, hold: 1.6, when: () => g.hp < g.max * 0.85, act: 'type', fn: () => { g.hp = Math.min(g.max, g.hp + g.max * 0.5); g.box.on = true; g.m.visible = true; Au.play('clank'); this.noise(g.x, g.z, 6); } });
    (L.gates = L.gates || []).push(g); return g;
  },
  door(at, horiz, o = {}) { const p = this.pt(at), L = this.L, w = o.w || 2, h = o.h || 3.4, d = { x: p.x, z: p.z }; d.box = L.solid(p.x, p.z, horiz ? w : 0.3, horiz ? 0.3 : w, h); d.m = L.mesh('metal', (G) => { G.box(0, 0, 0, horiz ? w : 0.16, h, horiz ? 0.16 : w, col(o.c || '#7d8a90'), { uv: 2, bottom: 1 }); G.box(0, 1, 0, horiz ? w * 0.96 : 0.2, 0.25, horiz ? 0.2 : w * 0.96, col('#c9a22e'), { ao: 1 }); }); d.m.position.set(p.x, L.h(p.x, p.z), p.z); L.navBuild(); d.open = (quiet) => { if (!d.box.on) return; d.box.on = false; L.navBuild(); if (quiet) { d.m.visible = false; return; } Au.play('door', p.x, p.z); let t = 0; L.updaters.push((dt) => { t += dt; d.m.position.y = L.h(p.x, p.z) + Math.min(t * 2.5, h - 0.1); if (t > 3) d.m.visible = false; }); }; return d; },
  after(s, fn) { let t = 0; const tk = this.token; this.until((dt) => (t += dt) >= s).then(() => tk === this.token && fn()); },
  boom(x, z, r, dmg, kind = 'fire') { for (const f of this.foes) { const d = dist2(x, z, f.pos.x, f.pos.z); if (!f.dead && d < r) f.hurt(dmg * (1 - d / r * 0.5), { kind, x, z, down: true }); } },
  // ---------- quadro ----------
  frame(dt) {
    const L = this.L; if (!L) { Input.end(); return; }
    if (Input.hit.pause && ['play', 'talk', 'cine'].includes(this.state)) { UI.pause(); }
    this.avg = lerp(this.avg, dt * 1000, 0.03); if (this.state === 'play' && this.avg > 30 && this.pr > 0.7 && !this.manual) { this.pr = Math.max(0.7, this.pr * 0.88); this.avg = 18; this.resize(); }
    else if (this.state === 'play' && this.avg > 32 && !this.manual && !LEVE.value) { LEVE.value = 1; this.avg = 18; } // último recurso: materiais sem relevo
    if (this.state !== 'pause' && this.state !== 'choice') {
      this.time += dt; const g = dt * this.slow;
      if (this.state === 'play') { this.run.time += dt; this.update(g); }
      for (const n of this.npcs) this.npc(n, g);
      if (this.state !== 'play') this.P.ch.update(g);
      if (this.state !== 'play' && this.state !== 'menu') for (const f of this.foes) f.ch.update(this.state === 'talk' ? 0 : g); Au.tick(dt);
      const W = this.waiters; for (let i = 0; i < W.length; i++) { const w = W[i]; if (w.done) continue; if (w.fn(g)) { w.done = true; w.res(); } } this.waiters = this.waiters.filter((w) => !w.done);
      for (const u of L.updaters) u(g, this);
      this.fx.update(g, this); this.camera(dt); const f = this.cine ? this.cam.position : this.P.pos; L.updLights(dt, f.x, f.z); if (L.dome) L.dome.position.copy(this.cam.position);
      UI.frame(dt);
    }
    this.r.render(L.scene, this.cam); Input.end();
  },
  update(dt) {
    this.P.update(dt); for (const f of this.foes) f.update(dt); this.foes = this.foes.filter((f) => !f.gone);
    this.heat = Math.max(0, this.heat - dt * 1.6); this.noiseLv = Math.max(0, this.noiseLv - dt * 16);
    const H = this.hordeOn; if (H && H.left > 0 && (H.t -= dt) <= 0 && this.alive() < H.n) { H.t = H.every; const P = this.P.pos, far = H.pts.filter((p) => dist2(p.x, p.z, P.x, P.z) > 12); const p = pick(far.length ? far : H.pts); if (p && this.spawn(pick(H.types), p.x + rnd(-0.6, 0.6), p.z + rnd(-0.6, 0.6), { hunt: true })) H.left--; }
    if (this.heat >= 100 && !this.L.def.quiet) { this.heat = 35; const P = this.P.pos, c = (this.L.at['@'] || []).filter((p) => dist2(p.x, p.z, P.x, P.z) > 11).sort((a, b) => dist2(a.x, a.z, P.x, P.z) - dist2(b.x, b.z, P.x, P.z)); if (c.length) { UI.toast('O barulho atraiu mais infectados'); Au.play('growl'); for (let i = 0; i < 3 + Opt.diff; i++) { const p = c[i % Math.min(2, c.length)]; this.spawn(pick(['recent', 'gray', 'gray']), p.x + rnd(-1, 1), p.z + rnd(-1, 1), { hunt: true }); } } }
    // música de tensão
    let th = 0; for (const f of this.foes) if (!f.dead && f.aware()) th += f.def.boss ? 1 : 0.28; this.th = damp(this.th || 0, clamp(th), 1.2, dt); if (Math.abs(this.th - Au.tension) > 0.06) Au.tense(this.th);
    for (const it of this.items) { it.m.rotation.y += dt; if (dist2(it.x, it.z, this.P.pos.x, this.P.pos.z) < 1.15) { it.got = true; this.L.scene.remove(it.m); const v = this.run.inv, n = { med: ['Curativo', 1], ammo: ['Munição', 8], bottle: ['Garrafa', 2], molo: ['Molotov', 1], parts: ['Peças', 5] }[it.kind]; v[it.kind === 'ammo' ? 'ammo' : it.kind] += n[1]; Au.play('pick'); UI.toast(`${n[0]} +${n[1]}`); UI.hud(); } }
    this.items = this.items.filter((i) => !i.got);
    for (const F of this.fires) { F.t -= dt; F.k = (F.k || 0) - dt; if (F.k <= 0) { F.k = 0.4; for (const f of this.foes) if (!f.dead && dist2(F.x, F.z, f.pos.x, f.pos.z) < 2.4) f.hurt(16, { kind: 'fire', x: F.x, z: F.z }); if (dist2(F.x, F.z, this.P.pos.x, this.P.pos.z) < 1.7) this.P.hurt(5, F.x, F.z); } } this.fires = this.fires.filter((F) => F.t > 0 || (F.L && (F.L.on = false)));
  },
  npc(n, dt) {
    const c = n.ch, L = this.L, P = this.P.pos;
    if (n.leave) { if (this.state === 'play') n.leave -= dt; if (n.leave < 3) { const f = L.field(...Object.values(this.L.at.S ? this.L.at.S[0] : P)); const s = L.step(f, c.pos.x, c.pos.z); if (s) { c.speed = 2.4; c.pos.x += s.x * 2.4 * dt; c.pos.z += s.z * 2.4 * dt; c.yaw = dampAng(c.yaw, Math.atan2(s.x, s.z), 8, dt); } } if (n.leave <= 0 || dist2(c.pos.x, c.pos.z, P.x, P.z) > 14) { this.remove(n); return; } }
    else if (n.path && n.path.length) { const p = n.path[0], d = dist2(p.x, p.z, c.pos.x, c.pos.z); if (d < 0.25 || this.skipping) { if (this.skipping) { const e = n.path[n.path.length - 1]; c.pos.x = e.x; c.pos.z = e.z; n.path = []; } else n.path.shift(); if (!n.path.length) c.speed = 0; } else { const x = (p.x - c.pos.x) / d, z = (p.z - c.pos.z) / d; c.speed = n.v; c.pos.x += x * n.v * dt; c.pos.z += z * n.v * dt; c.yaw = dampAng(c.yaw, Math.atan2(x, z), 9, dt); } }
    else if (n.fixed && this.state === 'play' && !c.look.infected) { n.it = (n.it || rnd(3)) - dt; if (n.it <= 0) { n.it = rnd(2, 5); n.lk = rnd(-0.6, 0.6); if (n.beat && !n.path) { const b = n.beat; n.bi = ((n.bi || 0) + 1) % b.length; n.path = [this.pt(b[n.bi])]; n.v = 1.1; } } c.lookY = damp(c.lookY, dist2(c.pos.x, c.pos.z, P.x, P.z) < 3.2 ? clamp(angDiff(c.yaw, Math.atan2(P.x - c.pos.x, P.z - c.pos.z)), -0.9, 0.9) : n.lk || 0, 3, dt); if (n.path && !n.path.length) n.path = null; }
    else if (!n.fixed && this.state === 'play') { // parceiro que acompanha e ajuda a lutar
      n.cd -= dt; let tgt = null, bd = 7; for (const f of this.foes) if (!f.dead && !f.def.boss && f.aware()) { const d = dist2(f.pos.x, f.pos.z, c.pos.x, c.pos.z); if (d < bd && dist2(f.pos.x, f.pos.z, P.x, P.z) < 10) { bd = d; tgt = f; } } const g = tgt ? tgt.pos : P, d = dist2(g.x, g.z, c.pos.x, c.pos.z), want = tgt ? 1.4 : 2.6; let v = 0;
      if (d > want) { const s = d < 3 ? { x: (g.x - c.pos.x) / d, z: (g.z - c.pos.z) / d } : L.step(L.field(g.x, g.z), c.pos.x, c.pos.z); if (s) { v = d > 5 ? 5.4 : 3.2; c.pos.x += s.x * v * dt; c.pos.z += s.z * v * dt; c.yaw = dampAng(c.yaw, Math.atan2(s.x, s.z), 9, dt); } if (d > 26 && !tgt) { const q = L.nearest(P.x - Math.sin(this.P.yaw) * 4, P.z - Math.cos(this.P.yaw) * 4); c.pos.x = q.x; c.pos.z = q.z; } } else if (tgt && n.cd <= 0) { n.cd = 1.2; c.do('swing' + (Math.random() * 2 | 0), 0.5); c.face(g.x, g.z); tgt.hurt(22, { kind: 'melee', x: c.pos.x, z: c.pos.z }); Au.play('hit', g.x, g.z); }
      c.speed = damp(c.speed, v, 10, dt); c.crouch = damp(c.crouch, this.P.crouch && !tgt ? 1 : 0, 8, dt); L.collide(c.pos, 0.3, c.pos.y);
    }
    if (!n.air) c.pos.y = damp(c.pos.y, L.h(c.pos.x, c.pos.z) + (n.dy || 0), n.fixed && !n.path ? 0 : 16, dt); c.update(dt);
  },
  camera(dt) {
    const c = this.cam, P = this.P; this.shake = Math.max(0, this.shake - dt * 1.8); const sh = this.shake * this.shake * 0.14;
    if (this.cine) { const s = this.cine; s.t += dt; const q = s.ease ? smooth(s.t / s.dur) : clamp(s.t / s.dur), h = s.hand, t = this.time; c.position.lerpVectors(s.from, s.to, q); tv.lerpVectors(s.look, s.look2, q); if (h) { c.position.x += (Math.sin(t * 3.1) + Math.sin(t * 7.3) * 0.5) * 0.02 * h; c.position.y += (Math.sin(t * 4.3) + Math.sin(t * 9.1) * 0.4) * 0.018 * h; } c.position.x += rnd(-sh, sh); c.position.y += rnd(-sh, sh); c.lookAt(tv); if (h) c.rotateZ(Math.sin(t * 2.3) * 0.012 * h); const f = lerp(s.fov, s.fov2, q) * (c.aspect < 1 ? 1.35 : 1); if (Math.abs(c.fov - f) > 0.05) { c.fov = f; c.updateProjectionMatrix(); } this.torchAt(dt); return; }
    const am = P.ch.aim, run = clamp((P.ch.speed - 4) / 2), dist = lerp(this.L.def.camDist || 3.1, 1.55, am) + run * 0.35, sy = P.yaw, fx = Math.sin(sy), fz = Math.cos(sy), rx = -fz, rz = fx; this.camH = damp(this.camH || 1.55, P.crouch ? 1.12 : 1.58, 9, dt); this.camY = this.camReset ? P.pos.y : damp(this.camY === undefined ? P.pos.y : this.camY, P.pos.y, 14, dt); this.camReset = false;
    const py = this.camY + this.camH, cp = Math.cos(P.pitch), spi = Math.sin(P.pitch), sd = lerp(0.46, 0.5, am) * (c.aspect < 1 ? 0.6 : 1), piv = { x: P.pos.x, y: py, z: P.pos.z }; const s0 = this.L.ray(piv, { x: rx, y: 0, z: rz }, sd + 0.22, 0.08) - 0.22, s = clamp(s0, 0, sd); piv.x += rx * s; piv.z += rz * s;
    const d = { x: -fx * cp, y: spi, z: -fz * cp }; let free = Math.max(0.35, this.L.ray(piv, d, dist + 0.25, 0.1) - 0.25); const cd0 = this.camD || free; this.camD = free < cd0 ? free : damp(cd0, free, 5, dt); P.ch.mesh.visible = this.camD > 0.62;
    c.position.set(piv.x + d.x * this.camD + rnd(-sh, sh), piv.y + d.y * this.camD + rnd(-sh, sh), piv.z + d.z * this.camD); c.rotation.set(0, 0, 0); tv.set(c.position.x + fx * cp, c.position.y - spi, c.position.z + fz * cp); c.lookAt(tv); const wob = P.bit > 0 ? Math.sin(this.time * 1.6) * 0.018 : 0; if (wob) c.rotateZ(wob);
    const f = lerp(62, 48, am) + run * 5 + (c.aspect < 1 ? 12 : 0); if (Math.abs(c.fov - f) > 0.1) { c.fov = damp(c.fov, f, 10, dt); c.updateProjectionMatrix(); } this.torchAt(dt);
  },
  torchAt(dt) { this.fill.intensity = damp(this.fill.intensity, this.cine && this.cine.fov < 47 ? 2.6 : 0, 8, dt); this.fill.position.copy(this.cam.position); this.fill.position.y += 0.7; const t = this.torch, P = this.P, on = P.light && this.state !== 'cine' && P.ch.mesh.parent; const I = Q.low ? 60 : 78; t.intensity = damp(t.intensity, on ? I * (P.bit > 0 && hash2(this.time * 9 | 0, 3) < 0.06 ? 0.4 : 1) : 0, 20, dt); const y = this.cine ? P.ch.yaw : P.yaw, p = this.cine ? 0 : P.pitch, fx = Math.sin(y), fz = Math.cos(y); t.position.set(P.pos.x - fz * 0.25 + fx * 0.25, P.pos.y + (P.crouch ? 1.05 : 1.45), P.pos.z + fx * 0.25 + fz * 0.25); t.target.position.set(t.position.x + fx * 6, t.position.y - Math.sin(p) * 6 - 0.35, t.position.z + fz * 6); this.flash.intensity = damp(this.flash.intensity, 0, 22, dt); },
  lose(why) { if (this.state === 'dead') return; this.state = 'dead'; this.P.ch.stance = 'dead'; Au.play('sting'); Au.play('die'); Au.play('fall'); buzz([90, 60, 160]); { const p = this.P.pos, h = this.L.def.outdoor ? 4.2 : Math.min(ceilY(this.L, p.x, p.z) - 0.4, 3), c = this.cam.position.clone(); this.shot({ from: c, to: [p.x + (c.x - p.x) * 0.25, p.y + h, p.z + (c.z - p.z) * 0.25], look: [p.x, p.y + 1, p.z], look2: [p.x, p.y + 0.2, p.z], t: 3.4, fov: 52, hand: 0.6 }); } Au.tense(0); UI.dead(why); },
};

// ---------- jogador ----------
class Player {
  constructor(G, look) { this.G = G; this.ch = new Char(LOOKS[look || 'caio']); this.pos = this.ch.pos; this.yaw = 0; this.pitch = 0.12; this.max = 100; this.hp = 100; this.st = 100; this.light = false; this.crouch = false; this.bit = 0; this.cd = 0; this.combo = 0; this.inv = 0; this.stepT = 0; this.vx = this.vz = 0; this.reT = 0; this.useT = 0; this.hurtT = 0; this.fireCd = 0; }
  stats() { const u = this.G.run.up; this.max = 100 + (u.horta || 0) * 20; this.hp = this.max; this.light = !!this.G.L.def.torch; this.weapon(); }
  weapon() { const v = this.G.run.inv; this.ch.hold(this.ch.aim > 0.4 && v.gun ? (this.G.run.up.sil ? 'gunsil' : 'gun') : v.pipe ? 'pipe' : null); }
  place(x, z, yaw) { this.pos.set(x, this.G.L.h(x, z), z); this.okx = undefined; this.yaw = this.ch.yaw = yaw; this.pitch = 0.12; this.vx = this.vz = 0; this.G.camReset = true; this.G.camD = undefined; this.ch.snap(); }
  hurt(d, x, z, bite) {
    const G = this.G; if (this.inv > 0 || G.state !== 'play' || this.god) return false; d *= [0.45, 1, 1.45][Opt.diff]; this.hp -= d; this.inv = 0.45; this.hurtT = 6; this.useT = 0; if (this.ch.act && this.ch.act.name === 'heal') this.ch.act = null; this.ch.do('hit', 0.35); G.shake = 0.8; Au.play('hurt'); buzz(45); UI.hurt(Math.atan2(x - this.pos.x, z - this.pos.z) - this.yaw); G.fx.burst(this.pos.x, this.pos.y + 1.2, this.pos.z, 8, '#5a0d10', 2.4);
    if (bite) { this.bit = 40; Au.play('bite'); if (!G.run.flags.biteTip) { G.run.flags.biteTip = 1; UI.tip('Mordidas não transformam Caio, mas embaçam a visão e atraem infectados por um tempo.'); } }
    if (this.hp <= 0) { this.hp = 0; G.lose(bite ? 'A mordida foi funda demais.' : 'Caio não resistiu aos ferimentos.'); } return true;
  }
  update(dt) {
    const G = this.G, L = G.L, I = Input, v = G.run.inv, c = this.ch, busy = c.act && ['roll', 'swing0', 'swing1', 'swing2', 'heal', 'throw', 'inject'].includes(c.act.name);
    const sens = 0.0021 * Opt.sens * (c.aim > 0.5 ? 0.6 : 1); this.yaw -= I.mx * sens; this.pitch = clamp(this.pitch + I.my * sens * (Opt.invert ? -1 : 1), -0.75, 1.05);
    const k = I.keys; let mx = I.jx, my = -I.jy; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), wx = fx * my - fz * mx, wz = fz * my + fx * mx, moving = ml > 0.1;
    this.inv = Math.max(0, this.inv - dt); this.cd -= dt; this.fireCd -= dt; this.hurtT -= dt; if (this.bit > 0) { const o = this.bit; this.bit -= dt; if ((o / 8 | 0) !== (this.bit / 8 | 0)) G.noise(this.pos.x, this.pos.z, 9, 'bite'); } if (this.hurtT <= 0 && this.hp < this.max * 0.35) this.hp += dt * 2;
    if (I.took('light')) { this.light = !this.light; Au.play('ui'); } if (I.took('crouch')) { this.crouch = !this.crouch; }
    // correr, mirar
    const touchFire = k.shoot && v.gun; let aim = touchFire && !busy; const run = moving && !this.crouch && !aim && I.run && this.st > 2 && !this.tired; if (moving && I.run && this.crouch) this.crouch = false;
    if (run) { this.st -= dt * 13; if (this.st <= 3) this.tired = true; } else { this.st = Math.min(100, this.st + dt * (moving ? 13 : 22)); if (this.st > 28) this.tired = false; }
    if (touchFire) { let b = null, bd = 1e9; for (const f of G.foes) if (!f.dead) { const d = dist2(f.pos.x, f.pos.z, this.pos.x, this.pos.z), a = Math.abs(angDiff(this.yaw, Math.atan2(f.pos.x - this.pos.x, f.pos.z - this.pos.z))); if (d < 24 && a < 1.3 && d + a * 9 < bd && L.sees(this.pos.x, this.pos.y + 1.5, this.pos.z, f.pos.x, f.pos.y + 1.2, f.pos.z)) { bd = d + a * 9; b = f; } } if (b) { const cy = Math.atan2(b.pos.x - G.cam.position.x, b.pos.z - G.cam.position.z), dd = dist2(b.pos.x, b.pos.z, G.cam.position.x, G.cam.position.z); this.yaw = dampAng(this.yaw, cy, 14, dt); this.pitch = damp(this.pitch, Math.atan2(G.cam.position.y - (b.pos.y + 1.25 * b.ch.mesh.scale.x), dd), 14, dt); } this.lockT = b; }
    c.aim = damp(c.aim, aim ? 1 : 0, 13, dt); c.aimPitch = this.pitch; this.weapon();
    // esquiva
    if (I.took('dodge') && !busy && this.st > 16) { this.st -= 20; c.do('roll', 0.55); this.inv = 0.42; this.rd = moving ? [wx / Math.min(1, ml), wz / Math.min(1, ml)] : [Math.sin(c.yaw), Math.cos(c.yaw)]; const l = Math.hypot(...this.rd); this.rd = [this.rd[0] / l, this.rd[1] / l]; Au.play('roll'); G.noise(this.pos.x, this.pos.z, 4); this.crouch = false; }
    let sp = moving ? (this.crouch ? 1.5 : run ? 5.3 : aim ? 1.7 : 3) * Math.min(1, ml) : 0; if (this.useT > 0 || (c.act && ['heal', 'swing2', 'throw', 'inject'].includes(c.act.name))) sp *= 0.12; else if (c.act && c.act.name.startsWith('swing')) sp *= 0.45; if (this.reT > 0) sp *= 0.75;
    let tx = wx * sp / (Math.min(1, ml) || 1), tz = wz * sp / (Math.min(1, ml) || 1); if (c.act && c.act.name === 'roll') { const q = 1 - c.act.t / 0.6; tx = this.rd[0] * (3 + 5 * q); tz = this.rd[1] * (3 + 5 * q); this.vx = tx; this.vz = tz; }
    this.vx = damp(this.vx, tx, 13, dt); this.vz = damp(this.vz, tz, 13, dt); this.pos.x += this.vx * dt; this.pos.z += this.vz * dt; L.collide(this.pos, 0.32, this.pos.y); L.keep(this); const gy = L.h(this.pos.x, this.pos.z); this.pos.y = damp(this.pos.y, gy, 18, dt);
    const real = Math.hypot(this.vx, this.vz); c.speed = real; c.crouch = damp(c.crouch, this.crouch ? 1 : 0, 11, dt);
    if (c.act && c.act.name === 'roll') c.yaw = Math.atan2(this.rd[0], this.rd[1]); else if (aim) c.yaw = dampAng(c.yaw, this.yaw, 18, dt); else if (real > 0.4 && !(c.act && c.act.name.startsWith('swing'))) c.yaw = dampAng(c.yaw, Math.atan2(this.vx, this.vz), 12, dt); c.lookY = aim ? 0 : clamp(angDiff(c.yaw, this.yaw), -0.9, 0.9) * (Math.abs(angDiff(c.yaw, this.yaw)) < 2 ? 0.7 : 0);
    // passos e barulho
    if (real > 0.6 && !(c.act && c.act.name === 'roll')) { this.stepT -= dt * real; if (this.stepT <= 0) { this.stepT = run ? 1.75 : 1.25; const wet = L.def.fleshy ? 1.25 : 1; G.noise(this.pos.x, this.pos.z, (this.crouch ? 1 : run ? 9.5 : 4.5) * wet); Au.play(this.crouch ? 'softstep' : 'step'); } }
    // ações
    const act = I.took('attack'), fire = touchFire && c.aim > 0.75; if (fire && this.fireCd <= 0 && this.reT <= 0) this.shoot(); else if (act && !aim && !busy && this.cd <= 0 && this.useT <= 0) this.melee();
    if (this.reT > 0) { this.reT -= dt; if (this.reT <= 0) { const n = Math.min(this.mag() - v.clip, v.ammo); v.clip += n; v.ammo -= n; UI.hud(); } } if (I.took('reload') && v.gun && v.clip < this.mag() && v.ammo > 0 && this.reT <= 0) this.reload();
    if (I.took('heal') && !busy) { if (v.med > 0 && this.hp < this.max - 1) { c.do('heal', 1.3); Au.play('heal'); const tk = G.token; let t = 0; G.waiters.push({ fn: (d) => { t += d; if (t > 1.25) { if (c.act && c.act.name !== 'heal' && c.act.name === 'hit') return true; v.med--; this.hp = Math.min(this.max, this.hp + 45 + (G.run.up.enf || 0) * 15); this.bit = Math.min(this.bit, 6); Au.play('ok'); UI.hud(); return true; } return this.hurtT > 5.95; }, res() {} }); } else if (v.med <= 0) UI.toast('Sem curativos'); }
    if (I.took('bottle') && !busy) { if (v.bottle > 0) this.throwIt('bottle'); else UI.toast('Sem garrafas'); } if (I.took('molotov') && !busy) { if (v.molo > 0) this.throwIt('molo'); else UI.toast('Sem molotov'); }
    this.interact(dt, busy); c.update(dt);
    if (this.hp < 28 && (this.hb = (this.hb || 0) - dt) <= 0) { this.hb = 0.95; Au.play('heart'); }
  }
  mag() { return 8 + (this.G.run.up.mag || 0) * 4; }
  reload() { this.reT = 1.25; this.ch.do('reload', 1.2); Au.play('reload'); }
  melee() {
    const G = this.G, v = G.run.inv, c = this.ch; let b = null, bs = 1e9; const R = v.pipe ? 2.15 : 1.75; const want = Math.hypot(this.vx, this.vz) > 0.5 ? c.yaw : this.yaw;
    for (const f of G.foes) if (!f.dead) { const d = dist2(f.pos.x, f.pos.z, this.pos.x, this.pos.z) - f.rad + 0.35, a = Math.abs(angDiff(want, Math.atan2(f.pos.x - this.pos.x, f.pos.z - this.pos.z))); if (d < R + 0.7 && a < 1.7 && d + a < bs && Math.abs(f.pos.y - this.pos.y) < 1.2) { bs = d + a; b = f; } }
    if (b) c.yaw = Math.atan2(b.pos.x - this.pos.x, b.pos.z - this.pos.z); else c.yaw = this.yaw;
    const behind = b && Math.abs(angDiff(b.ch.yaw, c.yaw)) < 1.15, steal = b && !b.aware() && !b.def.boss && (behind || this.crouch || b.down > 0);
    if (steal && b.type !== 'shell') { c.do('swing2', 0.6); this.cd = 0.6; this.later(0.28, () => { if (!b.dead) { Au.play('crack', b.pos.x, b.pos.z); buzz(40); G.slow = 0.35; let q = 0; G.waiters.push({ fn: (d) => (q += d) > 0.16 && (G.slow = 1, true), res() {} }); b.hurt(999, { kind: 'melee', x: this.pos.x, z: this.pos.z, silent: true }); G.noise(this.pos.x, this.pos.z, 2.5); } }); return; }
    const n = this.combo = this.cd > -0.55 ? (this.combo + 1) % 3 : 0, heavy = n === 2, dur = heavy ? 0.62 : 0.44; c.do('swing' + n, dur); this.cd = dur * 0.86; this.st = Math.max(0, this.st - (heavy ? 9 : 5)); Au.play('swing'); const base = (v.pipe ? 24 : 13) + (G.run.up.pipe || 0) * 8;
    if (b && bs > 1.3) { this.vx += Math.sin(c.yaw) * 3.4; this.vz += Math.cos(c.yaw) * 3.4; }
    this.later(dur * 0.42, () => { let hit = false; for (const f of G.foes) if (!f.dead) { const d = dist2(f.pos.x, f.pos.z, this.pos.x, this.pos.z) - f.rad + 0.35, a = Math.abs(angDiff(c.yaw, Math.atan2(f.pos.x - this.pos.x, f.pos.z - this.pos.z))); if (d < R && a < (heavy ? 1.2 : 0.95)) { f.hurt(base * (heavy ? 1.6 : 1) * (this.tired ? 0.6 : 1), { kind: 'melee', x: this.pos.x, z: this.pos.z, down: heavy }); hit = true; } } if (hit) { Au.play('hit'); if (v.pipe && Math.random() < 0.5) Au.play('clank'); if (heavy) Au.play('crack'); buzz(heavy ? 35 : 18); G.shake = Math.max(G.shake, 0.35); G.noise(this.pos.x, this.pos.z, 6); } });
  }
  later(t, fn) { let e = 0; this.G.waiters.push({ fn: (d) => { if (this.G.state !== 'play') return true; if ((e += d) >= t) { fn(); return true; } }, res() {} }); }
  shoot() {
    const G = this.G, v = G.run.inv, sil = G.run.up.sil; if (v.clip <= 0) { if (v.ammo > 0) this.reload(); else { Au.play('dry'); UI.toast('Sem munição'); } this.fireCd = 0.35; return; }
    v.clip--; this.fireCd = 0.3; UI.hud(); this.ch.do('shoot', 0.16); buzz(22); Au.play(sil ? 'silshot' : 'shot'); G.flash.position.copy(this.pos).add(tv.set(Math.sin(this.yaw) * 0.9, 1.45, Math.cos(this.yaw) * 0.9)); G.flash.intensity = sil ? 8 : 40; G.shake = Math.max(G.shake, 0.4); G.noise(this.pos.x, this.pos.z, sil ? 9 : 27);
    const o = G.cam.position.clone(), d = G.cam.getWorldDirection(new V3()), wall = G.L.ray(o, d, 60, 0.12); let best = null, bt = wall, bh = false;
    for (const f of G.foes) if (!f.dead) { const s = f.ch.mesh.scale.x, seg = (y, r, h) => { tv.set(f.pos.x, f.pos.y + y * s, f.pos.z).sub(o); const t = tv.dot(d); if (t < 0.6 || t > bt) return; const e = Math.sqrt(Math.max(0, tv.lengthSq() - t * t)); if (e < r * s + t * 0.014) { best = f; bt = t; bh = h; } }; if (f.down > 0) seg(0.25, 0.6, false); else { seg(0.55, 0.3, false); seg(1.0, 0.32, false); seg(1.32, 0.3, false); seg(1.66, 0.19, true); } }
    const e = o.clone().addScaledVector(d, bt), m = this.pos.clone().add(tv.set(Math.sin(this.yaw) * 0.75 - Math.cos(this.yaw) * 0.2, 1.42, Math.cos(this.yaw) * 0.75 + Math.sin(this.yaw) * 0.2)); G.fx.tracer(m, e); this.pitch = clamp(this.pitch - 0.02, -0.75, 1.05); this.yaw += rnd(-0.008, 0.008);
    if (best) { best.hurt((34 + (G.run.up.dmg || 0) * 10) * (bh ? 2.4 : 1), { kind: 'shot', x: this.pos.x, z: this.pos.z, head: bh }); G.fx.burst(e.x, e.y, e.z, bh ? 14 : 7, '#4c0b10', 3); UI.mark(bh); } else G.fx.burst(e.x, e.y, e.z, 6, '#c8b48a', 2.4);
  }
  throwIt(kind) {
    const G = this.G; G.run.inv[kind === 'molo' ? 'molo' : 'bottle']--; UI.hud(); this.ch.do('throw', 0.6); this.ch.yaw = this.yaw; this.ch.hold('bottle'); const pt = clamp(this.pitch, -0.6, 0.6);
    this.later(0.28, () => { const m = propMesh('bottle'); m.position.set(this.pos.x, this.pos.y + 1.7, this.pos.z); G.L.scene.add(m); const V = 12.5, v = new V3(Math.sin(this.yaw) * Math.cos(pt) * V, 3.4 - pt * V, Math.cos(this.yaw) * Math.cos(pt) * V); const lamp = kind === 'molo' ? G.L.lamp(0, -50, 0, '#ff9a3c', 14, 7, { halo: 0.7 }) : null; let t = 0;
      G.waiters.push({ fn: (dt) => { t += dt; v.y -= 14 * dt; const p = m.position; p.addScaledVector(v, dt); m.rotation.x += dt * 14; if (lamp) { lamp.x = p.x; lamp.y = p.y; lamp.z = p.z; lamp.s.position.copy(p); } const f = G.foes.find((f) => !f.dead && dist2(f.pos.x, f.pos.z, p.x, p.z) < 0.6 && p.y < f.pos.y + 2); const w = G.L.cellWall(Math.floor(p.x / 2), Math.floor(p.z / 2)); const bx = G.L.nearBoxes(p.x, p.z).some((b) => b.on && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y < b.y1 && p.y > b.y0); if (p.y <= G.L.h(p.x, p.z) + 0.05 || f || (w && p.y < G.L.wallTop(Math.floor(p.x / 2), Math.floor(p.z / 2))) || bx || t > 5) { G.L.scene.remove(m); const q = w || bx ? p.clone().addScaledVector(v, -0.06) : p; Au.play('glass', q.x, q.z); G.fx.burst(q.x, Math.max(0.2, q.y), q.z, 14, '#8fc7a0', 4); if (f) f.hurt(12, { kind: 'melee', x: this.pos.x, z: this.pos.z }); if (lamp) { lamp.y = G.L.h(q.x, q.z) + 0.7; lamp.i = 38; lamp.dist = 13; lamp.fire = 1; lamp.x = q.x; lamp.z = q.z; lamp.s.position.set(q.x, lamp.y, q.z); lamp.s.scale.setScalar(3); G.fires.push({ x: q.x, z: q.z, t: 7, L: lamp, y: G.L.h(q.x, q.z), s: 1.5 }); Au.play('fire', q.x, q.z); G.boom(q.x, q.z, 2.8, 42); G.noise(q.x, q.z, 13, 'bottle'); } else G.noise(q.x, q.z, 17, 'bottle'); return true; } return false; }, res() {} }); });
  }
  interact(dt, busy) {
    const G = this.G, L = G.L; let b = null, bd = 1e9; for (const i of G.inter) { if (!i.on || (i.when && !i.when())) continue; const d = dist2(i.x, i.z, this.pos.x, this.pos.z); if (d < i.r && d < bd && (i.y === undefined || Math.abs(i.y - this.pos.y) < 2)) { bd = d; b = i; } }
    this.near = b; UI.prompt(b, b && b.hold ? this.useT / b.hold : 0); const down = Input.keys.use; if (!b || busy) { this.useT = 0; if (this.kn) { this.ch.stance = null; this.kn = false; } return; }
    const fin = () => { this.useT = 0; this.ch.stance = null; this.kn = false; if (b.once) { b.on = false; G.inter = G.inter.filter((x) => x !== b); } Input.keys.use = false; Input.hit.next = false; b.fn(b); UI.prompt(null); };
    if (!b.hold) { if (Input.took('use')) { Au.play('ui'); fin(); } } else if (down) { if (!this.useT) this.ch.face(b.x, b.z); const sp = b.victim ? 1 + (G.run.up.enf || 0) * 0.5 : 1; this.useT += dt * sp; this.ch.stance = b.act || 'type'; this.kn = true; if (Math.random() < dt * 2) Au.play('heal'); if (this.useT >= b.hold) fin(); } else { this.useT = 0; if (this.kn) { this.ch.stance = null; this.kn = false; } }
  }
}

// ---------- infectados, guardas e chefes ----------
class Foe {
  constructor(G, type, x, z, o) {
    const d = this.def = FOES[type]; this.G = G; this.type = type; const L = d.human ? LOOKS.guarda : pick(ZL[type]); const s = d.human ? 1 : (L.scale || 1) * rnd(0.95, 1.06); this.ch = new Char(L, { gait: d.gait, scale: s }); this.pos = this.ch.pos; const p = G.L.nearest(x, z); this.pos.set(p.x, G.L.h(p.x, p.z), p.z); this.ch.yaw = rnd(TAU); G.L.scene.add(this.ch.mesh);
    this.hp = this.max = o.hp || d.hp; this.rad = d.rad || 0.34; this.cd = rnd(0.5); this.st = 'idle'; this.mem = 0; this.think = rnd(0.3); this.down = 0; this.stun = 0; this.home = { x: p.x, z: p.z }; this.hunt = o.hunt; this.vm = rnd(0.88, 1.1); this.snd = rnd(2, 9); this.wt = 0; if (d.human) this.ch.hold('rifle'); if (d.boss) { G.bossRef = this; } Object.assign(this, o); this.ch.snap(); this.kx = this.kz = 0;
  }
  aware() { return this.st === 'chase' || this.hunt || this.st === 'attack'; }
  hear(x, z, r) { if (this.st === 'chase' && this.type !== 'ear' && this.type !== 'first') return; if (this.type === 'choir' && r < 14) return; const w = r > 14 ? 1.5 : 0.4; this.nx = x + rnd(-w, w); this.nz = z + rnd(-w, w); if (this.st !== 'seek' && !this.def.human) Au.play(this.type === 'ear' ? 'click' : 'moan', this.pos.x, this.pos.z); this.st = 'seek'; this.mem = r > 14 ? 14 : 8; this.lure = r > 14; }
  hurt(d, o) {
    if (this.dead || this.immune) { if (this.immune && o.kind !== 'steam') { Au.play('clank', this.pos.x, this.pos.z); } if (!(this.immune && o.kind === 'steam')) return; } const G = this.G, a = Math.atan2(o.x - this.pos.x, o.z - this.pos.z), front = Math.abs(angDiff(this.ch.yaw, a)) < 1.5; let m = 1;
    if (this.def.armor && o.kind !== 'fire' && o.kind !== 'steam' && !o.silent) { if (this.type === 'shell') { m = front && this.stun <= 0 ? this.def.armor : 1.9; if (m < 1) { G.fx.burst(this.pos.x, this.pos.y + 1.3, this.pos.z, 6, '#d8c8a0', 3); if (!G.run.flags.shellTip) { G.run.flags.shellTip = 1; UI.tip('A Casca aguenta golpes de frente. Use fogo ou ataque pelas costas.'); } } } else m = this.stun > 0 ? 1.6 : this.def.armor; } if (o.kind === 'fire' && this.type === 'shell') m = 2.6; if (this.down > 0) m *= 1.8;
    this.hp -= d * m; this.flash = 0.1; if (o.kind !== 'fire' || Math.random() < 0.3) G.fx.burst(this.pos.x, this.pos.y + 1.15 * this.ch.mesh.scale.x, this.pos.z, 6, '#4c0b10', 2.4); const dx = -Math.sin(a), dz = -Math.cos(a), kb = this.def.boss || this.type === 'shell' ? 0.5 : o.kind === 'melee' ? 4 : 2; this.kx += dx * kb; this.kz += dz * kb;
    if (this.type === 'choir' && this.scr) { this.scr = 0; this.ch.act = null; } if (this.hp <= 0) { if (this.onZero) { this.hp = 1; this.onZero(this); return; } this.die(o); return; }
    if (!this.def.boss && this.type !== 'shell') { this.ch.do('hit', 0.32); this.stunT = 0.3; if (o.down && Math.random() < 0.85 || o.head && Math.random() < 0.5) { this.down = 2.6; this.ch.fallDir = front ? -1.5 : 1.5; this.ch.stance = 'dead'; } } if (this.type !== 'ear') { this.st = 'chase'; this.mem = 6; } else this.hear(o.x, o.z, 12); this.seen = true;
  }
  die(o) { this.dead = 1; this.hp = 0; const c = this.ch; c.act = null; c.speed = 0; c.stance = 'dead'; c.aim = 0; c.fallDir = Math.abs(angDiff(c.yaw, Math.atan2(o.x - this.pos.x, o.z - this.pos.z))) < 1.5 ? -1.55 : 1.55; this.G.run.kills++; if (!o.silent) Au.play(this.def.human ? 'hurt' : 'moan', this.pos.x, this.pos.z); this.G.after(0.35, () => Au.play('fall', this.pos.x, this.pos.z)); if (this.beam) this.beam.visible = false; if (this.onDie) this.onDie(this); if (Math.random() < 0.16 && !this.G.L.def.noDrop) this.G.item(this.def.human ? 'ammo' : pick(this.G.run.inv.gun ? ['ammo', 'parts', 'bottle'] : ['parts', 'bottle']), this.pos.x, this.pos.z); }
  go(dt, x, z, v) { const L = this.G.L, d = dist2(x, z, this.pos.x, this.pos.z); let s; if (d < 1.6) s = d > 0.15 ? { x: (x - this.pos.x) / d, z: (z - this.pos.z) / d } : null; else s = L.step(L.field(x, z), this.pos.x, this.pos.z); if (!s) { this.ch.speed = damp(this.ch.speed, 0, 8, dt); return false; } this.dx = damp(this.dx || s.x, s.x, 7, dt); this.dz = damp(this.dz || s.z, s.z, 7, dt); this.ch.yaw = dampAng(this.ch.yaw, Math.atan2(this.dx, this.dz), 8, dt); const y = this.type === 'recent' ? Math.sin(this.ch.t * 2.3) * 0.25 : 0; this.pos.x += (this.dx - this.dz * y) * v * dt; this.pos.z += (this.dz + this.dx * y) * v * dt; this.ch.speed = damp(this.ch.speed, v, 8, dt); if ((this.ft = (this.ft || 0) - v * dt) <= 0) { const big = this.type === 'shell' || this.def.boss; this.ft = big ? 1.5 : 1.35; if (dist2(this.pos.x, this.pos.z, this.G.P.pos.x, this.G.P.pos.z) < (big ? 20 : 10)) Au.play(big ? 'bigstep' : 'zstep', this.pos.x, this.pos.z); } return true; }
  update(dt) {
    const G = this.G, L = G.L, c = this.ch, P = G.P, p = this.pos, D = this.def;
    if (this.dead) { this.dead += dt; if (this.dead > 9) p.y -= dt * 0.12; if (this.dead > 14) { this.gone = true; L.scene.remove(c.mesh); } c.update(dt); return; }
    p.x += this.kx * dt; p.z += this.kz * dt; this.kx = damp(this.kx, 0, 8, dt); this.kz = damp(this.kz, 0, 8, dt); this.cd -= dt; if (this.stunT > 0) this.stunT -= dt;
    const d = dist2(P.pos.x, P.pos.z, p.x, p.z), toP = Math.atan2(P.pos.x - p.x, P.pos.z - p.z);
    if (this.down > 0) { this.down -= dt; c.speed = 0; if (this.down <= 0) { c.stance = null; this.stunT = 0.5; } L.collide(p, this.rad, p.y); c.update(dt); return; }
    if (this.stun > 0) { this.stun -= dt; c.speed = 0; c.stance = 'plead'; if (Math.random() < dt * 9) G.fx.burst(p.x, p.y + 1.6, p.z, 3, '#8fd8ff', 3); if (this.stun <= 0) c.stance = null; c.update(dt); return; }
    // percepção
    this.think -= dt; if (this.think <= 0 && !this.frozen) { this.think = 0.18; let R = D.see * (P.crouch ? 0.55 : 1) * (P.light ? 1.15 : 0.85) * (P.bit > 0 && !D.human ? 1.5 : 1) * (this.st === 'chase' ? 1.5 : 1); const fr = Math.abs(angDiff(c.yaw, toP)); const see = D.see && d < R && (fr < 1.15 || d < (P.crouch ? 1.1 : 2.2)) && Math.abs(P.pos.y - p.y) < 3.2 && L.sees(p.x, p.y + 1.5, p.z, P.pos.x, P.pos.y + (P.crouch ? 0.9 : 1.4), P.pos.z); if (see) { if (this.st !== 'chase') { if (!D.boss) Au.play(D.human ? 'ui' : 'growl', p.x, p.z); if (this.type === 'choir') this.cd = 0.6; } this.st = 'chase'; this.mem = 5; this.seen = true; UI.meet(this.type); this.lx = P.pos.x; this.lz = P.pos.z; } this.vis = see; if ((this.type === 'ear') && d < 1.5 && !P.crouch) { this.hear(P.pos.x, P.pos.z, 6); } }
    if (this.hunt && this.st !== 'seek') { this.st = 'chase'; this.lx = P.pos.x; this.lz = P.pos.z; this.mem = 1; } if (this.st === 'chase' && !this.vis && !this.hunt && (this.mem -= dt) <= 0) this.st = 'idle'; if (this.st === 'seek' && (this.mem -= dt) <= 0) { this.st = 'idle'; this.home = { x: p.x, z: p.z }; }
    if (this.brain) { this.brain(this, dt, d, toP); } else if (D.human) this.guard(dt, d, toP); else {
      const v = D.v * this.vm * (Opt.diff === 0 ? 0.88 : 1); const atk = c.act && (c.act.name === 'claw' || c.act.name === 'slam'); let gate = null; if (L.gates && this.aware()) for (const g of L.gates) if (g.box.on) { const b = g.box, nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1); if (dist2(nx, nz, p.x, p.z) < 0.95) gate = g; }
      if (this.stunT > 0 || atk) c.speed = damp(c.speed, 0, 10, dt);
      else if (this.type === 'choir' && this.st === 'chase' && this.vis) { c.speed = 0; c.yaw = dampAng(c.yaw, toP, 5, dt); if (this.scr > 0) { this.scr -= dt; if (this.scr <= 0) { G.noise(p.x, p.z, 45, 'choir'); Au.play('scream', p.x, p.z); G.shake = 0.6; const pts = (L.at['@'] || []).slice().sort((a, b) => dist2(a.x, a.z, p.x, p.z) - dist2(b.x, b.z, p.x, p.z)); for (let i = 0; i < 3; i++) if (pts.length) G.spawn(pick(['recent', 'gray']), pts[i % Math.min(2, pts.length)].x, pts[i % Math.min(2, pts.length)].z, { hunt: true }); this.cd = 14; UI.toast('O Coro chamou a horda!'); } } else if (this.cd <= 0) { c.do('scream', 1.7); this.scr = 1.5; this.cd = 14; Au.play('growl', p.x, p.z); if (!G.run.flags.choirTip) { G.run.flags.choirTip = 1; UI.tip('O Coro grita e chama a horda. Acerte-o de longe antes que ele termine.'); } } else if (d < 5) { const s = { x: p.x - Math.sin(toP) * 3, z: p.z - Math.cos(toP) * 3 }; if (L.free(s.x, s.z)) { p.x -= Math.sin(toP) * dt * 1.4; p.z -= Math.cos(toP) * dt * 1.4; c.speed = 1.4; } } }
      else if (gate && d > 1.6) { c.speed = 0; c.face(gate.x, gate.z); if (this.cd <= 0) { this.cd = D.cd; c.do('claw', 0.7); this.hitAt = 0.35; this.gt = gate; } }
      else if (this.st === 'chase') { const reach = D.reach + this.rad - 0.3; if (d < reach && Math.abs(P.pos.y - p.y) < 1.3) { c.speed = damp(c.speed, 0, 10, dt); c.yaw = dampAng(c.yaw, toP, 9, dt); if (this.cd <= 0) this.strike(); } else this.go(dt, this.lx, this.lz, v); if (!this.vis && !this.hunt && dist2(this.lx, this.lz, p.x, p.z) < 0.8) this.mem -= dt * 2; }
      else if (this.st === 'seek') { const nd = dist2(this.nx, this.nz, p.x, p.z), blind = this.type === 'ear' || this.type === 'first'; if (blind && d < D.reach && this.cd <= 0 && !P.crouch) { c.yaw = toP; this.strike(); } else if (nd > 0.9) this.go(dt, this.nx, this.nz, this.type === 'ear' || this.lure ? v : v * 0.7); else { c.speed = 0; this.ch.yaw += Math.sin(c.t * 1.2) * dt; if (blind && this.cd <= 0) { if (d < D.reach + 0.3) { c.yaw = toP; this.strike(); } else if (this.mem > 2) { this.mem = 2; } } } }
      else { this.wt -= dt; if (this.wt <= 0) { this.wt = rnd(3, 8); const a = rnd(TAU), r = rnd(1, 5), q = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; this.wp = Math.random() < 0.6 && !this.still && L.free(q.x, q.z) ? q : null; } if (this.wp && dist2(this.wp.x, this.wp.z, p.x, p.z) > 0.5) this.go(dt, this.wp.x, this.wp.z, Math.min(1.1, v * 0.5)); else { c.speed = damp(c.speed, 0, 6, dt); c.lookY = Math.sin(c.t * 0.7) * 0.5; } }
      if (this.hitAt > 0) { this.hitAt -= dt; if (this.hitAt <= 0) { if (this.gt) { this.gt.hit(D.dmg * 0.9); this.gt = null; } else this.land(d, toP); } }
      if ((this.snd -= dt) <= 0) { this.snd = rnd(5, 13); if (d < 22) Au.play(this.type === 'ear' ? 'click' : this.type === 'shell' ? 'roar' : 'moan', p.x, p.z); }
    }
    for (const f of G.foes) if (f !== this && !f.dead) { const ax = p.x - f.pos.x, az = p.z - f.pos.z, q = ax * ax + az * az, m = this.rad + f.rad + 0.06; if (q < m * m && q > 1e-6) { const l = Math.sqrt(q), k = (m - l) * 0.5 / l; p.x += ax * k; p.z += az * k; } }
    if (d < this.rad + 0.34 && d > 0.01 && !(P.ch.act && P.ch.act.name === 'roll')) { const m = this.rad + 0.34 - d; p.x -= Math.sin(toP) * m; p.z -= Math.cos(toP) * m; }
    L.collide(p, this.rad, p.y); L.keep(this); p.y = damp(p.y, L.h(p.x, p.z), 14, dt); if (D.see) c.lookY = this.st === 'chase' ? clamp(angDiff(c.yaw, toP), -0.7, 0.7) : c.lookY; c.update(dt);
  }
  strike(name = 'claw', dur) { const D = this.def, big = this.type === 'shell' || D.boss; this.cd = D.cd; this.ch.do(big ? 'slam' : name, dur || (big ? 0.95 : 0.62)); this.hitAt = big ? 0.62 : 0.34; if (Math.random() < 0.5) Au.play('growl', this.pos.x, this.pos.z); }
  land(d, toP, mul = 1, r = this.def.reach + this.rad) { const G = this.G, D = this.def; if (this.type === 'shell' || D.boss) { G.shake = Math.max(G.shake, 0.6); Au.play('bang', this.pos.x, this.pos.z); G.fx.burst(this.pos.x + Math.sin(this.ch.yaw) * 1.4, this.pos.y + 0.1, this.pos.z + Math.cos(this.ch.yaw) * 1.4, 12, '#8d8578', 3.4); } if (d < r + 0.25 && Math.abs(angDiff(this.ch.yaw, toP)) < 1.1 && Math.abs(G.P.pos.y - this.pos.y) < 1.6) { if (G.P.hurt(D.dmg * mul, this.pos.x, this.pos.z, Math.random() < D.bite) && (this.type === 'shell' || D.boss)) { G.P.vx += Math.sin(toP) * 11; G.P.vz += Math.cos(toP) * 11; } } }
  guard(dt, d, toP) { // guarda do Áurea: mira com laser antes de atirar
    const G = this.G, c = this.ch, P = G.P, p = this.pos; if (!this.beam) { this.beam = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(6, 3)), new THREE.LineBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.8 })); this.beam.frustumCulled = false; this.beam.visible = false; G.L.scene.add(this.beam); }
    this.beam.visible = false; if (this.stunT > 0) { this.tel = 0; return; }
    if (this.st === 'chase' && this.vis) { c.aim = damp(c.aim, 1, 9, dt); c.yaw = dampAng(c.yaw, toP, 7, dt); if (this.tel > 0) { c.speed = 0; this.tel -= dt; this.beam.visible = true; const b = this.beam.geometry.attributes.position; b.setXYZ(0, p.x + Math.sin(c.yaw) * 0.8, p.y + 1.4, p.z + Math.cos(c.yaw) * 0.8); if (this.tel > 0.22) { this.ax = P.pos.x; this.az = P.pos.z; this.ay = P.pos.y + (P.crouch ? 0.85 : 1.25); } b.setXYZ(1, this.ax, this.ay, this.az); b.needsUpdate = true; if (this.tel <= 0) { Au.play('shot', p.x, p.z); c.do('shoot', 0.18); G.flash.position.set(p.x + Math.sin(c.yaw), p.y + 1.4, p.z + Math.cos(c.yaw)); G.flash.intensity = 30; G.fx.tracer(new V3(p.x + Math.sin(c.yaw) * 0.9, p.y + 1.4, p.z + Math.cos(c.yaw) * 0.9), new V3(this.ax, this.ay, this.az)); if (dist2(this.ax, this.az, P.pos.x, P.pos.z) < 0.55) P.hurt(this.def.dmg, p.x, p.z); G.noise(p.x, p.z, 16, 'guard'); this.burst = (this.burst || 0) + 1; this.cd = this.burst % 3 ? 0.35 : this.def.cd + rnd(0.5); } } else if (this.cd <= 0) { this.tel = this.burst % 3 ? 0.4 : 0.85; this.ax = P.pos.x; this.az = P.pos.z; this.ay = P.pos.y + 1.2; } else if (d > 11) this.go(dt, P.pos.x, P.pos.z, 2.4); else c.speed = damp(c.speed, 0, 8, dt); }
    else { this.tel = 0; c.aim = damp(c.aim, this.st === 'idle' ? 0 : 0.6, 6, dt); if (this.st === 'chase') this.go(dt, this.lx, this.lz, this.def.v); else if (this.st === 'seek') { if (dist2(this.nx, this.nz, p.x, p.z) > 1.2) this.go(dt, this.nx, this.nz, 2.6); else { c.speed = 0; c.yaw += dt * 0.9; } } else { this.wt -= dt; if (this.wt <= 0) { this.wt = rnd(4, 8); const a = rnd(TAU), r = rnd(2, 7), q = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; this.wp = !this.still && G.L.free(q.x, q.z) ? q : null; } if (this.wp && dist2(this.wp.x, this.wp.z, p.x, p.z) > 0.6) this.go(dt, this.wp.x, this.wp.z, 1.3); else { c.speed = damp(c.speed, 0, 6, dt); c.yaw += Math.sin(c.t * 0.5) * dt * 0.7; } } }
  }
}

// ---------- efeitos ----------
class FX {
  constructor() { const n = this.n = 320, g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3).fill(-99); this.c = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.i = 0; g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.075, vertexColors: true, map: Mat.sprite || null, transparent: true, alphaTest: 0.2, depthWrite: false })); this.pts.frustumCulled = false; this.tr = []; }
  burst(x, y, z, n, c, sp = 3) { const k = col(c); for (let j = 0; j < n; j++) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.c.set(k, i * 3); this.v.set([rnd(-sp, sp), rnd(0, sp * 1.1), rnd(-sp, sp)], i * 3); this.l[i] = rnd(0.35, 0.9); } }
  tracer(a, b) { const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.75 })); m.frustumCulled = false; Game.L.scene.add(m); this.tr.push(m); }
  rainGeo(on) { const n = Q.low ? 350 : 900, a = new Float32Array(n * 6); this.rn = n; for (let i = 0; i < n; i++) { const x = rnd(-14, 14), y = rnd(0, 12), z = rnd(-14, 14); a.set([x, y, z, x + 0.03, y + 0.42, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fb6cc, transparent: true, opacity: 0.3 })); this.rain.frustumCulled = false; this.rain.visible = !!on; return this.rain; }
  fireSprites() { this.fs = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Mat.sprite, color: '#ff8a30', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.visible = false; this.fs.push(s); } return this.fs; }
  reset() { this.l.fill(0); this.p.fill(-99); this.tr = []; }
  update(dt, G) {
    for (let i = 0; i < this.n; i++) if (this.l[i] > 0) { this.l[i] -= dt; const j = i * 3; this.v[j + 1] -= 9 * dt; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; if (this.l[i] <= 0) this.p[j + 1] = -99; } this.pts.geometry.attributes.position.needsUpdate = this.pts.geometry.attributes.color.needsUpdate = true;
    for (const m of this.tr) { m.material.opacity -= dt * 9; if (m.material.opacity <= 0) { G.L.scene.remove(m); m.geometry.dispose(); m.done = 1; } } this.tr = this.tr.filter((m) => !m.done);
    if (this.rain && this.rain.visible) { const c = G.cam.position; this.rain.position.set(c.x, 0, c.z); const a = this.rain.geometry.attributes.position.array, y0 = c.y - 4; for (let i = 0; i < this.rn; i++) { const k = i * 6; a[k + 1] -= 15 * dt; a[k + 4] = a[k + 1] + 0.42; if (a[k + 1] < y0) { a[k + 1] = y0 + 12; a[k + 4] = a[k + 1] + 0.42; } } this.rain.geometry.attributes.position.needsUpdate = true; }
    const F = [...(G.L.fires || []), ...G.fires].map((f) => [dist2(f.x, f.z, G.cam.position.x, G.cam.position.z), f]).sort((a, b) => a[0] - b[0]); let k = 0; const t = G.time; for (const [, f] of F) for (let j = 0; j < 5 && k < this.fs.length; j++, k++) { const s = this.fs[k], q = (t * 1.5 + j * 0.2 + f.x) % 1; s.visible = true; s.position.set(f.x + Math.sin(j * 2.4 + t * 3) * f.s * 0.35, f.y + q * f.s * 1.5, f.z + Math.cos(j * 2.4 + t * 2.6) * f.s * 0.35); s.scale.setScalar(f.s * (1.25 - q)); s.material.opacity = (1 - q) * 0.75; s.material.color.setHSL(0.09 - q * 0.07, 1, 0.55); } for (; k < this.fs.length; k++) this.fs[k].visible = false;
  }
}
