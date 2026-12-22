'use strict';
// Texturas, materiais, construtor de geometria e personagens articulados (tudo gerado por código)
const V3 = THREE.Vector3;
const colCache = {};
const col = (h) => colCache[h] || (colCache[h] = (() => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; })());
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- texturas ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function speckle(g, w, h, n, a, sz = 2) { for (let i = 0; i < n; i++) { const v = Math.random() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`; const s = 1 + Math.random() * sz; g.fillRect(Math.random() * w, Math.random() * h, s, s); } }
function stains(g, w, h, n, c, a) { for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * w * 0.2; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }
const TX = {
  asphalt: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8b8d90'; g.fillRect(0, 0, w, h); stains(g, w, h, 14, '30,30,34', 0.3); speckle(g, w, h, 5200, 0.3); g.strokeStyle = 'rgba(20,20,24,.55)'; for (let i = 0; i < 4; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += rnd(-22, 22), y += rnd(-22, 22)); g.stroke(); } }),
  concrete: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b4b2ac'; g.fillRect(0, 0, w, h); stains(g, w, h, 12, '70,64,56', 0.26); speckle(g, w, h, 2600, 0.16); g.fillStyle = 'rgba(40,36,30,.45)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }),
  tile: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6d6a64'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 200 + Math.random() * 40 | 0; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 3); } stains(g, w, h, 9, '60,48,34', 0.3); }),
  brick: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6e675f'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) { const v = 150 + Math.random() * 70 | 0; g.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.6 | 0})`; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 16 + 1, 62, 14); } stains(g, w, h, 9, '30,26,24', 0.35); speckle(g, w, h, 1600, 0.2); }),
  wood: () => canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < 8; x++) { const v = 160 + Math.random() * 50 | 0; g.fillStyle = `rgb(${v},${v * 0.76 | 0},${v * 0.54 | 0})`; g.fillRect(x * 32, 0, 31, h); g.fillStyle = 'rgba(40,24,12,.6)'; g.fillRect(x * 32 + 31, 0, 1, h); for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(60,36,18,.22)'; g.fillRect(x * 32 + Math.random() * 30, 0, 1, h); } } stains(g, w, h, 6, '30,20,12', 0.3); }),
  metal: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 3, 0, 3, h); } stains(g, w, h, 10, '104,52,22', 0.35); speckle(g, w, h, 900, 0.2); }),
  flesh: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9a5a55'; g.fillRect(0, 0, w, h); stains(g, w, h, 26, '40,8,14', 0.6); stains(g, w, h, 16, '216,150,130', 0.3); g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${40 + Math.random() * 40 | 0},10,34,.6)`; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) g.lineTo(x += rnd(-26, 26), y += rnd(-26, 26)); g.stroke(); } }),
  hazard: () => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d9b02c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1a18'; for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 16, 64); g.lineTo(i * 32 + 80, 0); g.lineTo(i * 32 + 64, 0); g.fill(); } }),
};
// fachada 4x4 janelas; retorna cor e mapa de luz
function facadeTex() {
  const lit = []; const r = rngOf(9);
  for (let i = 0; i < 64; i++) lit.push(r());
  const wins = (g, on) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) on(x * 64 + 14, y * 64 + 12, 36, 40, lit[y * 8 + x], g); };
  const a = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#a7a199'; g.fillRect(0, 0, w, h); stains(g, w, h, 20, '50,44,40', 0.35); speckle(g, w, h, 3000, 0.14); for (let y = 0; y < 8; y++) { g.fillStyle = 'rgba(30,26,24,.35)'; g.fillRect(0, y * 64 + 60, w, 4); } wins(g, (x, y, W, H, l) => { g.fillStyle = '#5c5650'; g.fillRect(x - 3, y - 3, W + 6, H + 6); g.fillStyle = l > 0.5 ? '#1b2026' : '#262a2e'; g.fillRect(x, y, W, H); g.fillStyle = 'rgba(150,170,190,.18)'; g.fillRect(x, y, W, 7); g.fillStyle = '#6a645c'; g.fillRect(x + W / 2 - 1, y, 2, H); if (l < 0.18) { g.fillStyle = '#6d543c'; g.fillRect(x - 3, y + 8, W + 6, 7); g.fillRect(x - 3, y + 24, W + 6, 7); } }); });
  const mk = (th) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); wins(g, (x, y, W, H, l) => { if (l > th) { g.fillStyle = l > 0.8 ? '#ffc873' : l > 0.5 ? '#ffe2ae' : '#bcd8ff'; g.fillRect(x, y, W, H); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + W / 2 - 1, y, 2, H); } }); });
  return { a, few: mk(0.93), many: mk(0.3) };
}
const Mat = {};
function initMaterials() {
  const std = (map, scale, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ map, vertexColors: true, roughness: 0.92, metalness: 0 }, o)); m.uvs = scale; return m; };
  for (const k in TX) TX[k] = TX[k]();
  const f = facadeTex(); Mat.facadeMaps = f;
  Mat.plain = std(null, 1); Mat.gloss = std(null, 1, { roughness: 0.35, metalness: 0.25 });
  Mat.asphalt = std(TX.asphalt, 5, { roughness: 0.62, metalness: 0.08 }); Mat.concrete = std(TX.concrete, 3); Mat.tile = std(TX.tile, 2.4, { roughness: 0.42 });
  Mat.brick = std(TX.brick, 2.4); Mat.wood = std(TX.wood, 2.2); Mat.metal = std(TX.metal, 2, { roughness: 0.5, metalness: 0.45 }); Mat.flesh = std(TX.flesh, 2.2, { roughness: 0.38 }); Mat.hazard = std(TX.hazard, 1);
  Mat.facade = std(f.a, 24, { emissiveMap: f.few, emissive: 0xffffff, emissiveIntensity: 0.9 });
  Mat.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); Mat.glow.uvs = 1;
  Mat.glass = new THREE.MeshStandardMaterial({ color: 0x9fc4d0, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.3, depthWrite: false }); Mat.glass.uvs = 1;
  Mat.char = charMaterial();
  const sp = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  Mat.sprite = sp;
}

// ---------- acumulador de geometria ----------
class Geo {
  constructor(skin) { this.p = []; this.n = []; this.c = []; this.u = []; this.skin = skin; if (skin) { this.g = []; this.si = []; this.sw = []; } }
  v(x, y, z, nx, ny, nz, c, u = 0, w = 0, g = 0, b = null) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); if (this.skin) { this.g.push(g); if (b && b.length > 2) { this.si.push(b[0], b[2], 0, 0); this.sw.push(b[1], b[3], 0, 0); } else { this.si.push(b ? b[0] : 0, 0, 0, 0); this.sw.push(1, 0, 0, 0); } } else this.u.push(u, w); }
  build() {
    const G = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    G.setAttribute('position', f(this.p, 3)); G.setAttribute('normal', f(this.n, 3)); G.setAttribute('color', f(this.c, 3));
    if (this.skin) { G.setAttribute('glow', f(this.g, 1)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); G.setAttribute('skinWeight', f(this.sw, 4)); } else G.setAttribute('uv', f(this.u, 2));
    return G;
  }
  // anéis elípticos empilhados: [y, rx, rz, cor, ossos, x, z, brilho]
  loft(rings, seg = 10, pw = 2) {
    const pt = (r, a) => { const cs = Math.cos(a), sn = Math.sin(a), k = Math.pow(Math.pow(Math.abs(cs), pw) + Math.pow(Math.abs(sn), pw), -1 / pw); return [(r[5] || 0) + cs * k * r[1], r[0], (r[6] || 0) + sn * k * r[2], cs, sn]; };
    const slope = rings.map((r, i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], dy = b[0] - a[0] || 1e-3; return -((b[1] + b[2]) - (a[1] + a[2])) / 2 / dy; });
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) {
      const A = rings[i], B = rings[i + 1], a0 = s / seg * TAU, a1 = (s + 1) / seg * TAU, c = A[3], g = A[7] || 0, up = B[0] > A[0];
      const e = (r, a, k) => { const q = pt(r, a), m = Math.max(r[1], r[2]) || 1e-3; let nx = q[3] * (r[2] / m || 1), nz = q[4] * (r[1] / m || 1), ny = clamp(slope[k], -6, 6); const l = Math.hypot(nx, ny, nz) || 1; this.v(q[0], q[1], q[2], nx / l, ny / l, nz / l, c, 0, 0, g, r[4]); };
      if (up) { e(A, a0, i); e(B, a0, i + 1); e(B, a1, i + 1); e(A, a0, i); e(B, a1, i + 1); e(A, a1, i); }
      else { e(A, a0, i); e(B, a1, i + 1); e(B, a0, i + 1); e(A, a0, i); e(A, a1, i); e(B, a1, i + 1); }
    }
  }
  ball(x, y, z, rx, ry, rz, c, b, g = 0, seg = 9, n = 6) { const r = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; r.push([y + Math.sin(a) * ry, Math.max(1e-3, Math.cos(a) * rx), Math.max(1e-3, Math.cos(a) * rz), c, b, x, z, g]); } this.loft(r, seg); }
  // caixa com UV em metros; ry gira, tilt inclina em x
  box(cx, y0, cz, w, h, d, c, o = {}) {
    const s = o.uv || 1, ry = o.ry || 0, C = Math.cos(ry), S = Math.sin(ry), T = o.rx || 0, ct = Math.cos(T), st = Math.sin(T), ao = o.ao === undefined ? 0.74 : o.ao, tw = o.top || 1;
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const [nx, ny, nz] of F) {
      if (ny === -1 && !o.bottom) continue;
      const Q = nx ? [[nx, -1, nx], [nx, -1, -nx], [nx, 1, -nx], [nx, 1, nx]] : ny ? [[-1, ny, ny], [1, ny, ny], [1, ny, -ny], [-1, ny, -ny]] : [[-nz, -1, nz], [nz, -1, nz], [nz, 1, nz], [-nz, 1, nz]];
      const P = Q.map(([a, b, e]) => {
        const k = b > 0 ? tw : 1; let x = a * w / 2 * k, y = b * h / 2, z = e * d / 2 * k;
        const uu = nx ? z + cz : x + cx, vv = ny ? z + cz : y + y0 + h / 2; const y2 = y * ct - z * st, z2 = y * st + z * ct; y = y2; z = z2;
        const c2 = b < 0 ? mulc(c, ao) : c; return [cx + x * C + z * S, y0 + h / 2 + y, cz - x * S + z * C, uu / s, vv / s, c2];
      });
      const ny2 = ny * ct - nz * st, nz2 = ny * st + nz * ct, N = [nx * C + nz2 * S, ny2, -nx * S + nz2 * C];
      for (const i of [0, 1, 2, 0, 2, 3]) { const q = P[i]; this.v(q[0], q[1], q[2], N[0], N[1], N[2], q[5], q[3], q[4], o.g || 0, o.b); }
    }
  }
  quad(a, b, c, d, n, cl, uv, cl2 = cl) { const P = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) this.v(P[i][0], P[i][1], P[i][2], n[0], n[1], n[2], i > 1 ? cl2 : cl, uv[i][0], uv[i][1]); }
  // geometria qualquer do three transformada
  add(geo, c, m) { const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) this.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), c, u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
}
const MX = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(s, s, s));

// ---------- personagens ----------
const BONES = [[-1, 0, 0.95, 0], [0, 0, 1.08, 0], [1, 0, 1.28, 0], [2, 0, 1.5, 0], [2, 0.185, 1.42, 0], [4, 0.215, 1.14, 0], [2, -0.185, 1.42, 0], [6, -0.215, 1.14, 0], [0, 0.095, 0.92, 0], [8, 0.1, 0.49, 0], [0, -0.095, 0.92, 0], [10, -0.1, 0.49, 0], [7, -0.22, 0.86, 0.02], [3, 0, 1.6, 0.0], [3, 0, 1.6475, 0.08], [3, 0, 1.669, 0.094], [7, -0.22, 0.81, 0.007], [5, 0.22, 0.81, 0.007]]; // 13 queixo, 14 pálpebras, 15 sobrancelhas, 16 e 17 dedos
const J = { H: 0, S: 1, C: 2, N: 3, AL: 4, FL: 5, AR: 6, FR: 7, LL: 8, SL: 9, LR: 10, SR: 11 };
const SKIN = { a: '#e2b08c', b: '#c68a62', c: '#8d5a3b', d: '#5f3b28', z: '#8f9a86', z2: '#7c8478', z3: '#a39c90' };
const charGeoCache = {};
// a forma dos personagens fica em people.js
let handMat;
function propMesh(kind) { // objetos de mão
  const g = new Geo(), b = (x, y, z, w, h, d, c, o) => g.box(x, y, z, w, h, d, col(c), Object.assign({ ao: 0.9, bottom: 1 }, o));
  if (kind === 'pipe') { b(0, -0.05, 0.28, 0.026, 0.026, 0.78, '#a33a2c'); b(0, -0.05, 0.68, 0.03, 0.09, 0.03, '#a33a2c'); b(0, -0.05, -0.05, 0.03, 0.03, 0.14, '#22201f'); }
  if (kind === 'gun') { b(0, -0.05, 0.08, 0.03, 0.05, 0.21, '#3b4046'); b(0, -0.13, 0.0, 0.028, 0.1, 0.05, '#1d1c1c', { rx: 0.2 }); }
  if (kind === 'gunsil') { b(0, -0.05, 0.08, 0.03, 0.05, 0.21, '#3b4046'); b(0, -0.043, 0.26, 0.036, 0.036, 0.16, '#191a1c'); b(0, -0.13, 0.0, 0.028, 0.1, 0.05, '#1d1c1c', { rx: 0.2 }); }
  if (kind === 'rifle') { b(0, -0.06, 0.16, 0.04, 0.07, 0.6, '#2a2d30'); b(0, -0.05, 0.54, 0.02, 0.02, 0.24, '#191a1c'); b(0, -0.17, 0.14, 0.03, 0.12, 0.05, '#17181a'); }
  if (kind === 'bottle') { b(0, -0.1, 0.02, 0.05, 0.14, 0.05, '#3f7a4e'); b(0, 0.04, 0.02, 0.022, 0.07, 0.022, '#3f7a4e'); }
  if (kind === 'mic') { b(0, -0.05, 0.03, 0.028, 0.16, 0.028, '#22252a'); b(0, 0.11, 0.03, 0.05, 0.06, 0.05, '#cf3b2c'); }
  if (kind === 'syringe') { b(0, -0.04, 0.09, 0.022, 0.022, 0.13, '#7fe0d0'); b(0, -0.034, 0.18, 0.005, 0.005, 0.06, '#d9dde0'); }
  if (kind === 'paper') b(0, -0.1, 0.05, 0.2, 0.26, 0.006, '#ece7da');
  if (kind === 'radio') { b(0, -0.07, 0.03, 0.06, 0.13, 0.035, '#202328'); b(0.02, 0.06, 0.03, 0.01, 0.12, 0.01, '#202328'); }
  handMat = handMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  return new THREE.Mesh(g.build(), handMat);
}

class Char {
  constructor(look, o = {}) {
    this.look = look; const near = humanGeo(look, Q.low || (look.infected && !look.hd) || look.extra ? 0.6 : 1), g = near, bones = BONES.map(([p, x, y, z]) => { const b = new THREE.Bone(); const P = p < 0 ? [0, 0, 0, 0] : BONES[p]; b.position.set(x - P[1], y - P[2], z - P[3]); b.rotation.order = 'YXZ'; return b; });
    BONES.forEach(([p], i) => { if (p >= 0) bones[p].add(bones[i]); });
    const m = this.mesh = new THREE.SkinnedMesh(g, Mat.char); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones));
    m.boundingSphere = new THREE.Sphere(new V3(0, 0.9, 0), 1.9); m.castShadow = true; m.scale.setScalar(o.scale || look.scale || 1);
    if (look.scale < 0.8) bones[3].scale.setScalar(1.24); // cabeça de criança
    this.geos = [near, humanGeo(look, 0.4)]; this.lodR = (look.infected ? 9 : 7) * m.scale.x * (Q.low ? 0.7 : 1);
    this.bones = bones; this.pos = m.position; this.yaw = 0; this.speed = 0; this.phase = rnd(TAU); this.gait = o.gait || 'human'; this.stance = null; this.crouch = 0; this.aim = 0; this.aimPitch = 0;
    this.cur = new Float32Array(40); this.tgt = new Float32Array(40); this.act = null; this.t = rnd(10); this.lookY = 0; this.talking = 0; this.gk = 0; this.gest = 'open'; this.bl = rnd(1, 4); this.mood = 0; this.brow = 0; this.mth = 0; this.held = {};
  }
  hold(kind) { this.hk = kind; for (const k in this.held) this.held[k].visible = false; if (!kind) return; if (!this.held[kind]) { this.held[kind] = propMesh(kind); this.held[kind].rotation.x = { gun: 1.57, gunsil: 1.57, rifle: 1.57, syringe: 1.57, mic: 2.9, radio: 2.9, pipe: 0.75, paper: 1.2 }[kind] || 0; this.bones[12].add(this.held[kind]); } this.held[kind].visible = true; }
  do(name, dur) { this.act = { name, t: 0, dur }; }
  face(x, z) { this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z); }
  set(x, y, z, yaw) { this.pos.set(x, y, z); if (yaw !== undefined) this.yaw = yaw; return this; }
  update(dt) {
    const T = this.tgt, C = this.cur, s = (j, x, y = 0, z = 0) => { T[j * 3] = x; T[j * 3 + 1] = y; T[j * 3 + 2] = z; }, ad = (j, x, y = 0, z = 0) => { T[j * 3] += x; T[j * 3 + 1] += y; T[j * 3 + 2] += z; };
    T.fill(0); T[36] = 0.95; this.t += dt; const t = this.t, sp = this.speed, g = this.gait; let k = 14;
    this.phase += dt * (g === 'human' ? (2.6 + sp * 1.55) : (2.2 + sp * 1.9)); const p = this.phase, S = Math.sin(p), Co = Math.cos(p), mv = clamp(sp / 1.2);
    // respiração
    ad(J.C, Math.sin(t * 1.7) * 0.02); s(J.AL, 0.04, 0, 0.1); s(J.AR, 0.04, 0, -0.1); s(J.FL, -0.18); s(J.FR, -0.18);
    const legs = (amp, bend) => { s(J.LL, -S * amp * mv); s(J.LR, S * amp * mv); s(J.SL, (Math.max(0, Co) * bend + 0.08) * mv); s(J.SR, (Math.max(0, -Co) * bend + 0.08) * mv); T[36] = 0.95 - Math.abs(S) * amp * 0.07 * mv; };
    if (g === 'human') {
      const run = clamp((sp - 2.6) / 2.4), a = lerp(0.46, 0.9, run); legs(a, lerp(0.75, 1.7, run)); s(J.S, 0.04 + run * 0.16, -S * 0.1 * mv); s(J.C, 0.03 + run * 0.1 + Math.sin(t * 1.7) * 0.02, S * 0.16 * mv); s(J.N, -run * 0.2);
      s(J.AL, S * a * 0.8 * mv + 0.04, 0, 0.1); s(J.AR, -S * a * 0.8 * mv + 0.04, 0, -0.1); s(J.FL, -0.2 - run * 1.25); s(J.FR, -0.2 - run * 1.25);
      if (this.crouch) { const c = this.crouch; T[36] -= 0.27 * c; ad(J.LL, -0.95 * c); ad(J.LR, -0.75 * c); ad(J.SL, 1.35 * c); ad(J.SR, 1.3 * c); ad(J.S, 0.35 * c); ad(J.C, 0.18 * c); ad(J.N, -0.45 * c); ad(J.FL, -0.7 * c); ad(J.FR, -0.6 * c); }
      if (this.aim) { const c = this.aim, q = this.aimPitch; s(J.AR, lerp(T[18], -1.5 + q, c), 0.1 * c, 0.16 * c); s(J.FR, lerp(T[21], -0.05, c)); s(J.AL, lerp(T[12], -1.36 + q, c), 0, -0.5 * c); s(J.FL, lerp(T[15], -0.35, c)); ad(J.C, 0.02, 0, 0); }
    } else if (g === 'recent') {
      legs(0.95, 1.5); s(J.S, 0.3, Math.sin(p * 0.5) * 0.2, Math.sin(t * 5) * 0.06); s(J.C, 0.25, S * 0.25); s(J.N, -0.45 + Math.sin(t * 11) * 0.05, Math.sin(t * 7) * 0.15, Math.sin(t * 6) * 0.15);
      s(J.AL, -0.75 * mv + S * 0.7 * mv, 0, 0.35); s(J.AR, -0.75 * mv - S * 0.7 * mv, 0, -0.35); s(J.FL, -0.8 + Math.sin(t * 9) * 0.12); s(J.FR, -0.6);
    } else if (g === 'gray') {
      legs(0.36, 0.5); s(J.S, 0.16, 0, S * 0.1); s(J.C, 0.18, 0, Math.sin(p + 0.7) * 0.08); s(J.N, 0.12, Math.sin(t * 0.6) * 0.3, 0.3); s(J.AL, -0.95 + Math.sin(t * 1.2) * 0.08, 0, 0.05); s(J.AR, -0.55 + Math.sin(t * 1.1) * 0.1, 0, -0.06); s(J.FL, -0.35); s(J.FR, -0.7); s(J.SR, 0.25 + Math.max(0, -Co) * 0.3 * mv);
    } else if (g === 'ear') {
      legs(0.7, 1.2); T[36] -= 0.2; ad(J.LL, -0.75); ad(J.LR, -0.75); ad(J.SL, 1.1); ad(J.SR, 1.1); s(J.S, 0.65, 0, S * 0.08); s(J.C, 0.45, Math.sin(t * 0.9) * 0.2); s(J.N, -0.85, Math.sin(t * 1.3) * 0.6, Math.sin(t * 2.1) * 0.35); s(J.AL, -0.9 + S * 0.4 * mv, 0, 0.2); s(J.AR, -0.9 - S * 0.4 * mv, 0, -0.2); s(J.FL, -0.7); s(J.FR, -0.7);
    } else if (g === 'brute') {
      legs(0.5, 0.8); s(J.S, 0.2, S * 0.12 * mv, S * 0.07 * mv); s(J.C, 0.2 + Math.sin(t * 1.4) * 0.03); s(J.N, -0.25); s(J.AL, S * 0.5 * mv - 0.15, 0, 0.32); s(J.AR, -S * 0.5 * mv - 0.15, 0, -0.32); s(J.FL, -0.5); s(J.FR, -0.5);
    } else if (g === 'choir') {
      legs(0.4, 0.6); s(J.S, -0.05); s(J.C, -0.1, 0, Math.sin(t * 2) * 0.05); s(J.N, -0.4, 0, Math.sin(t * 1.5) * 0.2); s(J.AL, 0.15, 0, 0.35); s(J.AR, 0.15, 0, -0.35); s(J.FL, -0.9); s(J.FR, -0.9);
    }
    switch (this.stance) {
      case 'sit': T[36] = 0.56; s(J.LL, -1.45, 0, 0.06); s(J.LR, -1.45, 0, -0.06); s(J.SL, 1.4); s(J.SR, 1.4); s(J.S, 0.05); s(J.AL, -0.6, 0, 0.05); s(J.AR, -0.6, 0, -0.05); s(J.FL, -0.9); s(J.FR, -0.9); break;
      case 'desk': T[36] = 0.56; s(J.LL, -1.45); s(J.LR, -1.45); s(J.SL, 1.4); s(J.SR, 1.4); s(J.AL, -0.85, 0, -0.05); s(J.AR, -0.85 + (this.talking ? Math.sin(t * 3) * 0.16 : 0), 0, 0.05); s(J.FL, -0.8, 0, -0.3); s(J.FR, -0.8 + (this.talking ? Math.sin(t * 2.3) * 0.2 : 0), 0, 0.3); s(J.N, 0.02 + (this.talking ? Math.sin(t * 4) * 0.035 : 0), Math.sin(t * 0.8) * 0.06); break;
      case 'floor': T[36] = 0.16; T[37] = 0; s(J.H, -0.35); s(J.LL, -1.3, 0, 0.18); s(J.LR, -1.05, 0, -0.1); s(J.SL, 0.5); s(J.SR, 0.2); s(J.S, 0.1); s(J.C, 0.25); s(J.N, 0.25 + Math.sin(t * 1.2) * 0.05, 0, 0.15); s(J.AL, -0.35, 0, 0.12); s(J.AR, -0.8, 0, 0.2); s(J.FL, -0.3); s(J.FR, -1.1); break;
      case 'lie': T[36] = 0.13; s(J.H, -1.54); s(J.S, 0.05); s(J.C, 0.05 + Math.sin(t * 2) * 0.02); s(J.N, 0.1, 0.25); s(J.AL, 0.05, 0, 0.3); s(J.AR, -0.1, 0, -0.25); s(J.LL, -0.05, 0, 0.08); s(J.LR, -0.2, 0, -0.05); s(J.SR, 0.3); s(J.FR, -0.5); break;
      case 'dead': k = 9; T[36] = 0.13; s(J.H, this.fallDir || -1.55, 0, 0.05); s(J.N, 0.1, 0.6); s(J.AL, -0.4, 0, 1.0); s(J.AR, 0.3, 0, -0.6); s(J.LL, -0.15, 0, 0.2); s(J.LR, 0.1, 0, -0.18); s(J.SL, 0.5); s(J.FL, -0.4); break;
      case 'crawl': T[36] = 0.2; s(J.H, 1.4); s(J.N, -0.9); s(J.AL, -2.6 + S * 0.4, 0, 0.2); s(J.AR, -2.6 - S * 0.4, 0, -0.2); s(J.FL, -0.4); s(J.FR, -0.4); break;
      case 'kneel': T[36] = 0.52; s(J.LL, -1.5); s(J.SL, 1.6); s(J.LR, 0.05); s(J.SR, 1.55); s(J.S, 0.3); s(J.C, 0.2); s(J.AL, -0.9, 0, -0.1); s(J.AR, -0.9 + Math.sin(t * 7) * 0.08, 0, 0.1); s(J.FL, -0.5); s(J.FR, -0.6 + Math.sin(t * 5) * 0.1); break;
      case 'tied': T[36] = 0.56; s(J.LL, -1.45); s(J.LR, -1.45); s(J.SL, 1.5); s(J.SR, 1.5); s(J.S, 0.15 + Math.sin(t * 3) * 0.03); s(J.N, 0.45, Math.sin(t * 2.2) * 0.2, Math.sin(t * 1.7) * 0.15); s(J.AL, 0.5, 0, 0); s(J.AR, 0.5, 0, 0); s(J.FL, -0.4, 0, -0.5); s(J.FR, -0.4, 0, 0.5); break;
      case 'cross': s(J.AL, -0.55, 0, -0.1); s(J.AR, -0.55, 0, 0.1); s(J.FL, -1.35, 0, -0.9); s(J.FR, -1.35, 0, 0.9); break;
      case 'mic': s(J.AR, -0.75, 0, 0.15); s(J.FR, -1.75, 0, 0.35); s(J.N, 0, Math.sin(t) * 0.1); break;
      case 'radio': s(J.AR, -0.7, 0, 0.0); s(J.FR, -2.0, 0, 0.5); s(J.N, 0.12); break;
      case 'drive': T[36] = 0.6; s(J.LL, -1.4); s(J.LR, -1.4); s(J.SL, 0.9); s(J.SR, 0.9); s(J.AL, -1.05, 0, -0.1); s(J.AR, -1.05, 0, 0.1); s(J.FL, -0.4); s(J.FR, -0.4); break;
      case 'plead': T[36] = 0.52; s(J.LL, 0.05); s(J.SL, 1.55); s(J.LR, 0.05); s(J.SR, 1.55); s(J.AL, -1.1, 0, -0.1); s(J.AR, -1.1, 0, 0.1); s(J.FL, -0.8, 0, -0.2); s(J.FR, -0.8, 0, 0.2); s(J.N, -0.45); break;
      case 'brace': s(J.AL, -1.6, 0, 0.1); s(J.AR, -1.6, 0, -0.1); s(J.FL, -0.2); s(J.FR, -0.2); s(J.S, 0.2); s(J.LL, -0.6); s(J.SL, 0.6); s(J.LR, 0.35); s(J.SR, 0.2); T[36] = 0.88; break;
      case 'type': s(J.AL, -0.75, 0, 0); s(J.AR, -0.75, 0, 0); s(J.FL, -0.85 + Math.sin(t * 11) * 0.05); s(J.FR, -0.85 + Math.sin(t * 13) * 0.05); s(J.N, 0.3); s(J.C, 0.1); break;
    }
    this.talking = Math.max(0, this.talking - dt); this.gk = damp(this.gk, this.talking > 0 ? 1 : 0, 5, dt);
    if (this.gk > 0.02 && !this.look.infected) { // gestos de quem fala
      const e = this.gk, free = !this.stance && sp < 0.5 && !this.crouch; ad(J.N, Math.sin(t * 6) * 0.05 * e, Math.sin(t * 2) * 0.07 * e, Math.sin(t * 1.3) * 0.04 * e); if (free) ad(J.C, 0, Math.sin(t * 1.6) * 0.07 * e);
      switch (this.gest) {
        case 'no': ad(J.N, 0, Math.sin(t * 8) * 0.26 * e); if (free) { ad(J.FR, -0.8 * e); ad(J.AR, -0.25 * e, 0, Math.sin(t * 8) * 0.1 * e); } break;
        case 'nod': ad(J.N, Math.max(0, Math.sin(t * 7)) * 0.24 * e); if (free) ad(J.FR, -0.6 * e); break;
        case 'ask': ad(J.N, -0.08 * e, 0, 0.17 * e); if (free) { ad(J.AL, -0.2 * e, 0, 0.24 * e); ad(J.AR, -0.2 * e, 0, -0.24 * e); ad(J.FL, -1.15 * e, 0, 0.5 * e); ad(J.FR, -1.15 * e, 0, -0.5 * e); } break;
        case 'point': if (free) { ad(J.AR, (-1.15 + Math.sin(t * 5) * 0.12) * e, 0, 0.12 * e); ad(J.FR, -0.15 * e); ad(J.S, 0.08 * e); } break;
        case 'chest': if (free) { ad(J.AR, -0.55 * e, 0, 0.1 * e); ad(J.FR, -1.6 * e, 0, 0.85 * e); } ad(J.N, 0.1 * e); break;
        case 'count': if (free) { ad(J.AR, -0.6 * e); ad(J.FR, (-1.35 + Math.sin(t * 6) * 0.22) * e); ad(J.AL, -0.3 * e); ad(J.FL, -0.8 * e, 0, -0.4 * e); } break;
        default: if (free) { ad(J.FR, (-0.85 + Math.sin(t * 3.4) * 0.4) * e); ad(J.AR, (-0.3 + Math.sin(t * 2.6) * 0.14) * e, 0, -0.06 * e); ad(J.FL, (-0.55 + Math.sin(t * 2.1) * 0.35) * e); ad(J.AL, -0.16 * e, 0, 0.05 * e); }
      }
    }
    ad(J.N, 0, clamp(this.lookY, -0.9, 0.9));
    const a = this.act;
    if (a) {
      a.t += dt; const q = clamp(a.t / a.dur), up = Math.sin(q * Math.PI); k = 26;
      switch (a.name) {
        case 'swing0': case 'swing1': { const d = a.name === 'swing0' ? 1 : -1, w = q < 0.3 ? -smooth(q / 0.3) : lerp(-1, 1.15, smooth((q - 0.3) / 0.35)) * (1 - smooth((q - 0.72) / 0.28)); s(J.AR, -1.35 - 0.25 * Math.abs(w), d * w * 1.5, 0.1); s(J.FR, -0.5 + 0.3 * Math.abs(w)); s(J.C, 0.1, d * w * 0.75); s(J.S, 0.15, d * w * 0.4); ad(J.AL, -0.5, 0, 0.3); break; }
        case 'swing2': { const w = q < 0.4 ? smooth(q / 0.4) : 1 - smooth((q - 0.4) / 0.25) * 1.5; s(J.AR, -1.1 - w * 1.9); s(J.AL, -1.1 - w * 1.8, 0, -0.35); s(J.FR, -0.5); s(J.FL, -0.6); s(J.S, 0.3 - w * 0.45); s(J.C, 0.25 - w * 0.35); break; }
        case 'claw': { const w = q < 0.45 ? smooth(q / 0.45) : 1 - smooth((q - 0.45) / 0.25) * 1.4; s(J.AR, -1.2 - w * 1.3, 0, -0.2); s(J.AL, -1.2 - w * 1.1, 0, 0.2); s(J.FR, -0.6); s(J.FL, -0.6); ad(J.S, 0.25 - w * 0.5); ad(J.N, -0.2); break; }
        case 'slam': { const w = q < 0.55 ? smooth(q / 0.55) : 1 - smooth((q - 0.55) / 0.15) * 1.5; s(J.AR, -0.7 - w * 2.3, 0, -0.1); s(J.AL, -0.7 - w * 2.3, 0, 0.1); s(J.FR, -0.3); s(J.FL, -0.3); s(J.S, 0.45 - w * 0.8); s(J.C, 0.4 - w * 0.6); break; }
        case 'roll': s(J.H, q * TAU); C[0] = q * TAU; T[36] = 0.95 - up * 0.45; s(J.S, 0.8 * up); s(J.C, 0.6 * up); s(J.N, 0.6 * up); s(J.LL, -1.9 * up); s(J.LR, -1.7 * up); s(J.SL, 1.9 * up); s(J.SR, 1.9 * up); s(J.AL, -1 * up); s(J.AR, -1 * up); s(J.FL, -1.4 * up); s(J.FR, -1.4 * up); break;
        case 'hit': ad(J.S, -0.4 * up); ad(J.C, -0.25 * up, 0.4 * up); ad(J.N, 0.35 * up); T[36] -= 0.05 * up; break;
        case 'throw': { const w = q < 0.45 ? smooth(q / 0.45) : 1 - smooth((q - 0.45) / 0.2) * 1.6; s(J.AR, -1.2 - w * 1.5, 0, -0.2); s(J.FR, -0.4 - w); s(J.C, 0.1 - w * 0.2, -w * 0.5); break; }
        case 'shoot': ad(J.AR, -0.3 * (1 - q)); ad(J.AL, -0.2 * (1 - q)); ad(J.C, -0.08 * (1 - q)); break;
        case 'reload': s(J.AR, -0.8); s(J.FR, -1.0); s(J.AL, -0.7 - up * 0.2, 0, -0.35); s(J.FL, -1.1 + up * 0.4); s(J.N, 0.3); break;
        case 'heal': s(J.AL, -0.75, 0, -0.1); s(J.FL, -1.3, 0, -0.4); s(J.AR, -0.7, 0, 0.3); s(J.FR, -1.5 + Math.sin(q * 25) * 0.15, 0, 0.5); s(J.N, 0.4); break;
        case 'scream': s(J.S, -0.25 * up); s(J.C, -0.35 * up); s(J.N, -0.8 * up + Math.sin(t * 50) * 0.04); s(J.AL, 0.5 * up, 0, 0.9 * up); s(J.AR, 0.5 * up, 0, -0.9 * up); break;
        case 'inject': s(J.AR, -1.35 * up, 0, 0.1); s(J.FR, -0.3); s(J.S, 0.15 * up); break;
        case 'bite': ad(J.S, 0.45 * up); ad(J.N, -0.4 * up); s(J.AL, -1.5, 0, -0.1); s(J.AR, -1.5, 0, 0.1); s(J.FL, -0.3); s(J.FR, -0.3); break;
      }
      if (q >= 1) { if (a.name === 'roll') C[0] = 0; this.act = null; }
    }
    const e = 1 - Math.exp(-k * dt); for (let i = 0; i < 38; i++) C[i] += (T[i] - C[i]) * e;
    for (let j = 0; j < 12; j++) this.bones[j].rotation.set(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]);
    this.bones[0].position.y = C[36]; this.mesh.rotation.y = this.yaw;
    if (Game.cam) { const f = Game.cam.position.distanceToSquared(this.pos), R = this.lodR * (Game.cam.fov < 47 ? 1.6 : 1), far = this.mesh.geometry === this.geos[1], w = f > (far ? R * R * 0.8 : R * R) ? 1 : 0; if (this.geos[w] !== this.mesh.geometry) this.mesh.geometry = this.geos[w]; } // longe usa a malha leve
    // rosto: pisca, abre a boca nas sílabas e mexe as sobrancelhas
    const z = this.look.infected, an = this.act && this.act.name, b13 = this.bones; if ((this.bl -= dt) < -0.12) this.bl = rnd(1.6, 5); const shut = this.stance === 'dead' && !z || this.sleep ? 1 : this.bl < 0 ? 1 : 0.001; b13[14].scale.set(shut > 0.5 ? 1 : 0.001, shut, shut > 0.5 ? 1 : 0.001);
    const op = an === 'scream' || an === 'bite' ? 1 : an === 'claw' || an === 'slam' || an === 'hit' ? 0.75 : this.talking > 0 ? clamp(Math.abs(Math.sin(t * 15.3)) * (0.45 + 0.55 * Math.abs(Math.sin(t * 6.1)))) : z ? 0.18 + Math.sin(t * 2.2) * 0.12 : 0; this.mth = damp(this.mth, op, 26, dt); b13[13].rotation.x = this.mth * (z ? 0.42 : 0.15);
    const grip = an === 'claw' ? 0.5 : this.hk ? 1.55 : sp > 2.6 && !z ? 1.2 : z ? 0.35 : 0.12; this.gp = damp(this.gp || 0, grip, 12, dt); b13[16].rotation.z = this.gp; b13[17].rotation.z = -(sp > 2.6 && !z ? 1.2 : z ? 0.35 : this.aim > 0.5 ? 1.2 : 0.12);
    this.brow = damp(this.brow, this.mood, 7, dt); b13[15].position.y = 0.169 + this.brow * 0.006;
  }
  snap() { const a = this.act; this.act = null; for (let i = 0; i < 6; i++) this.update(0.4); this.act = a; }
  headPos(v) { return this.bones[3].getWorldPosition(v); }
}
