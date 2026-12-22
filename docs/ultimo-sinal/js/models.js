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
  // personagens: um material só, com brilho por vértice e luz de contorno para a silhueta aparecer no escuro
  Mat.char = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }); Mat.rim = { value: new THREE.Color(0x6688aa) };
  Mat.char.onBeforeCompile = (s) => {
    s.uniforms.uRim = Mat.rim;
    s.vertexShader = 'attribute float glow; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = glow;');
    s.fragmentShader = 'uniform vec3 uRim; varying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vGlow + uRim * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0) * 0.16 + vColor.rgb * 0.045;');
  };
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
const BONES = [[-1, 0, 0.95, 0], [0, 0, 1.08, 0], [1, 0, 1.28, 0], [2, 0, 1.5, 0], [2, 0.185, 1.42, 0], [4, 0.215, 1.14, 0], [2, -0.185, 1.42, 0], [6, -0.215, 1.14, 0], [0, 0.095, 0.92, 0], [8, 0.1, 0.49, 0], [0, -0.095, 0.92, 0], [10, -0.1, 0.49, 0], [7, -0.22, 0.86, 0.02], [3, 0, 1.5615, 0.1], [3, 0, 1.648, 0.09], [3, 0, 1.669, 0.094]]; // 13 boca, 14 pálpebras, 15 sobrancelhas
const J = { H: 0, S: 1, C: 2, N: 3, AL: 4, FL: 5, AR: 6, FR: 7, LL: 8, SL: 9, LR: 10, SR: 11 };
const SKIN = { a: '#e2b08c', b: '#c68a62', c: '#8d5a3b', d: '#5f3b28', z: '#8f9a86', z2: '#7c8478', z3: '#a39c90' };
const charGeoCache = {};
function humanGeo(o) {
  const key = JSON.stringify(o); if (charGeoCache[key]) return charGeoCache[key];
  const G = new Geo(true), sk = col(SKIN[o.skin] || o.skin || SKIN.b), top = col(o.top || '#46525e'), pants = col(o.pants || '#2c3038'), shoe = col(o.shoes || '#1c1b1c'), trim = col(o.trim || o.top || '#46525e');
  const k = o.bulk || 1, f = o.female ? 1 : 0, W = 0.165 * k * (f ? 0.9 : 1), D = 0.105 * k, z = o.infected;
  const dirty = (c, i) => z ? mulc(c, 0.75 + hash2(i, key.length) * 0.4) : c, bl = col('#4a0f12');
  // tronco
  G.loft([[0.86, 0.02, 0.02, pants, [0]], [0.88, W * 0.86, D * 0.98, pants, [0]], [0.98, W * (f ? 1.06 : 0.95), D * 1.05, pants, [0]], [1.02, W * 0.95, D, col(o.belt || '#1b1917'), [0, 0.6, 1, 0.4]],
    [1.05, W * (f ? 0.84 : 0.94), D * 0.98, dirty(top, 1), [1]], [1.14, W * (f ? 0.86 : 0.98), D * 1.02, o.blood ? bl : dirty(top, 2), [1, 0.5, 2, 0.5]], [1.24, W * 1.08, D * (f ? 1.22 : 1.14), trim, [2]], [1.27, W * 1.12, D * (f ? 1.26 : 1.16), dirty(top, 3), [2]], [1.38, W * 1.16, D * 1.05, dirty(top, 4), [2]], [1.445, W * 0.82, D * 0.86, dirty(top, 5), [2]], [1.475, 0.066, 0.066, sk, [2, 0.5, 3, 0.5]], [1.54, 0.056, 0.06, sk, [3]]], 16, 2.4);
  if (o.coat) { const c = col(o.coat); G.loft([[0.58, W * 1.12, D * 1.35, c, [0]], [0.95, W * 1.06, D * 1.16, c, [0]], [1.06, W * 1.06, D * 1.2, c, [1]], [1.16, W * 1.14, D * 1.32, c, [1, 0.5, 2, 0.5]], [1.27, W * 1.22, D * 1.42, c, [2]], [1.39, W * 1.23, D * 1.2, c, [2]], [1.45, W * 0.8, D * 0.92, c, [2]]], 12, 2.5); G.box(0, 1.06, D * 1.32, 0.07, 0.34, 0.03, top, { b: [2], ao: 1 }); }
  if (o.stripes) { const c = col(o.stripes); for (const y of [1.12, 1.33]) G.loft([[y, W * 1.17, D * 1.21, c, [y > 1.2 ? 2 : 1], 0, 0, 0.35], [y + 0.035, W * 1.17, D * 1.21, c, [y > 1.2 ? 2 : 1], 0, 0, 0.35]], 12, 2.5); }
  if (o.cross) { G.box(0, 1.16, -D * 1.26, 0.05, 0.15, 0.01, col(o.cross), { b: [2], ao: 1, g: 0.25 }); G.box(0, 1.21, -D * 1.26, 0.15, 0.05, 0.012, col(o.cross), { b: [2], ao: 1, g: 0.25 }); }
  if (o.tie) G.box(0, 1.08, D * (o.coat ? 1.37 : 1.13), 0.035, 0.32, 0.03, col(o.tie), { b: [2], ao: 1 });
  if (o.vest) { const c = col(o.vest); G.loft([[1.04, W * 1.1, D * 1.22, c, [1]], [1.25, W * 1.2, D * 1.34, c, [2]], [1.41, W * 1.1, D * 1.2, c, [2]]], 12, 2.8); for (const x of [-0.08, 0.02, 0.11]) G.box(x, 1.08, D * 1.3, 0.07, 0.1, 0.05, mulc(c, 0.7), { b: [1] }); }
  if (o.bag) { const c = col(o.bag); G.box(0, 1.06, -D * 1.9, 0.27, 0.32, 0.15, c, { b: [2] }); G.box(0, 1.1, -D * 2.65, 0.2, 0.15, 0.05, mulc(c, 0.8), { b: [2] }); for (const x of [-0.1, 0.1]) G.box(x, 1.1, D * 1.12, 0.035, 0.32, 0.03, mulc(c, 0.6), { b: [2] }); }
  // pernas
  for (const s of [1, -1]) { const b = s > 0 ? 8 : 10, x = 0.092 * s * (0.6 + 0.4 * k), t = pants, w = k * (f ? 0.95 : 1), bare = o.short && s > 0, c2 = bare ? sk : dirty(t, s + 9);
    G.loft([[0.07, 0.044 * w, 0.05 * w, c2, [b + 1], x, -0.005], [0.12, 0.05 * w, 0.056 * w, c2, [b + 1], x, -0.005], [0.34, 0.056 * w, 0.066 * w, c2, [b + 1], x, -0.012], [0.46, 0.06 * w, 0.064 * w, dirty(t, s), [b, 0.35, b + 1, 0.65], x], [0.54, 0.066 * w, 0.07 * w, dirty(t, s + 3), [b, 0.75, b + 1, 0.25], x], [0.74, 0.083 * w, 0.088 * w, t, [b], x], [0.9, 0.09 * w, 0.1 * w, t, [0, 0.5, b, 0.5], x], [0.95, 0.06 * w, 0.08 * w, t, [0], x]], 9);
    G.loft([[0, 0.048 * w, 0.115, mulc(shoe, 0.6), [b + 1], x, 0.05], [0.03, 0.052 * w, 0.12, shoe, [b + 1], x, 0.05], [0.075, 0.046 * w, 0.085, shoe, [b + 1], x, 0.025], [0.13, 0.05 * w, 0.056 * w, shoe, [b + 1], x, -0.004], [0.14, 0.03, 0.03, shoe, [b + 1], x]], 9, 2.6);
    if (o.knee) G.box(x, 0.45, 0.06, 0.09, 0.12, 0.04, col(o.knee), { b: [b + 1] }); }
  // braços
  for (const s of [1, -1]) { const b = s > 0 ? 4 : 6, x = 0.205 * s * (0.5 + 0.5 * k), big = o.bigArm && s < 0 ? o.bigArm : 1, w = k * (f ? 0.86 : 1) * big, sl = o.short ? sk : (o.coat ? col(o.coat) : dirty(top, s + 5)), e = o.sleeve ? col(o.sleeve) : sl, hy = 0.8;
    const fl = o.bigArm && s < 0 ? col('#6e3a3c') : null;
    G.loft([[hy, 0.012, 0.012, sk, [b + 1], x * 1.08, 0.015], [hy + 0.02, 0.026 * w, 0.034 * w, fl || sk, [b + 1], x * 1.08, 0.012], [hy + 0.07, 0.03 * w, 0.044 * w, fl || sk, [b + 1], x * 1.07, 0.008], [hy + 0.1, 0.025 * w, 0.03 * w, fl || (o.bandage && s > 0 ? col('#ded8c8') : e), [b + 1], x * 1.06], [1.0, 0.036 * w, 0.038 * w, fl || (o.bandage && s > 0 ? col('#cfc6b2') : e), [b + 1], x * 1.05], [1.1, 0.041 * w, 0.042 * w, fl || e, [b, 0.35, b + 1, 0.65], x * 1.04], [1.18, 0.043 * w, 0.045 * w, fl || sl, [b, 0.75, b + 1, 0.25], x * 1.02], [1.32, 0.05 * w, 0.054 * w, fl || sl, [b], x], [1.4, 0.057 * w, 0.063 * w, fl || sl, [b, 0.6, 2, 0.4], x * 0.94], [1.445, 0.047 * w, 0.054 * w, fl || sl, [b, 0.3, 2, 0.7], x * 0.85], [1.472, 0.016 * w, 0.022 * w, fl || sl, [2], x * 0.72]], 9);
    if (z || o.glove) for (let i = 0; i < 3; i++) G.box(x * 1.08, hy - 0.05, -0.015 + i * 0.024, 0.014, 0.06, 0.014, mulc(sk, 0.7), { b: [b + 1], bottom: 1 }); }
  // cabeça
  const hs = o.hollow ? mulc(sk, 0.9) : sk;
  G.loft([[1.5, 0.035, 0.04, hs, [3], 0, 0.02], [1.525, 0.058, 0.07, hs, [3], 0, 0.022], [1.57, 0.073, 0.088, hs, [3], 0, 0.014], [1.63, 0.082, 0.098, hs, [3], 0, 0.004], [1.69, 0.083, 0.1, hs, [3]], [1.735, 0.07, 0.085, hs, [3], 0, -0.004], [1.765, 0.035, 0.045, hs, [3], 0, -0.006], [1.772, 0.002, 0.002, hs, [3]]], 18, 2.15);
  G.box(0, 1.6, 0.108, 0.022, 0.045, 0.028, mulc(sk, 0.95), { b: [3], ao: 0.85 });
  for (const s of [1, -1]) { G.ball(0.084 * s, 1.625, -0.005, 0.012, 0.028, 0.018, mulc(sk, 0.85), [3], 0, 6, 4);
    if (o.eyes !== 0) { G.ball(0.031 * s, 1.648, 0.09, 0.0155, 0.0115, 0.012, col(z ? '#c9d2cc' : '#efeae2'), [3], z ? 0.55 : 0, 7, 4); if (!z) G.ball(0.031 * s, 1.648, 0.099, 0.0075, 0.0085, 0.005, col('#1b130e'), [3], 0, 6, 4); G.box(0.032 * s, 1.669, 0.094, 0.036, 0.008, 0.014, col(o.hair || '#241a14'), { b: [15], ao: 1 }); G.ball(0.031 * s, 1.648, 0.092, 0.0175, 0.0135, 0.0145, mulc(sk, 0.92), [14], 0, 7, 4); } else G.ball(0.031 * s, 1.645, 0.086, 0.02, 0.02, 0.012, col('#2a1214'), [3], 0, 7, 4); }
  if (o.jaw) { G.box(0, 1.515, 0.098, 0.062, 0.055, 0.02, col('#2a0a0c'), { b: [13], ao: 1 }); for (let i = -2; i < 3; i++) G.box(i * 0.012, 1.56, 0.107, 0.008, 0.014, 0.008, col('#cfc4a4'), { b: [3], bottom: 1 }); } else { G.box(0, 1.558, 0.1, 0.04, 0.007, 0.01, col(f ? '#7d3430' : '#5e2f28'), { b: [13], ao: 1 }); G.box(0, 1.5635, 0.1005, 0.042, 0.004, 0.01, col(f ? '#a8524b' : '#7d4a3e'), { b: [3], ao: 1 }); }
  if (z) for (let i = 0; i < 5; i++) G.box((hash2(i, 3) - 0.5) * 0.13, 1.54 + hash2(i, 5) * 0.16, 0.088, 0.007, 0.05, 0.012, col('#34263a'), { b: [3], ao: 1, ry: 0 });
  const hc = col(o.hair || '#241a14');
  const cap = (g = 1, back = 0) => G.loft([[1.655, 0.092 * g, 0.1 * g, hc, [3], 0, -0.02], [1.7, 0.092 * g, 0.108 * g, hc, [3], 0, -0.009], [1.75, 0.078 * g, 0.092 * g, hc, [3], 0, -0.006], [1.785, 0.042 * g, 0.05 * g, hc, [3], 0, -0.008], [1.795, 0.002, 0.002, hc, [3]]], 18, 2.2);
  switch (o.style) {
    case 'bald': break;
    case 'long': cap(1.04); G.loft([[1.42, 0.07, 0.03, hc, [3, 0.6, 2, 0.4], 0, -0.085], [1.55, 0.092, 0.05, hc, [3], 0, -0.07], [1.67, 0.095, 0.075, hc, [3], 0, -0.042], [1.71, 0.08, 0.07, hc, [3], 0, -0.03]], 10); break;
    case 'bob': cap(1.05); G.loft([[1.53, 0.102, 0.075, hc, [3], 0, -0.04], [1.6, 0.104, 0.082, hc, [3], 0, -0.036], [1.69, 0.096, 0.09, hc, [3], 0, -0.02]], 12, 2.4); break;
    case 'bun': cap(1.02); G.ball(0, 1.73, -0.125, 0.045, 0.045, 0.04, hc, [3]); break;
    case 'braids': cap(1.02); for (const s of [1, -1]) G.loft([[1.36, 0.012, 0.012, hc, [2], 0.075 * s, -0.06], [1.5, 0.022, 0.022, hc, [3, 0.6, 2, 0.4], 0.08 * s, -0.06], [1.66, 0.026, 0.028, hc, [3], 0.076 * s, -0.045]], 7); break;
    case 'curly': cap(1.0); for (let i = 0; i < 16; i++) { const a = i * 2.4, h = 1.68 + (i % 4) * 0.032, r = 0.09 - (i % 4) * 0.014; if (Math.sin(a) > 0.55 && i % 4 < 1) continue; G.ball(Math.cos(a) * r, h, Math.sin(a) * r - 0.012, 0.034, 0.03, 0.034, hc, [3], 0, 6, 4); } break;
    case 'helmet': { const c = col(o.helmet || '#d4472e'); G.loft([[1.6, 0.112, 0.122, c, [3], 0, -0.022], [1.7, 0.12, 0.134, c, [3], 0, -0.008], [1.78, 0.096, 0.108, c, [3], 0, -0.008], [1.82, 0.04, 0.05, c, [3], 0, -0.008], [1.828, 0.002, 0.002, c, [3]]], 12); G.box(0, 1.7, 0.118, 0.19, 0.035, 0.03, col('#1a1e24'), { b: [3], ao: 1 }); break; }
    case 'mask': { const c = col('#1d2126'); cap(1.08); G.loft([[1.505, 0.06, 0.08, c, [3], 0, 0.02], [1.6, 0.09, 0.108, c, [3], 0, 0.01], [1.63, 0.089, 0.106, c, [3], 0, 0.005]], 12, 2.2); G.box(0, 1.632, 0.092, 0.13, 0.035, 0.03, col('#4d8f8a'), { b: [3], ao: 1, g: 0.3 }); break; }
    case 'capb': { cap(1.03); const c = col(o.capc || '#5a3a26'); G.loft([[1.7, 0.096, 0.112, c, [3], 0, -0.008], [1.77, 0.085, 0.098, c, [3], 0, -0.008], [1.8, 0.03, 0.03, c, [3]]], 12); G.box(0, 1.7, 0.135, 0.14, 0.014, 0.09, c, { b: [3] }); break; }
    default: cap(); G.loft([[1.555, 0.066, 0.052, hc, [3], 0, -0.034], [1.6, 0.08, 0.066, hc, [3], 0, -0.036], [1.69, 0.09, 0.085, hc, [3], 0, -0.026]], 14, 2.2);
  }
  if (o.beard) { const c = col(o.beard); G.loft([[1.482, 0.03, 0.03, c, [3], 0, 0.06], [1.515, 0.064, 0.074, c, [3], 0, 0.026], [1.555, 0.079, 0.093, c, [3], 0, 0.014], [1.6, 0.084, 0.05, c, [3], 0, 0]], 12, 2.15); G.box(0, 1.57, 0.105, 0.06, 0.014, 0.014, c, { b: [3], ao: 1 }); }
  if (o.glasses) for (const s of [1, -1]) { G.box(0.034 * s, 1.628, 0.112, 0.05, 0.036, 0.004, col('#a9c4cc'), { b: [3], ao: 1, g: 0.15 }); G.box(0.034 * s, 1.662, 0.112, 0.056, 0.006, 0.008, col('#141414'), { b: [3], ao: 1 }); G.box(0.082 * s, 1.65, 0.05, 0.005, 0.01, 0.11, col('#141414'), { b: [3], ao: 1 }); }
  // mutações
  const lump = (n, seed, c, zone) => { for (let i = 0; i < n; i++) { const a = hash2(i, seed) * TAU, y = zone[0] + hash2(i, seed + 1) * (zone[1] - zone[0]), r = 0.03 + hash2(i, seed + 2) * 0.05; G.ball(Math.cos(a) * W * 0.95, y, Math.sin(a) * D * 0.95, r * k, r * 1.1 * k, r * k, mulc(c, 0.7 + hash2(i, seed + 4) * 0.5), [y > 1.2 ? 2 : 1], o.lumpGlow && i % 3 === 0 ? o.lumpGlow : 0, 7, 5); } };
  if (o.lumps) lump(o.lumps, 7, col(o.lumpc || '#7b3f42'), [1.0, 1.45]);
  if (o.plates) { const c = col('#6f665a'); for (let i = 0; i < 9; i++) { const y = 1.02 + (i / 3 | 0) * 0.14, x = (i % 3 - 1) * 0.12 * k; G.box(x, y, D * 1.16, 0.13 * k, 0.15, 0.07, mulc(c, 0.8 + hash2(i, 2) * 0.4), { b: [y > 1.15 ? 2 : 1], rx: 0.15, top: 0.8 }); } for (const s of [1, -1]) { G.box(0.235 * s * k, 1.3, 0, 0.13 * k, 0.17, 0.19 * k, c, { b: [s > 0 ? 4 : 6], top: 0.6 }); G.box(0.1 * s * k, 0.6, 0.07 * k, 0.13 * k, 0.22, 0.07, c, { b: [s > 0 ? 8 : 10] }); G.box(0.225 * s * k, 0.94, 0.02, 0.1 * k, 0.17, 0.1 * k, c, { b: [s > 0 ? 5 : 7] }); } G.box(0, 1.66, 0.06, 0.17, 0.09, 0.11, c, { b: [3], top: 0.8 }); }
  if (o.spikes) for (let i = 0; i < o.spikes; i++) G.box((hash2(i, 1) - 0.5) * 0.3 * k, 1.12 + i / o.spikes * 0.34, -D * 1.35, 0.035, 0.24, 0.035, col('#b9ab8d'), { b: [2], rx: -0.9, top: 0.1 });
  if (o.sac) { const c = col('#b0565a'); G.ball(0, 1.47, 0.1, 0.1, 0.085, 0.085, c, [3, 0.5, 2, 0.5], 0.5); G.ball(0.07, 1.4, 0.085, 0.055, 0.06, 0.05, c, [2], 0.4); G.ball(-0.075, 1.39, 0.08, 0.05, 0.055, 0.05, c, [2], 0.4); }
  if (o.fungus) for (let i = 0; i < 9; i++) G.ball((hash2(i, 9) - 0.5) * 0.14, 1.62 + hash2(i, 8) * 0.13, 0.06 + hash2(i, 6) * 0.03, 0.03, 0.026, 0.03, col(i % 2 ? '#a77565' : '#874c4b'), [3], 0.05, 7, 4);
  return charGeoCache[key] = G.build();
}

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
    this.look = look; const g = humanGeo(look), bones = BONES.map(([p, x, y, z]) => { const b = new THREE.Bone(); const P = p < 0 ? [0, 0, 0, 0] : BONES[p]; b.position.set(x - P[1], y - P[2], z - P[3]); b.rotation.order = 'YXZ'; return b; });
    BONES.forEach(([p], i) => { if (p >= 0) bones[p].add(bones[i]); });
    const m = this.mesh = new THREE.SkinnedMesh(g, Mat.char); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones));
    m.boundingSphere = new THREE.Sphere(new V3(0, 0.9, 0), 1.9); m.castShadow = true; m.scale.setScalar(o.scale || look.scale || 1);
    this.bones = bones; this.pos = m.position; this.yaw = 0; this.speed = 0; this.phase = rnd(TAU); this.gait = o.gait || 'human'; this.stance = null; this.crouch = 0; this.aim = 0; this.aimPitch = 0;
    this.cur = new Float32Array(40); this.tgt = new Float32Array(40); this.act = null; this.t = rnd(10); this.lookY = 0; this.talking = 0; this.gk = 0; this.gest = 'open'; this.bl = rnd(1, 4); this.mood = 0; this.brow = 0; this.mth = 0; this.held = {};
  }
  hold(kind) { for (const k in this.held) this.held[k].visible = false; if (!kind) return; if (!this.held[kind]) { this.held[kind] = propMesh(kind); this.held[kind].rotation.x = { gun: 1.57, gunsil: 1.57, rifle: 1.57, syringe: 1.57, mic: 2.9, radio: 2.9, pipe: 0.75, paper: 1.2 }[kind] || 0; this.bones[12].add(this.held[kind]); } this.held[kind].visible = true; }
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
    // rosto: pisca, abre a boca nas sílabas e mexe as sobrancelhas
    const z = this.look.infected, an = this.act && this.act.name, b13 = this.bones; if ((this.bl -= dt) < -0.12) this.bl = rnd(1.6, 5); const shut = this.stance === 'dead' && !z || this.sleep ? 1 : this.bl < 0 ? 1 : 0.001; b13[14].scale.set(shut > 0.5 ? 1 : 0.001, shut, shut > 0.5 ? 1 : 0.001);
    const op = an === 'scream' || an === 'bite' ? 1 : an === 'claw' || an === 'slam' || an === 'hit' ? 0.75 : this.talking > 0 ? clamp(Math.abs(Math.sin(t * 15.3)) * (0.45 + 0.55 * Math.abs(Math.sin(t * 6.1)))) : z ? 0.18 + Math.sin(t * 2.2) * 0.12 : 0; this.mth = damp(this.mth, op, 26, dt); b13[13].scale.set(z ? 1 : 1 - this.mth * 0.18, z ? 0.62 + this.mth * 0.75 : 1 + this.mth * 3.4, 1);
    this.brow = damp(this.brow, this.mood, 7, dt); b13[15].position.y = 0.169 + this.brow * 0.006;
  }
  snap() { const a = this.act; this.act = null; for (let i = 0; i < 6; i++) this.update(0.4); this.act = a; }
  headPos(v) { return this.bones[3].getWorldPosition(v); }
}
const LOOKS = {
  caio: { skin: 'b', hair: '#1f1512', style: 'short', beard: '#2b1d16', top: '#1f3f5c', trim: '#1f3f5c', stripes: '#e8e4c8', cross: '#e8623a', pants: '#20303f', knee: '#15202a', shoes: '#17171a', bag: '#c8452d', bandage: 1, sleeve: '#c68a62' },
  caioDia1: { skin: 'b', hair: '#1f1512', style: 'short', beard: '#2b1d16', top: '#1f3f5c', trim: '#1f3f5c', stripes: '#e8e4c8', cross: '#e8623a', pants: '#20303f', knee: '#15202a', shoes: '#17171a', bag: '#c8452d', sleeve: '#c68a62' },
  lia: { skin: 'b', female: 1, hair: '#2a1a14', style: 'bun', top: '#7d8f8a', coat: '#dcdcd4', pants: '#3a4048', glasses: 1 },
  helena: { skin: 'a', female: 1, hair: '#5a3826', style: 'bob', top: '#f0ece2', coat: '#7a1f2b', pants: '#22242c' },
  bento: { skin: 'c', hair: '#c9c4ba', style: 'capb', capc: '#4c5a3c', beard: '#cfcabf', top: '#8a5a32', pants: '#3a4654', bulk: 1.12, vest: '#3c4430' },
  nina: { skin: 'c', female: 1, hair: '#18100e', style: 'braids', top: '#d78a1e', trim: '#1c1c20', pants: '#23252c', shoes: '#e2ded4', bag: '#1f6f6a', knee: '#111216' },
  brandt: { skin: 'a', hair: '#b8b8b8', style: 'short', top: '#e6e4de', coat: '#23262e', pants: '#1c1e25', tie: '#9a8040', glasses: 1 },
  davi: { skin: 'c', hair: '#171210', style: 'curly', top: '#38506e', pants: '#2a2a30', vest: '#22303c' },
  enfermo: { skin: 'z3', hair: '#4a3324', top: '#6d5a48', pants: '#34333a' },
  guarda: { skin: 'a', style: 'mask', hair: '#1d2126', top: '#2d3238', pants: '#24282d', vest: '#15181c', knee: '#0f1113', bulk: 1.08, glove: 1 },
  p1: { skin: 'a', female: 1, hair: '#8a5a30', style: 'long', top: '#4f7a68', pants: '#3b3f4c' }, p2: { skin: 'd', hair: '#14100e', style: 'curly', top: '#a34a3a', pants: '#2c3444' },
  p3: { skin: 'b', hair: '#555', style: 'short', beard: '#777', top: '#5a5f78', pants: '#46402f' }, p4: { skin: 'c', female: 1, hair: '#1a1210', style: 'bun', top: '#c2a04a', pants: '#2b2f36' },
  p5: { skin: 'a', female: 1, hair: '#cfcac2', style: 'bob', top: '#7c5a78', pants: '#383a42' }, p6: { skin: 'd', hair: '#111', style: 'bald', top: '#355a7a', pants: '#2a2a2c' },
  cient: { skin: 'a', hair: '#7a5030', style: 'curly', top: '#8fa7b4', coat: '#e2e2dc', pants: '#34383f', glasses: 1 }, cient2: { skin: 'd', female: 1, hair: '#17110f', style: 'bun', top: '#a7748c', coat: '#e2e2dc', pants: '#34383f' },
  crianca: { skin: 'b', hair: '#241812', style: 'curly', top: '#d9b23c', pants: '#3b5470', scale: 0.68 },
};
const ZL = {
  recent: [{ skin: 'z', infected: 1, jaw: 1, hair: '#2b201a', top: '#6b7a86', pants: '#30343e', blood: 1 }, { skin: 'z3', infected: 1, jaw: 1, female: 1, style: 'long', hair: '#3a251b', top: '#a05a52', pants: '#2d3a4c', blood: 1 }, { skin: 'z2', infected: 1, jaw: 1, hair: '#111', style: 'curly', top: '#d0c8b4', pants: '#3f3a30', short: 1 }, { skin: 'z', infected: 1, jaw: 1, style: 'bald', top: '#46603f', pants: '#26282c', blood: 1 }],
  gray: [{ skin: '#878b88', infected: 1, jaw: 1, hollow: 1, hair: '#5a5854', top: '#5b5d60', pants: '#3b3c40', lumps: 3, lumpc: '#6d6266' }, { skin: '#7a7f80', infected: 1, jaw: 1, hollow: 1, female: 1, style: 'bob', hair: '#4b4846', top: '#77706a', pants: '#3b3c40', lumps: 4, lumpc: '#6d6266' }, { skin: '#90938c', infected: 1, jaw: 1, hollow: 1, style: 'bald', top: '#4d5660', pants: '#403c38', coat: '#5d5c58' }, { skin: '#7f8482', infected: 1, jaw: 1, hollow: 1, style: 'short', hair: '#3b3a3a', top: '#8a8276', pants: '#34363c', bulk: 1.15 }],
  ear: [{ skin: '#b39a90', infected: 1, jaw: 1, eyes: 0, style: 'bald', top: '#8f7a74', pants: '#4d5457', fungus: 1, short: 1, lumps: 3 }, { skin: '#a58f8a', infected: 1, jaw: 1, eyes: 0, style: 'bald', female: 1, top: '#a9b8b4', pants: '#a9b8b4', fungus: 1, lumps: 5 }],
  shell: [{ skin: '#6d655c', infected: 1, jaw: 1, style: 'bald', top: '#4f4a45', pants: '#3a3733', bulk: 1.55, plates: 1, scale: 1.16 }],
  choir: [{ skin: '#a5848a', infected: 1, jaw: 1, style: 'long', hair: '#c9c0bc', female: 1, top: '#d8d0cc', pants: '#8a8288', coat: '#c6bab8', sac: 1, lumps: 4, lumpGlow: 0.6, lumpc: '#b0565a' }],
  first: [{ skin: '#a88a80', infected: 1, jaw: 1, eyes: 0, style: 'bald', top: '#8a5550', pants: '#5a4340', bulk: 1.75, fungus: 1, lumps: 16, lumpGlow: 0.25, spikes: 7, short: 1, scale: 1.65 }],
  brandt: [{ skin: '#9c9088', infected: 1, jaw: 1, style: 'short', hair: '#b8b8b8', top: '#8c8880', coat: '#23262e', pants: '#1c1e25', bulk: 1.5, bigArm: 2.3, lumps: 12, lumpGlow: 0.9, lumpc: '#a02f38', spikes: 9, scale: 1.4 }],
};
