'use strict';
// ===== Estado global =====
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const lightCv = document.createElement('canvas'); const lctx = lightCv.getContext('2d');
let VW = 0, VH = 0, DPR = 1, ZOOM = 1;
let UID = 1;
const SETTINGS = { vol: 0.6, shake: true, dmgNums: true, vibe: true, eco: false };
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem('joaquim_settings') || '{}')); } catch (e) { }

const G = {
  state: 'menu', level: null, player: null, enemies: [], bullets: [], ebullets: [], items: [], fx: [], texts: [], hazards: [], throws: [], lights: [], notes: [],
  cam: { x: 0, y: 0, shake: 0 }, time: 0, chapter: 0, seed: 1, opened: {}, hasKey: false, kills: 0, playtime: 0, ngPlus: 0,
  marina: { head: null, body: null, legs: null, back: null }, boss: null, cageOpen: false, flow: null, flowTile: -1, explored: null, mm: null,
  readNotes: [], lastExitMsg: 0, objective: '',
};

// Qualidade adaptativa: baixa a resolução de desenho se o celular não aguentar 60 FPS
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
const Q = { scale: 0, cap: 1, lightDiv: 2, fx: 1, acc: 0, n: 0, vignette: null };
function resize() {
  VW = window.innerWidth; VH = window.innerHeight;
  Q.cap = Math.min(IS_TOUCH ? 1.5 : 2, window.devicePixelRatio || 1);
  if (!Q.scale) Q.scale = Q.cap; Q.scale = Math.min(Q.scale, Q.cap);
  DPR = Q.scale;
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  Q.lightDiv = IS_TOUCH ? 3 : 2;
  lightCv.width = Math.ceil(VW / Q.lightDiv); lightCv.height = Math.ceil(VH / Q.lightDiv);
  ZOOM = clamp(Math.min(VW / 820, VH / 560), 0.65, 1.8);
  // vinheta de dano pré-desenhada
  const v = document.createElement('canvas'); v.width = Math.ceil(VW / 4); v.height = Math.ceil(VH / 4); const vx = v.getContext('2d');
  const g = vx.createRadialGradient(v.width / 2, v.height / 2, Math.min(v.width, v.height) * 0.3, v.width / 2, v.height / 2, Math.max(v.width, v.height) * 0.7);
  g.addColorStop(0, 'rgba(150,0,0,0)'); g.addColorStop(1, 'rgba(150,0,0,1)'); vx.fillStyle = g; vx.fillRect(0, 0, v.width, v.height); Q.vignette = v;
  if (typeof UI !== 'undefined' && UI.layoutTouch) UI.layoutTouch();
}
function perfTick(dt) {
  if (G.state !== 'play') return;
  Q.acc += dt; Q.n++;
  if (Q.acc < 2) return;
  const avg = Q.acc / Q.n * 1000; Q.acc = 0; Q.n = 0;
  const target = SETTINGS.eco ? 36 : 21;
  if (avg > target && Q.scale > 0.75) { Q.scale = Math.max(0.75, Q.scale - 0.25); resize(); }
  else if (avg < target * 0.65 && Q.scale < Q.cap) { Q.scale = Math.min(Q.cap, Q.scale + 0.25); resize(); }
  Q.fx = avg > target + 4 ? 0.5 : 1;
}
window.addEventListener('resize', resize); resize();

// ===== Itens =====
function makeItem(id, o = {}) {
  const d = ITEMS[id]; const it = { uid: UID++, id, qty: o.qty || 1, rar: o.rar || 0 };
  if (d.minRar && it.rar < d.minRar) it.rar = d.minRar;
  if (d.type === 'clothing') it.color = o.color || pick(d.colors);
  if (d.type === 'weapon' && d.kind === 'ranged') it.mag = o.full ? magSize(it) : (o.mag || 0);
  if (d.type === 'note') it.note = o.note != null ? o.note : rndi(0, NOTES.length - 1);
  return it;
}
const rarMul = (it) => RARITY[it.rar || 0].mul;
function magSize(it) { const d = ITEMS[it.id]; return d.mag <= 1 ? d.mag : Math.round(d.mag * (1 + (it.rar || 0) * 0.1)); }
function weaponDmg(it) { return ITEMS[it.id].dmg * rarMul(it); }
function clothArmor(it) { return Math.round(ITEMS[it.id].armor * rarMul(it)); }
function clothBonus(it) {
  const b = ITEMS[it.id].bonus || {}; const m = rarMul(it); const o = {};
  for (const k in b) o[k] = (k === 'poisonImmune' || k === 'fireImmune') ? b[k] : (b[k] > 0 ? Math.round(b[k] * m) : b[k]);
  return o;
}
function itemName(it) { return ITEMS[it.id].name; }
function rollRarity(ci, bonus = 0) {
  const ng = G.ngPlus * 6;
  return weighted([[0, Math.max(10, 58 - ci * 10 - bonus - ng)], [1, 26 + ci * 2], [2, 10 + ci * 4 + bonus / 3 + ng / 2], [3, 3 + ci * 2.5 + bonus / 2 + ng / 2], [4, 0.8 + ci * 1.2 + bonus / 3 + ng / 3]]);
}
function poolOf(type, ci) { return Object.keys(ITEMS).filter(k => ITEMS[k].type === type && !ITEMS[k].noLoot && (ITEMS[k].minCh || 0) <= ci); }
function rollLoot(contType, ci, r = Math.random) {
  const C = CONTAINERS[contType]; const n = rndi(C.n[0], C.n[1], r); const out = [];
  for (let i = 0; i < n; i++) out.push(rollCategory(weighted(Object.entries(C.w), r), ci, C.rar || 0, contType));
  return out;
}
function rollCategory(cat, ci, rb = 0, ctype = '') {
  if (cat === 'weapon') { const id = pick(poolOf('weapon', ci)); return makeItem(id, { rar: rollRarity(ci, rb), mag: 0 }); }
  if (cat === 'clothing') { const id = pick(poolOf('clothing', ci)); return makeItem(id, { rar: rollRarity(ci, rb) }); }
  if (cat === 'ammo') {
    const p = G.player; const want = {};
    if (p) for (const w of [p.eq.w1, p.eq.w2]) if (w && ITEMS[w.id].ammo) want[ITEMS[w.id].ammo] = 1;
    const list = [['m9', 4 + (want.m9 ? 6 : 0)], ['cart', 2 + (want.cart ? 6 : 0)], ['rif', (ci >= 2 ? 1.5 : 0.3) + (want.rif ? 5 : 0)], ['flecha', 1 + (want.flecha ? 5 : 0)]];
    const id = weighted(list); const q = ITEMS[id].q; return makeItem(id, { qty: rndi(q[0], q[1]) });
  }
  if (cat === 'consumable') {
    const list = [['bandagem', 5], ['enlatado', 4], ['kit', ctype === 'maleta' ? 3 : 1.2], ['energetico', 1.5], ['analgesico', 1.2]];
    if (ci >= 1) list.push(['antidoto', ctype === 'maleta' ? 2.5 : 1.2]);
    const id = weighted(list); return makeItem(id, { qty: id === 'bandagem' || id === 'enlatado' ? rndi(1, 2) : 1 });
  }
  if (cat === 'throwable') { const id = Math.random() < 0.5 ? 'granada' : 'molotov'; return makeItem(id, { qty: rndi(1, 2) }); }
  if (cat === 'note') { const unread = NOTES.map((_, i) => i).filter(i => !G.readNotes.includes(i)); return makeItem('nota', { note: unread.length ? pick(unread) : rndi(0, NOTES.length - 1) }); }
  return makeItem('bandagem');
}

// ===== Jogador =====
function newPlayer() {
  const p = {
    x: 0, y: 0, r: 11, hp: 100, stam: 100, lvl: 1, xp: 0, pts: 0,
    attr: { forca: 0, pontaria: 0, vigor: 0, agilidade: 0 },
    inv: [], eq: { w1: null, w2: null, head: null, body: null, legs: null, back: null },
    active: 0, throwSel: 'granada', aim: 0, atkCd: 0, swing: 0, swingDur: 0.25, reloading: 0, roll: 0, rollCd: 0, rollDx: 0, rollDy: 0,
    iframes: 0, poison: 0, burn: 0, buffs: {}, walk: 0, moving: false, hurt: 0, killer: '',
  };
  p.eq.w1 = makeItem('taco'); p.eq.w2 = makeItem('pistola', { full: true });
  p.eq.body = makeItem('camiseta', { color: '#3b6ea8' }); p.eq.legs = makeItem('jeans', { color: '#2a3550' });
  p.inv = new Array(16).fill(null);
  addItem(makeItem('m9', { qty: 24 }), p); addItem(makeItem('bandagem', { qty: 3 }), p); addItem(makeItem('enlatado', { qty: 2 }), p); addItem(makeItem('granada', { qty: 1 }), p);
  p.hp = maxHp(p);
  return p;
}
function stats(p = G.player) {
  const s = { armor: 0, speed: 0, crit: 5, slots: 0, stam: 0, heal: 0, poisonImmune: 0, fireImmune: 0 };
  for (const k of ['head', 'body', 'legs', 'back']) { const it = p.eq[k]; if (!it) continue; s.armor += clothArmor(it); const b = clothBonus(it); for (const bk in b) s[bk] = (s[bk] || 0) + b[bk]; }
  s.speed += p.attr.agilidade * 3; s.stam += p.attr.agilidade * 5;
  if (p.buffs.energia > 0) s.speed += 15;
  if (p.buffs.resist > 0) s.armor += 12;
  if (p.buffs.imune > 0) s.poisonImmune = 1;
  return s;
}
const maxHp = (p) => 100 + p.attr.vigor * 15 + (p.lvl - 1) * 4;
const maxStam = (p) => 100 + stats(p).stam;
function capacity(p = G.player) { return 16 + stats(p).slots; }
function fixInvSize(p = G.player) {
  const cap = capacity(p);
  while (p.inv.length < cap) p.inv.push(null);
  if (p.inv.length > cap) { // espaço reduzido: itens excedentes caem no chão
    const extra = p.inv.splice(cap);
    for (const it of extra) if (it && !addItem(it, p)) { dropItem(it, p.x, p.y); notify('Sem espaço: ' + itemName(it) + ' caiu no chão', '#ff9a6a'); }
  }
}
function addItem(it, p = G.player) {
  const d = ITEMS[it.id];
  if (d.stack) {
    for (const s of p.inv) if (s && s.id === it.id && s.qty < d.stack) { const take = Math.min(d.stack - s.qty, it.qty); s.qty += take; it.qty -= take; if (it.qty <= 0) return true; }
  }
  const i = p.inv.indexOf(null); if (i < 0) return false;
  p.inv[i] = it; return true;
}
function countItem(id, p = G.player) { let n = 0; for (const s of p.inv) if (s && s.id === id) n += s.qty; return n; }
function removeItem(id, q, p = G.player) {
  for (let i = p.inv.length - 1; i >= 0 && q > 0; i--) { const s = p.inv[i]; if (s && s.id === id) { const t = Math.min(q, s.qty); s.qty -= t; q -= t; if (s.qty <= 0) p.inv[i] = null; } }
}
function activeWeapon(p = G.player) { const w = p.active === 0 ? p.eq.w1 : p.eq.w2; return w || PUNHOS; }
const PUNHOS = { uid: 0, id: 'punhos', rar: 0, qty: 1 };

function gainXp(n) {
  const p = G.player; p.xp += n;
  let need = xpNeed(p.lvl);
  while (p.xp >= need) {
    p.xp -= need; p.lvl++; p.pts += 1; need = xpNeed(p.lvl);
    p.hp = Math.min(maxHp(p), p.hp + 30);
    Sfx.play('level'); buzz([30, 40, 30]); floatText(p.x, p.y - 50, 'NÍVEL ' + p.lvl + '!', '#ffd23a', 20);
    notify('⭐ Nível ' + p.lvl + '! +1 ponto de atributo (abra o inventário com I)', '#ffd23a');
  }
}
const xpNeed = (l) => 60 + (l - 1) * 45;

// ===== Construção de nível =====
function buildLevel(ci, savedPos) {
  const lv = genLevel(ci, G.seed);
  lv.canvas = renderMap(lv);
  G.level = lv; G.chapter = ci;
  G.enemies = []; G.bullets = []; G.ebullets = []; G.items = []; G.fx = []; G.texts = []; G.hazards = []; G.throws = []; G.lights = [];
  G.boss = null; G.cageOpen = false; G.flowTile = -1;
  G.explored = new Uint8Array(lv.W * lv.H);
  G.mm = document.createElement('canvas'); G.mm.width = lv.W; G.mm.height = lv.H;
  const p = G.player;
  p.x = lv.start.x; p.y = lv.start.y;
  if (savedPos && !solidAt(savedPos.x, savedPos.y)) { p.x = savedPos.x; p.y = savedPos.y; }
  lv.containers.forEach(c => { c.opened = !!G.opened[c.id]; });
  const ch = CHAPTERS[ci];
  const sr = mulberry32(G.seed + 7);
  for (const s of lv.spawns) { if (dist(s.x, s.y, p.x, p.y) > 260) spawnEnemy(s.type, s.x, s.y, sr); }
  if (lv.leader && !G.hasKey) spawnEnemy('lider', lv.leader.x, lv.leader.y, sr);
  if (lv.arena) {
    G.objective = 'Derrote o Zumbi Supremo!';
    const b = spawnEnemy('supremo', lv.bossSpawn.x, lv.bossSpawn.y, sr); b.dormant = true; G.boss = b; b.phase = 1; b.bossCd = 2.5;
  } else G.objective = G.hasKey ? 'Vá até a saída (porta brilhante)' : ch.obj;
  G.cam.x = p.x; G.cam.y = p.y;
  revealAround(p.x, p.y);
}
function spawnEnemy(type, x, y, r = Math.random) {
  const d = ENEMIES[type]; const ci = G.chapter; const ng = G.ngPlus;
  const hpM = (1 + ci * 0.2) * (1 + ng * 0.6), dmM = (1 + ci * 0.12) * (1 + ng * 0.35);
  const e = {
    type, d, x, y, r: d.r, hp: d.hp * (d.boss ? (1 + ng * 0.6) : hpM), spd: d.spd * rnd(0.9, 1.1, r) * (1 + ng * 0.05), dmg: d.dmg * (d.boss ? (1 + ng * 0.35) : dmM),
    state: 'idle', t: 0, atkCd: rnd(0, 1, r), alert: false, wander: rnd(0, TAU, r), wanderT: 0, kx: 0, ky: 0, flash: 0, poison: 0, burn: 0, stun: 0,
    look: zombieLook(type, G.level.theme, r), walk: rnd(0, 6, r), dir: 1, losT: 0, los: false, spitCd: rnd(1, 3, r), chargeCd: rnd(2, 4, r), lostT: 0, groanT: rnd(2, 10, r),
  };
  e.maxHp = e.hp;
  G.enemies.push(e); return e;
}

// ===== Colisão =====
function tileAt(x, y) { const lv = G.level; const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 0 || ty < 0 || tx >= lv.W || ty >= lv.H) return T_WALL; return lv.tiles[ty * lv.W + tx]; }
function solidAt(x, y) { const t = tileAt(x, y); return t === T_WALL || t === T_OBST; }
function blocked(x, y, r) { return solidAt(x - r, y - r) || solidAt(x + r, y - r) || solidAt(x - r, y + r) || solidAt(x + r, y + r) || solidAt(x, y - r) || solidAt(x, y + r) || solidAt(x - r, y) || solidAt(x + r, y); }
function moveEnt(e, dx, dy) {
  let hit = false;
  if (dx) { if (!blocked(e.x + dx, e.y, e.r)) e.x += dx; else hit = true; }
  if (dy) { if (!blocked(e.x, e.y + dy, e.r)) e.y += dy; else hit = true; }
  return hit;
}
function los(x0, y0, x1, y1) {
  const d = dist(x0, y0, x1, y1); const n = Math.ceil(d / 12);
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(lerp(x0, x1, t), lerp(y0, y1, t)) && tileAt(lerp(x0, x1, t), lerp(y0, y1, t)) === T_WALL) return false; }
  return true;
}
function computeFlow() {
  const lv = G.level, p = G.player; const W = lv.W;
  const pt = Math.floor(p.y / TILE) * W + Math.floor(p.x / TILE);
  if (pt === G.flowTile) return; G.flowTile = pt;
  const d = G.flow && G.flow.length === lv.tiles.length ? G.flow : new Int16Array(lv.tiles.length);
  d.fill(-1); const q = [pt]; d[pt] = 0; let h = 0;
  while (h < q.length) {
    const c = q[h++]; if (d[c] > 45) continue; const x = c % W, y = (c / W) | 0;
    for (let k = 0; k < 4; k++) { const n = (y + [0, 0, 1, -1][k]) * W + x + [1, -1, 0, 0][k]; if (lv.tiles[n] === T_FLOOR && d[n] < 0) { d[n] = d[c] + 1; q.push(n); } }
  }
  G.flow = d;
  revealAround(p.x, p.y);
}
function flowDir(e) {
  const lv = G.level, W = lv.W; const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
  const cur = G.flow[ty * W + tx]; let best = null, bd = cur < 0 ? 9999 : cur;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const n = (ty + dy) * W + tx + dx; const v = G.flow[n];
    if (v < 0 || v >= bd) continue;
    if (dx && dy && (lv.tiles[ty * W + tx + dx] !== T_FLOOR || lv.tiles[(ty + dy) * W + tx] !== T_FLOOR)) continue;
    bd = v; best = [dx, dy];
  }
  if (!best) return null;
  const cx = (tx + best[0]) * TILE + 16, cy = (ty + best[1]) * TILE + 16;
  return Math.atan2(cy - e.y, cx - e.x);
}
function revealAround(x, y) {
  const lv = G.level; if (!lv || !G.explored) return; const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); const R = 8;
  const mctx = G.mm.getContext('2d');
  for (let yy = ty - R; yy <= ty + R; yy++) for (let xx = tx - R; xx <= tx + R; xx++) {
    if (xx < 0 || yy < 0 || xx >= lv.W || yy >= lv.H) continue; if ((xx - tx) ** 2 + (yy - ty) ** 2 > R * R) continue;
    const i = yy * lv.W + xx; if (G.explored[i]) continue; G.explored[i] = 1;
    const t = lv.tiles[i]; mctx.fillStyle = t === T_WALL ? '#3a3d48' : t === T_OBST ? '#555' : '#8a8a80'; mctx.fillRect(xx, yy, 1, 1);
  }
}

// ===== Efeitos =====
function floatText(x, y, text, color = '#fff', size = 14) { G.texts.push({ x, y, text, color, size, life: 0.9, max: 0.9, vy: -40 }); }
function particles(x, y, n, color, spd = 120, life = 0.5, size = 3, grav = 0) {
  if (G.fx.length > 220) return; n = Math.ceil(n * Q.fx);
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(spd * 0.3, spd); G.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(life * 0.5, life), max: life, color, size: rnd(size * 0.5, size), grav }); }
}
function shake(n) { if (SETTINGS.shake) G.cam.shake = Math.max(G.cam.shake, n); }
function addLight(x, y, r, life, color = 'rgba(255,200,120,1)') { if (G.lights.length > 24) return; G.lights.push({ x, y, r, life, max: life, rgb: (color.match(/\d+,\s*\d+,\s*\d+/) || ['255,200,120'])[0].replace(/\s/g, '') }); }
function bloodDecal(x, y, size = 1, color = 'rgba(100,0,0,.55)') {
  const c = G.level.canvas.getContext('2d'); c.fillStyle = color;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + rnd(-12, 12) * size, y + rnd(-12, 12) * size, rnd(2, 7) * size, 0, TAU); c.fill(); }
}
let notifyList = [];
function notify(text, color = '#e8e6df') { notifyList.unshift({ text, color, t: 4 }); if (notifyList.length > 6) notifyList.pop(); }
function alertAt(x, y, r) { for (const e of G.enemies) if (!e.alert && !e.dormant && dist(x, y, e.x, e.y) < r) { e.alert = true; e.lostT = 0; } }

// ===== Combate do jogador =====
function playerAttack(pressed) {
  const p = G.player; const w = activeWeapon(); const d = ITEMS[w.id];
  if (p.roll > 0 || p.atkCd > 0) return;
  if (d.kind === 'melee') {
    const cost = d.stam * (p.buffs.energia > 0 ? 0 : 1);
    if (p.stam < cost) { if (pressed) floatText(p.x, p.y - 44, 'Sem energia!', '#ffd23a', 12); return; }
    p.stam -= cost; p.atkCd = 1 / d.rate; p.swing = p.swingDur = Math.min(0.28, 0.8 / d.rate);
    Sfx.play('swing');
    const dmgBase = weaponDmg(w) * (1 + p.attr.forca * 0.08);
    const reach = d.range + 6; let hits = 0;
    for (const e of G.enemies.slice()) {
      if (e.dormant || e.hp <= 0) continue;
      const dd = dist(p.x, p.y - 10, e.x, e.y - 10 * e.d.scale);
      if (dd > reach + e.r) continue;
      if (Math.abs(angDiff(p.aim, Math.atan2(e.y - p.y, e.x - p.x))) > d.arc / 2 && dd > e.r + 8) continue;
      const crit = Math.random() * 100 < stats().crit + (d.crit || 0);
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      damageEnemy(e, dmgBase * (crit ? 2 : 1) * rnd(0.9, 1.1), { kx: Math.cos(a) * d.knock, ky: Math.sin(a) * d.knock, crit, stun: d.stun });
      hits++;
    }
    if (hits) { shake(3 + hits); Sfx.play('hit'); }
    alertAt(p.x, p.y, d.noise);
  } else {
    if (p.reloading > 0) return;
    if ((w.mag || 0) <= 0) { if (pressed) { if (countItem(d.ammo) > 0) startReload(); else { Sfx.play('empty'); floatText(p.x, p.y - 44, 'Sem munição!', '#ff7272', 12); p.atkCd = 0.3; } } return; }
    if (!d.auto && !pressed && !Input.touchMode) return;
    w.mag--; p.atkCd = 1 / d.rate;
    const dmgBase = weaponDmg(w) * (1 + p.attr.pontaria * 0.08);
    const spread = d.spread * (1 - Math.min(0.6, p.attr.pontaria * 0.08)) * (p.moving ? 1.3 : 1);
    const mx = p.x + Math.cos(p.aim) * 22, my = p.y - 20 + Math.sin(p.aim) * 22;
    for (let i = 0; i < d.pellets; i++) {
      const a = p.aim + rnd(-spread, spread) * (d.pellets > 1 ? 1 : 0.5);
      const sp = d.speed * rnd(0.92, 1.05);
      G.bullets.push({ x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: dmgBase, pierce: d.pierce, life: d.pellets > 1 ? 0.35 : 1.2, hit: new Set(), arrow: d.arrow, knock: d.knock, crit: stats().crit + (d.crit || 0) });
    }
    Sfx.play(d.sfx); if (!d.arrow) { addLight(mx, my, 120, 0.06); particles(mx, my, 4, '#ffd27a', 140, 0.12, 2); }
    shake(d.pellets > 1 ? 6 : d.dmg > 60 ? 5 : 2);
    alertAt(p.x, p.y, d.noise);
    if (w.mag <= 0 && countItem(d.ammo) > 0) setTimeout(() => { if (G.state === 'play' && activeWeapon() === w && w.mag <= 0) startReload(); }, 250);
  }
}
function startReload() {
  const p = G.player; const w = activeWeapon(); const d = ITEMS[w.id];
  if (d.kind !== 'ranged' || p.reloading > 0) return;
  if (w.mag >= magSize(w)) return;
  if (countItem(d.ammo) <= 0) { floatText(p.x, p.y - 44, 'Sem ' + ITEMS[d.ammo].name.toLowerCase() + '!', '#ff7272', 12); Sfx.play('empty'); return; }
  p.reloading = d.reload; p.reloadMax = d.reload; Sfx.play('reload');
}
function finishReload() {
  const w = activeWeapon(); const d = ITEMS[w.id]; if (d.kind !== 'ranged') return;
  const need = magSize(w) - w.mag; const have = countItem(d.ammo); const t = Math.min(need, have);
  removeItem(d.ammo, t); w.mag += t; Sfx.play('equip');
}
function swapWeapon() {
  const p = G.player; p.reloading = 0;
  p.active = p.active === 0 ? 1 : 0;
  Sfx.play('equip'); notify('Arma: ' + itemName(activeWeapon()), RARITY[activeWeapon().rar || 0].c);
}
function findTarget(range, pref) {
  const p = G.player; let best = null, bs = 1e9;
  for (const e of G.enemies) {
    if (e.dormant || e.hp <= 0) continue;
    const d = dist(p.x, p.y, e.x, e.y); if (d > range + e.r) continue;
    if (!los(p.x, p.y - 12, e.x, e.y - 12)) continue;
    let sc = d; if (pref != null) sc *= 1 + Math.abs(angDiff(pref, Math.atan2(e.y - p.y, e.x - p.x))) * 1.3;
    if (e.state === 'windup' || e.d.exploder) sc *= 0.8;
    if (sc < bs) { bs = sc; best = e; }
  }
  return best;
}
function throwItem() {
  const p = G.player; let id = p.throwSel;
  if (countItem(id) <= 0) { id = id === 'granada' ? 'molotov' : 'granada'; if (countItem(id) <= 0) { floatText(p.x, p.y - 44, 'Nada para arremessar', '#aaa', 12); return; } p.throwSel = id; }
  if (p.throwCd > 0) return; p.throwCd = 0.6;
  removeItem(id, 1);
  let tx, ty; const tg = findTarget(320, Input.touchMode ? null : p.aim);
  if (tg) { tx = tg.x; ty = tg.y; }
  else if (Input.touchMode) { tx = p.x + Math.cos(p.aim) * 220; ty = p.y + Math.sin(p.aim) * 220; }
  else { const m = Input.worldMouse(); tx = m.x; ty = m.y; const dd = dist(p.x, p.y, tx, ty); if (dd > 300) { tx = p.x + (tx - p.x) / dd * 300; ty = p.y + (ty - p.y) / dd * 300; } }
  G.throws.push({ x: p.x, y: p.y - 20, sx: p.x, sy: p.y - 20, tx, ty, t: 0, dur: 0.6, type: id, spin: 0 });
  Sfx.play('swing');
}
function quickHeal() {
  const p = G.player; const miss = maxHp(p) - p.hp;
  const order = miss > 50 ? ['kit', 'bandagem', 'enlatado'] : ['bandagem', 'enlatado', 'kit'];
  if (p.poison > 0 && countItem('antidoto')) return useItem(p.inv.find(s => s && s.id === 'antidoto'));
  if (miss <= 0) { floatText(p.x, p.y - 44, 'Vida cheia', '#aaa', 12); return; }
  for (const id of order) { const it = p.inv.find(s => s && s.id === id); if (it) return useItem(it); }
  floatText(p.x, p.y - 44, 'Sem itens de cura!', '#ff7272', 12);
}
function useItem(it) {
  if (!it) return; const p = G.player; const d = ITEMS[it.id];
  if (d.type === 'consumable') {
    const s = stats();
    if (d.heal) { const h = Math.round(d.heal * (1 + s.heal / 100)); p.hp = Math.min(maxHp(p), p.hp + h); floatText(p.x, p.y - 44, '+' + h, '#6f6', 16); }
    if (d.stamina) p.stam = Math.min(maxStam(p), p.stam + d.stamina);
    if (d.cure) { p.poison = 0; }
    if (d.buff) { p.buffs[d.buff] = d.dur; notify(d.name + ' ativo por ' + d.dur + 's', '#7fdcff'); }
    Sfx.play('heal'); particles(p.x, p.y - 20, 10, '#7f7', 60, 0.6, 3);
    it.qty--; if (it.qty <= 0) { const i = p.inv.indexOf(it); if (i >= 0) p.inv[i] = null; }
    return true;
  }
  if (d.type === 'note') { if (!G.readNotes.includes(it.note)) G.readNotes.push(it.note); UI.showNote(it); return true; }
  if (d.type === 'weapon' || d.type === 'clothing') return equipItem(it);
  if (d.type === 'throwable') { p.throwSel = it.id; notify('Arremessável: ' + d.name); return true; }
  return false;
}
function equipItem(it, target = 'joaquim', forceSlot) {
  const p = G.player; const d = ITEMS[it.id]; const i = p.inv.indexOf(it);
  if (target === 'marina') {
    if (d.type !== 'clothing') return false;
    const old = G.marina[d.slot]; G.marina[d.slot] = it; if (i >= 0) p.inv[i] = old || null; else if (old) addItem(old);
    Sfx.play('equip'); return true;
  }
  let slot = d.type === 'weapon' ? (forceSlot || (p.eq.w1 ? (p.eq.w2 ? (p.active === 0 ? 'w1' : 'w2') : 'w2') : 'w1')) : d.slot;
  const old = p.eq[slot]; p.eq[slot] = it;
  if (i >= 0) p.inv[i] = old || null; else if (old && !addItem(old)) dropItem(old, p.x, p.y);
  if (d.type === 'weapon') { p.active = slot === 'w1' ? 0 : 1; p.reloading = 0; }
  fixInvSize(); p.hp = Math.min(p.hp, maxHp(p));
  Sfx.play('equip'); return true;
}
function unequip(slot, target = 'joaquim') {
  const p = G.player; const holder = target === 'marina' ? G.marina : p.eq; const it = holder[slot]; if (!it) return;
  if (p.inv.indexOf(null) < 0) { UI.toast('Inventário cheio!'); return; }
  holder[slot] = null; addItem(it); if (target !== 'marina') fixInvSize(); Sfx.play('equip');
}
function dropItem(it, x, y) { G.items.push({ x: x + rnd(-14, 14), y: y + rnd(-14, 14), item: it, t: 0 }); }

// ===== Dano =====
function damageEnemy(e, dmg, o = {}) {
  if (e.hp <= 0) return;
  if (e.stunned > 0 && e.d.boss) dmg *= 2;
  dmg = Math.round(dmg); e.hp -= dmg; e.flash = 0.12;
  if (!e.dormant) e.alert = true;
  const kr = 1 - (e.d.knockRes || 0);
  if (o.kx) { e.kx += o.kx * kr; e.ky += o.ky * kr; }
  if (o.stun && !e.d.boss) e.stun = Math.max(e.stun, o.stun);
  particles(e.x, e.y - 18 * e.d.scale, o.crit ? 10 : 5, e.d.boss ? '#5a1a5a' : '#6a0a0a', 140, 0.45, 3, 300);
  if (SETTINGS.dmgNums) floatText(e.x + rnd(-8, 8), e.y - 40 * e.d.scale, (o.crit ? dmg + '!' : '' + dmg), o.crit ? '#ffd23a' : o.fire ? '#ff9a3a' : o.poison ? '#9f6' : '#fff', o.crit ? 18 : 13);
  if (o.crit) Sfx.play('crit');
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  const p = G.player;
  Sfx.play('die'); buzz(12); particles(e.x, e.y - 15, 18, '#5a0a0a', 180, 0.7, 4, 300); bloodDecal(e.x, e.y, e.d.scale);
  G.kills++; gainXp(Math.round(e.d.xp * (1 + G.ngPlus * 0.3)));
  if (e.d.exploder) explode(e.x, e.y, 90, e.dmg, false);
  const ci = G.chapter;
  if (e.d.leader) {
    G.items.push({ x: e.x, y: e.y, item: makeItem('bandagem', { rar: 4 }), key: true, t: 0 });
    dropItem(rollCategory(Math.random() < 0.5 ? 'weapon' : 'clothing', ci, 30), e.x, e.y);
    dropItem(rollCategory('ammo', ci), e.x, e.y);
    notify('O Líder caiu! Pegue a ' + KEY_NAMES[ci] + '!', '#ffd23a');
  } else if (e.d.boss) {
    bossDefeated(e);
  } else {
    const c = { comum: 0.28, corredor: 0.25, cuspidor: 0.35, brutamontes: 0.8, explosivo: 0.1 }[e.type] || 0.25;
    if (Math.random() < c) dropItem(rollCategory(weighted([['ammo', 5], ['consumable', 3], ['clothing', 1.2], ['weapon', 0.6], ['throwable', 0.8]]), ci, e.type === 'brutamontes' ? 20 : 0), e.x, e.y);
  }
  const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1);
}
function hurtPlayer(dmg, src = 'Zumbi', type = 'hit') {
  const p = G.player; if (p.hp <= 0) return;
  if (type === 'hit' && (p.iframes > 0 || p.roll > 0)) return;
  const s = stats();
  if (type === 'hit') dmg = dmg * (1 - s.armor / (s.armor + 45));
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg; p.hurt = 0.25; p.killer = src;
  if (type === 'hit') { p.iframes = 0.35; shake(7); Sfx.play('hurt'); buzz(40); particles(p.x, p.y - 20, 8, '#a00', 120, 0.4, 3, 300); }
  floatText(p.x + rnd(-6, 6), p.y - 46, '-' + dmg, '#ff4a4a', 15);
  if (p.hp <= 0) { p.hp = 0; playerDie(); }
}
function explode(x, y, radius, dmg, fromPlayer) {
  Sfx.play('boom'); shake(16); buzz(70); addLight(x, y, radius * 3, 0.35, 'rgba(255,170,80,1)');
  particles(x, y, 40, '#ffb347', 300, 0.6, 5); particles(x, y, 25, '#555', 160, 1, 6);
  G.hazards.push({ type: 'ring', x, y, r: 0, max: radius, life: 0.3, maxLife: 0.3 });
  bloodDecal(x, y, 1.6, 'rgba(10,10,10,.6)');
  for (const e of G.enemies.slice()) { if (e.dormant) continue; const d = dist(x, y, e.x, e.y); if (d < radius + e.r) { const a = Math.atan2(e.y - y, e.x - x); damageEnemy(e, dmg * (1 - d / (radius + e.r) * 0.5), { kx: Math.cos(a) * 400, ky: Math.sin(a) * 400 }); } }
  const p = G.player; const d = dist(x, y, p.x, p.y); if (d < radius + p.r) hurtPlayer(dmg * (fromPlayer ? 0.4 : 0.8) * (1 - d / (radius + 20) * 0.5), fromPlayer ? 'Sua própria granada' : 'Zumbi Explosivo');
  alertAt(x, y, 600);
}

// ===== Atualização =====
function update(dt) {
  const p = G.player; G.time += dt; G.playtime += dt;
  // --- entrada ---
  let mx = 0, my = 0;
  if (Input.key('KeyW') || Input.key('ArrowUp')) my -= 1; if (Input.key('KeyS') || Input.key('ArrowDown')) my += 1;
  if (Input.key('KeyA') || Input.key('ArrowLeft')) mx -= 1; if (Input.key('KeyD') || Input.key('ArrowRight')) mx += 1;
  if (Input.touch.mx || Input.touch.my) { mx = Input.touch.mx; my = Input.touch.my; }
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  // mira automática: escolhe o inimigo visível mais adequado
  const aw = ITEMS[activeWeapon().id];
  let pref;
  if (Input.touchMode) { if (ml > 0.2) p.face = Math.atan2(my, mx); pref = p.face != null ? p.face : p.aim; }
  else { const wm = Input.worldMouse(); pref = Math.atan2(wm.y - (p.y - 20), wm.x - p.x); }
  p.tgtT = (p.tgtT || 0) - dt;
  if (p.tgtT <= 0 || !G.target || G.target.hp <= 0) { p.tgtT = 0.1; G.target = findTarget(aw.kind === 'melee' ? aw.range + 120 : 520, Input.touchMode ? null : pref); }
  const firingNow = Input.mouse.down || Input.mouse.pressed || Input.touch.fire || Input.touch.firePressed;
  if (firingNow) p.lockT = 0.5; else p.lockT = (p.lockT || 0) - dt;
  if (G.target && (Input.touchMode || p.lockT > 0)) { const t = G.target; p.aim = Math.atan2(t.y - 14 * t.d.scale - (p.y - 20), t.x - p.x); }
  else p.aim = pref;
  const s = stats(); const mStam = maxStam(p);
  // timers
  p.atkCd -= dt; p.rollCd -= dt; p.iframes -= dt; p.hurt -= dt; p.throwCd = (p.throwCd || 0) - dt; if (p.swing > 0) p.swing -= dt;
  for (const k in p.buffs) { p.buffs[k] -= dt; if (p.buffs[k] <= 0) delete p.buffs[k]; }
  if (p.reloading > 0) { p.reloading -= dt; if (p.reloading <= 0) finishReload(); }
  // status
  if (p.poison > 0) { if (s.poisonImmune) p.poison = 0; else { p.poison -= dt; p.poisonTick = (p.poisonTick || 0) - dt; if (p.poisonTick <= 0) { p.poisonTick = 0.5; hurtPlayer(2.5, 'Veneno', 'dot'); } } }
  if (p.burn > 0) { if (s.fireImmune) p.burn = 0; else { p.burn -= dt; p.burnTick = (p.burnTick || 0) - dt; if (p.burnTick <= 0) { p.burnTick = 0.4; hurtPlayer(4, 'Fogo', 'dot'); particles(p.x, p.y - 20, 3, '#ff8a2a', 50, 0.4, 3, -100); } } }
  if (G.state !== 'play') return;
  // movimento
  let speed = 172 * (1 + s.speed / 100);
  if (p.roll > 0) {
    p.roll -= dt; moveEnt(p, p.rollDx * 400 * dt, p.rollDy * 400 * dt);
  } else {
    if (p.reloading > 0) speed *= 0.8;
    moveEnt(p, mx * speed * dt, my * speed * dt);
  }
  p.moving = ml > 0.1 || p.roll > 0; if (p.moving) p.walk += dt * 12;
  p.stamRegenDelay = (p.stamRegenDelay || 0) - dt;
  if (p.stamRegenDelay <= 0) p.stam = Math.min(mStam, p.stam + 28 * dt);
  // ações de borda
  if (Input.consume('Space')) {
    if (p.rollCd <= 0 && p.roll <= 0 && (p.stam >= 22 || p.buffs.energia)) {
      if (!p.buffs.energia) p.stam -= 22; p.stamRegenDelay = 0.5;
      let dx = mx, dy = my; if (!ml) { dx = Math.cos(p.aim); dy = Math.sin(p.aim); }
      const l = Math.hypot(dx, dy) || 1; p.rollDx = dx / l; p.rollDy = dy / l; p.roll = 0.32; p.rollCd = 0.55; p.iframes = 0.36; Sfx.play('roll');
    }
  }
  if (Input.consume('KeyR')) startReload();
  if (Input.consume('KeyQ') || Input.wheel) { Input.wheel = 0; swapWeapon(); }
  if (Input.consume('KeyG')) throwItem();
  if (Input.consume('KeyH')) quickHeal();
  if (Input.consume('KeyE')) interact();
  for (let i = 1; i <= 2; i++) if (Input.consume('Digit' + i)) { if (p.active !== i - 1) swapWeapon(); }
  if (firingNow) { playerAttack(Input.mouse.pressed || Input.touch.firePressed); p.idleT = 0; }
  else p.idleT = (p.idleT || 0) + dt;
  Input.mouse.pressed = false; Input.touch.firePressed = false;
  // recarga automática quando parado de atirar
  if (aw.kind === 'ranged' && p.idleT > 0.9 && p.reloading <= 0) { const w = activeWeapon(); if (w.mag < magSize(w) && countItem(aw.ammo) > 0) startReload(); }

  // pegar itens ao passar por cima (no celular, todos; no PC, munição e chave)
  for (let i = G.items.length - 1; i >= 0; i--) {
    const gi = G.items[i]; gi.t += dt;
    if (gi.t > 0.5 && dist(gi.x, gi.y, p.x, p.y) < 26 && (gi.key || Input.touchMode || ITEMS[gi.item.id].type === 'ammo')) pickupGround(gi, true);
  }
  // fluxo de perseguição
  computeFlow();
  updateEnemies(dt);
  updateProjectiles(dt);
  updateHazards(dt);
  // saída
  const lv = G.level;
  if (lv.exit && dist(p.x, p.y, lv.exit.x, lv.exit.y) < 26) {
    if (G.hasKey) { G.hasKey = false; Sfx.play('door'); nextChapter(); return; }
    else if (G.time - G.lastExitMsg > 3) { G.lastExitMsg = G.time; Sfx.play('locked'); UI.toast('🔒 Trancado. O Líder da Horda tem a ' + KEY_NAMES[G.chapter] + '.'); }
  }
  // efeitos
  for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.life -= dt; if (f.life <= 0) { G.fx.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.grav * dt; f.vx *= 0.92; f.vy *= f.grav ? 1 : 0.92; }
  for (let i = G.texts.length - 1; i >= 0; i--) { const t = G.texts[i]; t.life -= dt; t.y += t.vy * dt; t.vy *= 0.95; if (t.life <= 0) G.texts.splice(i, 1); }
  for (let i = G.lights.length - 1; i >= 0; i--) { G.lights[i].life -= dt; if (G.lights[i].life <= 0) G.lights.splice(i, 1); }
  for (const n of notifyList) n.t -= dt; notifyList = notifyList.filter(n => n.t > 0);
  // câmera
  const lookA = Input.touchMode ? 0 : 60;
  const tx = p.x + Math.cos(p.aim) * lookA, ty = p.y + Math.sin(p.aim) * lookA * 0.7;
  G.cam.x = lerp(G.cam.x, tx, Math.min(1, dt * 6)); G.cam.y = lerp(G.cam.y, ty, Math.min(1, dt * 6));
  G.cam.shake = Math.max(0, G.cam.shake - dt * 40);
}

function updateEnemies(dt) {
  const p = G.player;
  for (const e of G.enemies.slice()) {
    if (e.hp <= 0) continue;
    e.flash -= dt; e.atkCd -= dt; e.t += dt;
    // status
    if (e.burn > 0) { e.burn -= dt; e.burnTick = (e.burnTick || 0) - dt; if (e.burnTick <= 0) { e.burnTick = 0.4; damageEnemy(e, 9, { fire: true }); particles(e.x, e.y - 20, 3, '#ff8a2a', 60, 0.4, 3, -120); if (e.hp <= 0) continue; } }
    // empurrão
    if (e.kx || e.ky) { moveEnt(e, e.kx * dt, e.ky * dt); e.kx *= Math.pow(0.0015, dt); e.ky *= Math.pow(0.0015, dt); if (Math.abs(e.kx) < 5) e.kx = 0; if (Math.abs(e.ky) < 5) e.ky = 0; }
    if (e.dormant) continue;
    if (e.stun > 0) { e.stun -= dt; continue; }
    if (e.d.boss) { updateBoss(e, dt); continue; }
    const dp = dist(e.x, e.y, p.x, p.y);
    e.losT -= dt; if (e.losT <= 0) { e.losT = 0.25 + Math.random() * 0.1; e.los = dp < 500 && los(e.x, e.y - 10, p.x, p.y - 10); }
    if (!e.alert) {
      if ((dp < e.d.sight && e.los) || dp < 70) { e.alert = true; Sfx.play('groan'); }
      // vagar
      e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = rnd(1.5, 4); e.wander = Math.random() < 0.4 ? null : rnd(0, TAU); }
      if (e.wander != null) { const hit = moveEnt(e, Math.cos(e.wander) * e.spd * 0.3 * dt, Math.sin(e.wander) * e.spd * 0.3 * dt); if (hit) e.wander = rnd(0, TAU); e.walk += dt * 5; e.dir = Math.cos(e.wander) >= 0 ? 1 : -1; e.moving = true; } else e.moving = false;
      continue;
    }
    if (!e.los && dp > 700) { e.lostT += dt; if (e.lostT > 6) { e.alert = false; continue; } } else e.lostT = 0;
    e.groanT -= dt; if (e.groanT <= 0) { e.groanT = rnd(4, 9); if (dp < 400) Sfx.play('groan'); }
    const ang = Math.atan2(p.y - e.y, p.x - e.x); e.dir = Math.cos(ang) >= 0 ? 1 : -1;
    // estados de ataque
    if (e.state === 'windup') {
      e.t2 -= dt; e.flash = Math.max(e.flash, (Math.sin(e.t * 40) > 0) ? 0.6 : 0);
      if (e.t2 <= 0) {
        if (e.d.exploder) { e.hp = 0; killEnemy(e); continue; }
        if (e.charging) { e.state = 'charge'; e.t2 = 1.0; Sfx.play('roar'); }
        else { e.state = 'chase'; e.atkCd = e.d.atkCd; if (dist(e.x, e.y, p.x, p.y) < e.d.reach + p.r + e.r * 0.6) hurtPlayer(e.dmg, e.d.name); }
      }
      continue;
    }
    if (e.state === 'charge') {
      e.t2 -= dt; const hit = moveEnt(e, Math.cos(e.chargeA) * 340 * dt, Math.sin(e.chargeA) * 340 * dt); e.walk += dt * 20; e.moving = true;
      if (dist(e.x, e.y, p.x, p.y) < e.r + p.r + 6) { hurtPlayer(e.dmg * 1.2, e.d.name); e.state = 'chase'; e.chargeCd = 5; const a = e.chargeA; p.x += 0; moveEnt(p, Math.cos(a) * 30, Math.sin(a) * 30); }
      else if (hit || e.t2 <= 0) { e.state = 'chase'; e.chargeCd = 5; if (hit) { e.stun = 1.2; shake(8); Sfx.play('slam'); } }
      continue;
    }
    e.state = 'chase';
    // cuspidor: mantém distância e cospe
    if (e.d.spitter) {
      e.spitCd -= dt;
      if (e.los && dp < 330 && e.spitCd <= 0) {
        e.spitCd = rnd(2.2, 3.2); const a = Math.atan2(p.y - e.y, p.x - e.x);
        G.ebullets.push({ x: e.x, y: e.y - 22, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, life: 1.6, dmg: e.dmg, acid: true, src: e.d.name });
        Sfx.play('spit');
      }
      if (e.los && dp < 170) { moveEnt(e, -Math.cos(ang) * e.spd * dt, -Math.sin(ang) * e.spd * dt); e.walk += dt * 8; e.moving = true; continue; }
      if (e.los && dp < 260) { e.moving = false; continue; }
    }
    // brutamontes: investida
    if (e.d.charge) {
      e.chargeCd -= dt;
      if (e.chargeCd <= 0 && e.los && dp > 110 && dp < 320) { e.state = 'windup'; e.charging = true; e.t2 = 0.7; e.chargeA = ang; continue; }
    }
    // ataque corpo-a-corpo
    if (dp < e.d.reach + p.r + e.r * 0.5 && e.atkCd <= 0) { e.state = 'windup'; e.charging = false; e.t2 = e.d.windup; continue; }
    // movimento
    let a = ang;
    if (!(e.los && dp < 260)) { const fa = flowDir(e); if (fa != null) a = fa; }
    if (dp > e.r + p.r) { moveEnt(e, Math.cos(a) * e.spd * dt, Math.sin(a) * e.spd * dt); e.walk += dt * (e.spd / 8); e.moving = true; }
  }
  // separação
  const es = G.enemies;
  for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
    const a = es[i], b = es[j]; const dx = b.x - a.x, dy = b.y - a.y; const rr2 = a.r + b.r; const d2 = dx * dx + dy * dy;
    if (d2 < rr2 * rr2 && d2 > 0.01) { const d = Math.sqrt(d2), push = (rr2 - d) / 2; const nx = dx / d, ny = dy / d;
      const wa = a.d.boss ? 0 : 1, wb = b.d.boss ? 0 : 1; moveEnt(a, -nx * push * wa, -ny * push * wa); moveEnt(b, nx * push * wb, ny * push * wb); }
  }
}

// ===== Chefe: Zumbi Supremo =====
function updateBoss(b, dt) {
  const p = G.player; const dp = dist(b.x, b.y, p.x, p.y); const ang = Math.atan2(p.y - b.y, p.x - b.x);
  const hpPct = b.hp / b.maxHp;
  const newPhase = hpPct < 0.3 ? 3 : hpPct < 0.62 ? 2 : 1;
  if (newPhase !== b.phase) { b.phase = newPhase; Sfx.play('roar'); shake(14); UI.toast(newPhase === 2 ? '⚠ O Supremo está furioso!' : '⚠ O Supremo entrou em FÚRIA!'); summon(newPhase === 2 ? 'corredor' : 'explosivo', 3); }
  const rage = b.phase === 3 ? 1.45 : b.phase === 2 ? 1.15 : 1;
  if (b.stunned > 0) { b.stunned -= dt; b.flash = Math.max(b.flash, 0.15); return; }
  b.dir = Math.cos(ang) >= 0 ? 1 : -1;
  if (b.state === 'slam') {
    b.t2 -= dt; b.flash = Math.sin(b.t * 30) > 0 ? 0.5 : 0;
    if (b.t2 <= 0) { b.state = 'chase'; Sfx.play('slam'); shake(18); G.hazards.push({ type: 'shock', x: b.x, y: b.y, r: 0, max: 170, life: 0.45, maxLife: 0.45, dmg: b.dmg, hit: false }); particles(b.x, b.y, 30, '#6a3a5a', 260, 0.6, 5); }
    return;
  }
  if (b.state === 'chargeWind') {
    b.t2 -= dt; b.chargeA = lerp(b.chargeA, ang, 0); b.flash = Math.sin(b.t * 30) > 0 ? 0.5 : 0;
    if (b.t2 <= 0) { b.state = 'charge'; b.t2 = 1.6; Sfx.play('roar'); }
    return;
  }
  if (b.state === 'charge') {
    b.t2 -= dt; const hit = moveEnt(b, Math.cos(b.chargeA) * 470 * dt, Math.sin(b.chargeA) * 470 * dt); b.walk += dt * 22; b.moving = true;
    particles(b.x, b.y, 1, '#3a2030', 60, 0.5, 4);
    if (dp < b.r + p.r + 4 && !b.chargeHit) { b.chargeHit = true; hurtPlayer(b.dmg * 1.3, 'Zumbi Supremo'); moveEnt(p, Math.cos(b.chargeA) * 50, Math.sin(b.chargeA) * 50); }
    if (hit) { b.state = 'chase'; b.stunned = 2.2; shake(20); Sfx.play('slam'); UI.toast('O Supremo está ATORDOADO! Dano dobrado!'); particles(b.x, b.y, 30, '#999', 200, 0.8, 5); }
    else if (b.t2 <= 0) b.state = 'chase';
    return;
  }
  // perseguição + escolha de habilidade
  b.bossCd -= dt * rage; b.atkCd -= 0;
  if (dp < b.d.reach + p.r && b.atkCd <= 0) { b.state = 'slam'; b.t2 = 0.75 / rage; b.atkCd = 1.6; return; }
  if (b.bossCd <= 0) {
    const opts = [['slam', 2], ['summon', G.enemies.length < 10 ? 2 : 0], ['acid', 2.5]];
    if (b.phase >= 2) opts.push(['charge', 3]);
    if (b.phase >= 3) opts.push(['rain', 3]);
    const pickA = weighted(opts); b.bossCd = rnd(2.4, 3.6);
    if (pickA === 'slam') { b.state = 'slam'; b.t2 = 0.8 / rage; return; }
    if (pickA === 'summon') { summon(b.phase === 1 ? 'comum' : pick(['comum', 'corredor', 'cuspidor']), b.phase + 1); Sfx.play('roar'); }
    if (pickA === 'acid') { const n = 3 + b.phase * 2; for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * 0.22; G.ebullets.push({ x: b.x, y: b.y - 60, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, life: 2, dmg: b.dmg * 0.45, acid: true, big: true, src: 'Zumbi Supremo' }); } Sfx.play('spit'); }
    if (pickA === 'charge') { b.state = 'chargeWind'; b.t2 = 0.8; b.chargeA = ang; b.chargeHit = false; return; }
    if (pickA === 'rain') { for (let i = 0; i < 7; i++) { const x = p.x + rnd(-170, 170), y = p.y + rnd(-170, 170); G.hazards.push({ type: 'warn', x, y, r: 48, life: 1.1, maxLife: 1.1 }); } G.hazards.push({ type: 'warn', x: p.x, y: p.y, r: 48, life: 1.1, maxLife: 1.1 }); }
  }
  if (dp > b.r + p.r) { moveEnt(b, Math.cos(ang) * b.spd * rage * dt, Math.sin(ang) * b.spd * rage * dt); b.walk += dt * 6; b.moving = true; }
}
function summon(type, n) {
  const b = G.boss; if (!b) return;
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU); const x = b.x + Math.cos(a) * 80, y = b.y + Math.sin(a) * 80; if (!blocked(x, y, 12)) { const e = spawnEnemy(type, x, y); e.alert = true; particles(x, y, 12, '#3a1a2a', 120, 0.6, 4); } }
}
function bossDefeated(b) {
  G.boss = null; shake(30); Sfx.play('roar'); buzz([80, 60, 200]);
  for (let i = 0; i < 5; i++) setTimeout(() => { explodeFx(b.x + rnd(-40, 40), b.y + rnd(-60, 10)); }, i * 180);
  for (const e of G.enemies.slice()) if (e !== b) { e.hp = 0; particles(e.x, e.y, 10, '#5a0a0a', 120, 0.5, 3); }
  G.enemies = G.enemies.filter(e => e === b);
  dropItem(rollCategory('weapon', 3, 100), b.x, b.y); dropItem(rollCategory('clothing', 3, 100), b.x, b.y); dropItem(rollCategory('clothing', 3, 60), b.x, b.y);
  G.objective = 'Liberte a Marina da jaula (E)';
  setTimeout(() => UI.playScene('victory'), 1200);
}
function explodeFx(x, y) { Sfx.play('boom'); particles(x, y, 30, '#b03070', 240, 0.7, 5); addLight(x, y, 260, 0.3, 'rgba(255,80,160,1)'); }

function updateProjectiles(dt) {
  const p = G.player;
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const b = G.bullets[i]; b.life -= dt; let dead = b.life <= 0;
    const steps = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 8);
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      if (tileAt(b.x, b.y) === T_WALL) { dead = true; particles(b.x, b.y, 4, '#ccc', 90, 0.2, 2); break; }
      for (const e of G.enemies) {
        if (e.dormant || b.hit.has(e) || e.hp <= 0) continue;
        if (dist(b.x, b.y, e.x, e.y - 14 * e.d.scale) < e.r + 4 + 6 * e.d.scale) {
          b.hit.add(e); const crit = Math.random() * 100 < b.crit; const a = Math.atan2(b.vy, b.vx);
          damageEnemy(e, b.dmg * (crit ? 2 : 1) * rnd(0.9, 1.1), { kx: Math.cos(a) * b.knock, ky: Math.sin(a) * b.knock, crit });
          Sfx.play('hit');
          if (b.pierce-- <= 0) { dead = true; break; }
        }
      }
    }
    if (dead) G.bullets.splice(i, 1);
  }
  for (let i = G.ebullets.length - 1; i >= 0; i--) {
    const b = G.ebullets[i]; b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; let dead = b.life <= 0;
    if (tileAt(b.x, b.y) === T_WALL) dead = true;
    if (!dead && dist(b.x, b.y, p.x, p.y - 14) < p.r + (b.big ? 10 : 6)) {
      dead = true; hurtPlayer(b.dmg, b.src);
      if (b.acid && !stats().poisonImmune && p.roll <= 0) { p.poison = Math.max(p.poison, 4); notify('☠ Envenenado! Use um antídoto ou kit médico.', '#9f6'); }
    }
    if (dead) { if (b.acid) { G.hazards.push({ type: 'acid', x: b.x, y: b.y, r: b.big ? 34 : 24, life: 3, maxLife: 3 }); particles(b.x, b.y, 8, '#9fdc4a', 90, 0.4, 3); } G.ebullets.splice(i, 1); }
  }
  for (let i = G.throws.length - 1; i >= 0; i--) {
    const t = G.throws[i]; t.t += dt; t.spin += dt * 14; const k = Math.min(1, t.t / t.dur);
    t.x = lerp(t.sx, t.tx, k); t.y = lerp(t.sy, t.ty, k) - Math.sin(k * Math.PI) * 60;
    if (k >= 1 && !t.landed) { t.landed = true; t.fuse = t.type === 'granada' ? 0.7 : 0; t.y = t.ty; }
    if (t.landed) {
      t.fuse -= dt;
      if (t.fuse <= 0) {
        const d = ITEMS[t.type];
        if (t.type === 'granada') explode(t.tx, t.ty, d.radius, d.dmg, true);
        else { Sfx.play('fire'); Sfx.play('boom'); G.hazards.push({ type: 'fire', x: t.tx, y: t.ty, r: d.radius, life: 5, maxLife: 5, dmg: d.dmg }); particles(t.tx, t.ty, 25, '#ff8a2a', 200, 0.6, 4); alertAt(t.tx, t.ty, 300); }
        G.throws.splice(i, 1);
      }
    }
  }
}
function updateHazards(dt) {
  const p = G.player;
  for (let i = G.hazards.length - 1; i >= 0; i--) {
    const h = G.hazards[i]; h.life -= dt;
    if (h.type === 'ring' || h.type === 'shock') { h.r = h.max * (1 - h.life / h.maxLife); if (h.type === 'shock' && !h.hit && Math.abs(dist(h.x, h.y, p.x, p.y) - h.r) < 22 && p.roll <= 0) { h.hit = true; hurtPlayer(h.dmg, 'Zumbi Supremo'); } }
    if (h.type === 'acid' && dist(h.x, h.y, p.x, p.y) < h.r && !stats().poisonImmune) { p.poison = Math.max(p.poison, 2); }
    if (h.type === 'fire') {
      if (Math.random() < 0.5) particles(h.x + rnd(-h.r, h.r) * 0.7, h.y + rnd(-h.r, h.r) * 0.6, 1, Math.random() < 0.5 ? '#ff8a2a' : '#ffd23a', 40, 0.6, 4, -120);
      if (Math.random() < 0.15) addLight(h.x, h.y, h.r * 3, 0.15, 'rgba(255,150,60,1)');
      for (const e of G.enemies) if (!e.dormant && dist(h.x, h.y, e.x, e.y) < h.r + e.r) { e.burn = Math.max(e.burn, 2); e.alert = true; }
      if (dist(h.x, h.y, p.x, p.y) < h.r && !stats().fireImmune) p.burn = Math.max(p.burn, 1.5);
    }
    if (h.type === 'warn' && h.life <= 0) { G.hazards.push({ type: 'acid', x: h.x, y: h.y, r: h.r, life: 3.5, maxLife: 3.5 }); if (dist(h.x, h.y, p.x, p.y) < h.r && p.roll <= 0) { hurtPlayer(14 * (1 + G.ngPlus * 0.3), 'Chuva Ácida'); } particles(h.x, h.y, 14, '#9fdc4a', 120, 0.5, 4); }
    if (h.life <= 0) G.hazards.splice(i, 1);
  }
}

// ===== Interação =====
function pickupGround(gi, auto) {
  const i = G.items.indexOf(gi); if (i < 0) return false;
  if (gi.key) { G.items.splice(i, 1); G.hasKey = true; G.objective = 'Vá até a saída (porta brilhante)'; Sfx.play('level'); buzz([40, 30, 40]); UI.toast('🗝️ ' + KEY_NAMES[G.chapter] + ' obtida! Encontre a saída.'); return true; }
  const name = itemName(gi.item), q = gi.item.qty;
  if (addItem(gi.item)) { G.items.splice(G.items.indexOf(gi), 1); Sfx.play('pickup'); notify('+ ' + (q > 1 ? q + ' ' : '') + name, RARITY[gi.item.rar || 0].c); return true; }
  if (!auto) UI.toast('Inventário cheio!');
  else if (!gi.warned) { gi.warned = true; notify('Mochila cheia: ' + name, '#ff9a6a'); }
  return false;
}
function nearestInteract() {
  const p = G.player; let best = null, bd = 46;
  for (const c of G.level.containers) { if (c.opened) continue; const d = dist(c.x, c.y, p.x, p.y); if (d < bd + (c.type === 'carro' ? 14 : 0)) { bd = d; best = { kind: 'cont', o: c }; } }
  for (const gi of G.items) { const d = dist(gi.x, gi.y, p.x, p.y); if (d < Math.min(bd, 36)) { bd = d; best = { kind: 'item', o: gi }; } }
  const lv = G.level;
  if (lv.cage && !G.boss && !G.cageOpen && dist(lv.cage.x, lv.cage.y + 20, p.x, p.y) < 70) best = { kind: 'cage' };
  return best;
}
function interact() {
  const n = nearestInteract(); if (!n) return;
  if (n.kind === 'cont') {
    const c = n.o; const r = mulberry32(G.seed * 31 + c.id * 977 + G.chapter);
    c.loot = c.loot || rollLoot(c.type, G.chapter, r);
    c.opened = true; G.opened[c.id] = 1; Sfx.play('open');
    UI.openLoot(c);
  } else if (n.kind === 'item') {
    pickupGround(n.o, false);
  } else if (n.kind === 'cage') {
    G.cageOpen = true; Sfx.play('door'); UI.playScene('ending', () => UI.showEnding());
  }
}

// ===== Fluxo do jogo =====
function playerDie() {
  UI.setState('dead'); Sfx.play('die'); shake(20);
  setTimeout(() => UI.showDeath(), 900);
}
function nextChapter() {
  const next = G.chapter + 1;
  G.opened = {}; G.hasKey = false; G.seed = (Math.random() * 1e9) | 0;
  const sceneKey = ['ch1', 'ch2', 'ch3', null][G.chapter];
  const go = () => UI.startChapter(next);
  G.state = 'cutscene';
  if (sceneKey) UI.playScene(sceneKey, go); else go();
}
