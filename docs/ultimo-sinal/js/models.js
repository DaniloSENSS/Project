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
  for (const k in SURF) Mat[k] = superficie(SURF[k]);
  Mat.flesh = std(TX.flesh, 2.2, { roughness: 0.38 }); Mat.hazard = std(TX.hazard, 1);
  Mat.facade = superficie(SURF.plaster, { fachada: f.a, extra: { emissiveMap: f.few, emissive: 0xffffff, emissiveIntensity: 0.9 } });
  Mat.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); if (Opt.hdr !== false) Mat.glow.color.setScalar(2.4); Mat.glow.uvs = 1;
  Mat.glass = new THREE.MeshStandardMaterial({ color: 0x9fc4d0, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.3, depthWrite: false }); Mat.glass.uvs = 1;
  Mat.char = charMaterial();
  const sp = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  Mat.sprite = sp;
}

// ---------- acumulador de geometria ----------
class Geo {
  constructor(skin) { this.p = []; this.n = []; this.c = []; this.u = []; this.skin = skin; if (skin) { this.g = []; this.si = []; this.sw = []; } else { this.l = []; this.q = null; } }
  v(x, y, z, nx, ny, nz, c, u = 0, w = 0, g = 0, b = null) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); if (this.skin) { this.g.push(g); if (b && b.length > 2) { this.si.push(b[0], b[2], 0, 0); this.sw.push(b[1], b[3], 0, 0); } else { this.si.push(b ? b[0] : 0, 0, 0, 0); this.sw.push(1, 0, 0, 0); } } else { this.u.push(u, w); const q = this.q; if (q) this.l.push(q[0], q[1], q[2], q[3]); else this.l.push(0, 0, 0, 0); } }
  build() {
    const G = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    G.setAttribute('position', f(this.p, 3)); G.setAttribute('normal', f(this.n, 3)); G.setAttribute('color', f(this.c, 3));
    if (this.skin) { G.setAttribute('glow', f(this.g, 1)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); G.setAttribute('skinWeight', f(this.sw, 4)); } else { G.setAttribute('uv', f(this.u, 2)); G.setAttribute('lo', f(this.l, 4)); }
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
    const s = o.uv || this.tam || 1, ry = o.ry || 0, C = Math.cos(ry), S = Math.sin(ry), T = o.rx || 0, ct = Math.cos(T), st = Math.sin(T), ao = o.ao === undefined ? 0.74 : o.ao, tw = o.top || 1;
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const [nx, ny, nz] of F) {
      if (ny === -1 && !o.bottom) continue;
      const Q = nx ? [[nx, -1, nx], [nx, -1, -nx], [nx, 1, -nx], [nx, 1, nx]] : ny ? [[-1, ny, ny], [1, ny, ny], [1, ny, -ny], [-1, ny, -ny]] : [[-nz, -1, nz], [nz, -1, nz], [nz, 1, nz], [-nz, 1, nz]];
      const fw = nx ? d : w, fh = ny ? d : h, veio = this.veio, vira = veio && fw > fh, fina = veio && Math.min(fw, fh) < 0.15, tab = fina ? (Math.floor(hash2(cx * 7 + nx, cz * 7 + y0 * 5 + ny) * 14) + 0.5) / 14 : 0;
      const P = Q.map(([a, b, e]) => {
        const k = b > 0 ? tw : 1; let x = a * w / 2 * k, y = b * h / 2, z = e * d / 2 * k;
        let uu = nx ? z + cz : x + cx, vv = ny ? z + cz : y + y0 + h / 2; const la = (nx ? e : a) * fw / 2, lb = (ny ? e : b) * fh / 2; if (fina) { if (vira) vv = tab * s + lb; else uu = tab * s + la; } if (vira) { const t = uu; uu = vv; vv = t; } // o veio da madeira segue o lado comprido
         const y2 = y * ct - z * st, z2 = y * st + z * ct; y = y2; z = z2;
        const c2 = b < 0 ? mulc(c, ao) : c; return [cx + x * C + z * S, y0 + h / 2 + y, cz - x * S + z * C, uu / s, vv / s, c2, [la + fw / 2, lb + fh / 2, fw, fh]];
      });
      const ny2 = ny * ct - nz * st, nz2 = ny * st + nz * ct, N = [nx * C + nz2 * S, ny2, -nx * S + nz2 * C];
      for (const i of [0, 1, 2, 0, 2, 3]) { const q = P[i]; this.q = q[6]; this.v(q[0], q[1], q[2], N[0], N[1], N[2], q[5], q[3], q[4], o.g || 0, o.b); } this.q = null;
    }
  }
  quad(a, b, c, d, n, cl, uv, cl2 = cl, lo) { const P = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { this.q = lo ? lo[i] : null; this.v(P[i][0], P[i][1], P[i][2], n[0], n[1], n[2], i > 1 ? cl2 : cl, uv[i][0], uv[i][1]); } this.q = null; }
  // geometria qualquer do three transformada
  add(geo, c, m, us = 1, vs = 1) { const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) this.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), c, u ? u.getX(i) * us : 0, u ? u.getY(i) * vs : 0); }
}
const MX = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(s, s, s));

// ---------- personagens ----------
const BONES = [[-1, 0, 0.95, 0], [0, 0, 1.08, 0], [1, 0, 1.28, 0], [2, 0, 1.5, 0], [2, 0.185, 1.42, 0], [4, 0.215, 1.14, 0], [2, -0.185, 1.42, 0], [6, -0.215, 1.14, 0], [0, 0.095, 0.92, 0], [8, 0.1, 0.49, 0], [0, -0.095, 0.92, 0], [10, -0.1, 0.49, 0], [7, -0.22, 0.86, 0.02], [3, 0, 1.6, 0.0], [3, 0, 1.6475, 0.08], [3, 0, 1.669, 0.094], [7, -0.22, 0.81, 0.007], [5, 0.22, 0.81, 0.007], [9, 0.1, 0.09, -0.004], [11, -0.1, 0.09, -0.004], [3, 0, 1.5685, 0.09], [3, 0, 1.645, -0.015], [21, 0, 1.52, -0.02]]; // 20 lábio de cima, 21 e 22 cabelo solto, 13 queixo, 14 pálpebras, 15 sobrancelhas, 16 e 17 dedos, 18 e 19 pés
const J = { H: 0, S: 1, C: 2, N: 3, AL: 4, FL: 5, AR: 6, FR: 7, LL: 8, SL: 9, LR: 10, SR: 11 };
const SKIN = { a: '#e2b08c', b: '#c68a62', c: '#8d5a3b', d: '#5f3b28', z: '#8f9a86', z2: '#7c8478', z3: '#a39c90' };
const charGeoCache = {};
// a forma dos personagens fica em people.js
let handMat;
function propMesh(kind) { // objetos de mão
  const real = { gun: ['pistola', 0.95], gunsil: ['pistola', 0.95], rifle: ['fuzil', 0.82] }[kind], arma = real && Obj.solto(...real);
  if (arma) { const G = new THREE.Group(); arma.position.set(0, kind === 'rifle' ? -0.16 : -0.06, kind === 'rifle' ? 0.12 : 0.02); G.add(arma); if (kind === 'gunsil') { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.15, 12), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.5, metalness: 0.5 })); s.rotation.x = Math.PI / 2; s.position.set(0, -0.006, 0.255); G.add(s); } return G; }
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

// transformação, em segundos: y altura do quadril, z avanço, x tremor, ik pés presos no chão
const VIRA = [
  { t: 0, y: 0.13, H: [-1.54], S: [0.05], C: [0.05], N: [0.1, 0.25], AL: [0.05, 0, 0.3], AR: [-0.1, 0, -0.25], LL: [-0.05, 0, 0.08], LR: [-0.2, 0, -0.05], SR: [0.3], FR: [-0.5], p: 0.5 },
  { t: 1.2, y: 0.13, x: 0.15, H: [-1.54], S: [0.05], C: [0.05], N: [0.1, 0.35], AL: [0.05, 0, 0.3], AR: [-0.1, 0, -0.3], LL: [-0.05, 0, 0.08], LR: [-0.2, 0, -0.05], SR: [0.3], FR: [-0.7], FL: [-0.3], p: 0.5 },
  { t: 1.8, y: 0.19, x: 1, H: [-1.5], S: [-0.2], C: [-0.2], N: [-0.3, 0.1], AL: [0.35, 0, 1.0], AR: [0.3, 0, -0.9], FL: [-0.9], FR: [-1.0], LL: [-0.5, 0, 0.1], SL: [1.05], LR: [-0.35, 0, -0.1], SR: [0.8], p: 0.8 },
  { t: 2.2, y: 0.13, x: 0.8, H: [-1.5], S: [0.32], C: [0.35], N: [0.5, -0.4], AL: [-0.8, 0, 0.3], AR: [-0.9, 0, -0.3], FL: [-1.4], FR: [-1.3], LL: [-0.9], SL: [1.3], LR: [-0.3], SR: [0.5], p: 0.1 },
  { t: 2.75, y: 0.21, x: 1.3, H: [-1.45, 0, 0.12], S: [-0.24], C: [-0.24], N: [-0.34, 0.3], AL: [0.5, 0, 1.2], AR: [0.2, 0, -1.2], FL: [-0.5], FR: [-1.6], LL: [-0.6, 0, 0.2], SL: [1.3], LR: [-0.6, 0, -0.2], SR: [1.3], p: 0.9 },
  { t: 3.3, y: 0.14, x: 1, H: [-1.5, 0.3, 0], S: [0.5, 0.2], C: [0.4, 0.2], N: [0.6, 0.3], AL: [-1.0, 0, -0.1], AR: [-1.1, 0, 0.1], FL: [-1.9], FR: [-1.8], LL: [-1.6], SL: [2.0], LR: [-1.2], SR: [1.7], p: 0.2 },
  { t: 4.0, y: 0.13, x: 0.1, H: [-1.54], S: [0.05], C: [0.05], N: [0, 0.1], AL: [0, 0, 0.5], AR: [0, 0, -0.5], LL: [-0.3, 0, 0.1], SL: [0.6], LR: [-0.15, 0, -0.1], SR: [0.3], p: 0.4 },
  { t: 5.2, y: 0.13, H: [-1.54], S: [0.05], C: [0.05], N: [0, 0], AL: [0, 0, 0.5], AR: [0, 0, -0.5], LL: [-0.3, 0, 0.1], SL: [0.6], LR: [-0.15, 0, -0.1], SR: [0.3], p: 0.4 },
  { t: 5.7, y: 0.14, x: 0.3, H: [-0.2], S: [0.25], C: [0.3], N: [0.75, 0, 0.3], AL: [0.25, 0, 0.2], AR: [0.25, 0, -0.2], LL: [-1.35, 0, 0.12], SL: [0.3], LR: [-1.3, 0, -0.1], SR: [0.25], p: 0.2 },
  { t: 6.4, y: 0.14, x: 0.2, H: [-0.15], S: [0.3], C: [0.3], N: [0.8, 0, -0.3], AL: [0.25, 0, 0.2], AR: [0.25, 0, -0.2], LL: [-1.7, 0, 0.12], SL: [1.2], LR: [-1.6, 0, -0.1], SR: [1.1], p: 0.2, ik: 1 },
  { t: 7.3, y: 0.42, z: 0.5, x: 0.35, ik: 1, H: [0.35, 0.15], S: [0.6], C: [0.5], N: [0.5, 0, 0.4], AL: [-0.7, 0, 0.3], AR: [-0.2, 0, -0.25], FL: [-0.2], FR: [-0.2] },
  { t: 8.3, y: 0.86, z: 0.62, x: 0.15, ik: 1, H: [0.05], S: [0.5], C: [0.5], N: [0.8, 0.1, 0.3], AL: [-0.45, 0, 0.1], AR: [-0.3, 0, -0.1], FL: [-0.1], FR: [-0.1] },
  { t: 8.5, y: 0.87, z: 0.62, x: 0.3, ik: 1, H: [0], S: [0.3], C: [0.3], N: [0.1, 0, 0.85], AL: [-0.2, 0, 0.15], AR: [-0.2, 0, -0.15], FL: [-0.4], FR: [-0.4] },
  { t: 8.95, y: 0.88, z: 0.62, ik: 1, H: [0], S: [0.25], C: [0.25], N: [0, 0.1, 0.75], AL: [-0.1, 0, 0.18], AR: [-0.1, 0, -0.18], FL: [-0.5], FR: [-0.5] },
  { t: 9.1, y: 0.88, z: 0.62, x: 0.4, ik: 1, H: [0], S: [0.2], C: [0.2], N: [-0.3, -0.2, -0.45], AL: [0, 0, 0.25], AR: [0, 0, -0.25], FL: [-0.6], FR: [-0.6] },
  { t: 9.6, y: 0.85, z: 0.64, x: 0.5, ik: 1, H: [-0.02], S: [-0.15], C: [-0.32], N: [-0.6, 0, 0], AL: [0.4, 0, 0.8], AR: [0.4, 0, -0.8], FL: [-1.0], FR: [-1.0] },
  { t: 10.6, y: 0.84, z: 0.66, x: 0.8, ik: 1, H: [0.08], S: [0.1], C: [-0.1], N: [-0.5, 0, 0.1], AL: [0.2, 0, 0.6], AR: [0.2, 0, -0.6], FL: [-1.1], FR: [-1.1] },
  { t: 99, y: 0.86, z: 0.66, ik: 1, H: [0.1], S: [0.3], C: [0.25], N: [-0.4], AL: [-0.6, 0, 0.2], AR: [-0.6, 0, -0.2], FL: [-0.7], FR: [-0.7] },
];

// ---------- contato do corpo com o cenário ----------
// pontos mais salientes da malha em cada osso, tirados da própria geometria
const GRUPO = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4], ACIMA = new V3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new V3(), vb = new V3(), vc = new V3(), vn = new V3();
const DIRS = []; for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 11, r = Math.sqrt(1 - y * y), a = i * 2.39996; DIRS.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
function pontosDe(g) {
  if (g.userData.pts) return g.userData.pts; const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, best = {};
  for (let i = 0; i < P.count; i++) { let b = I.getX(i), w = W.getX(i); if (W.getY(i) > w) { b = I.getY(i); w = W.getY(i); } if (w < 0.6) continue; const x = P.getX(i), y = P.getY(i), z = P.getZ(i), B = best[b] || (best[b] = DIRS.map(() => [-1e9, 0])); for (let k = 0; k < 22; k++) { const d = DIRS[k], v = x * d[0] + y * d[1] + z * d[2]; if (v > B[k][0]) { B[k][0] = v; B[k][1] = i; } } }
  const out = []; for (const b in best) { if (+b > 20) continue; let a = +b, up = a; while (up > 11) up = BONES[up][0]; for (const i of new Set(best[b].map((q) => q[1]))) out.push({ b: a, j: up, g: GRUPO[up], x: P.getX(i) - BONES[a][1], y: P.getY(i) - BONES[a][2], z: P.getZ(i) - BONES[a][3], w: new V3() }); }
  return g.userData.pts = out;
}
const DEITA = { dead: 1, lie: 1, vira: 1, floor: 1 }, SOLTO = { dead: 1, vira: 1, floor: 1, lie: 1, crawl: 1 };

class Char {
  constructor(look, o = {}) {
    this.look = look; const rp = look.real && Real.pronto(look), near = rp ? Real.mods[Real.nome(look)].g : humanGeo(look, Q.low || (look.infected && !look.hd) || look.extra ? 0.6 : 1), g = near, bones = BONES.map(([p, x, y, z]) => { const b = new THREE.Bone(); const P = p < 0 ? [0, 0, 0, 0] : BONES[p]; b.position.set(x - P[1], y - P[2], z - P[3]); b.rotation.order = 'YXZ'; return b; });
    BONES.forEach(([p], i) => { if (p >= 0) bones[p].add(bones[i]); });
    const m = this.mesh = new THREE.SkinnedMesh(g, Mat.char); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones));
    m.boundingSphere = new THREE.Sphere(new V3(0, 0.9, 0), 1.9); m.castShadow = true; m.scale.setScalar(o.scale || look.scale || 1);
    if (look.scale < 0.8) bones[3].scale.set(1.24, 1.12, 1.24); else bones[3].scale.set(1.015, 0.868, 0.985); // cabeça na proporção real (a de criança é maior)
    this.geos = [near, rp ? near : humanGeo(look, 0.4)]; this.lodR = (look.infected ? 9 : 7) * m.scale.x * (Q.low ? 0.7 : 1);
    this.bones = bones; this.pos = m.position; this.yaw = 0; this.speed = 0; this.phase = rnd(TAU); this.gait = o.gait || 'human'; this.stance = null; this.crouch = 0; this.aim = 0; this.aimPitch = 0;
    this.cur = new Float32Array(48); this.tgt = new Float32Array(48); // 0 a 35 juntas, 36 altura, 38 e 39 pés, 40 e 41 deslocamento do quadril
    this.sd = rnd(100); this.m = Math.random() < 0.5 ? -1 : 1; this.phase = Math.random(); this.kl = 14; this.ready = 0; this.acc = 0; this.bank = 0; this.osp = 0; this.oyaw = 0; this.ox = this.oz = null; this.dir = [0, 1]; this.fd = 0; this.rise = 0; this.stm = rnd(2, 6); this.tic = [0, 0, 0]; this.hv = 1; this.act = null; this.t = rnd(10); this.lookY = 0; this.talking = 0; this.gk = 0; this.gest = 'open'; this.bl = rnd(1, 4); this.mood = look.old ? 0.9 : 0; this.brow = 0; this.mth = 0; this.held = {}; if (look.real) Real.poe(this);
  }
  // rosto e mãos do modelo realista: piscar, abrir a boca, sobrancelha e fechar a mão
  rosto(shut = 0) {
    const f = this.mesh.morphTargetInfluences; if (!f) return; const m = this.mth, o = m * (0.5 + 0.5 * Math.sin(this.t * 5.3)); f[0] = shut > 0.5 ? 1 : 0.16; f[1] = m * 0.8 - o * 0.2; f[2] = o * 0.6; f[3] = clamp(-this.brow) * 0.7; f[4] = clamp(this.brow) * 0.7; f[5] = clamp(-this.bones[17].rotation.z / 1.45); f[6] = clamp(this.bones[16].rotation.z / 1.45);
  }
  hold(kind) { this.hk = kind; for (const k in this.held) this.held[k].visible = false; if (!kind) return; if (!this.held[kind]) { this.held[kind] = propMesh(kind); this.held[kind].rotation.x = { gun: 1.57, gunsil: 1.57, rifle: 1.57, syringe: 1.57, mic: 2.9, radio: 2.9, pipe: 0.75, paper: 1.2 }[kind] || 0; this.bones[12].add(this.held[kind]); } this.held[kind].visible = true; if (this.real) this.held[kind].position.set(0, ...{ gun: [0, 0.07], gunsil: [0, 0.07], rifle: [0.12, 0.12] }[kind] || [0, 0]); }
  do(name, dur) { this.act = { name, t: 0, dur }; this.hv = Math.random() < 0.5 ? -1 : 1; }
  face(x, z) { this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z); }
  set(x, y, z, yaw) { this.pos.set(x, y, z); if (yaw !== undefined) this.yaw = yaw; return this; }
  // passo com o pé preso no chão: [avanço, altura, inclinação do pé] do tornozelo em cada ponto do ciclo
  passo(u, d, trav, o) {
    let z, h = 0, pit; if (u < d) { const s = u / d; z = trav * (0.5 - s); pit = s < 0.2 ? -o.heel * (1 - s / 0.2) : o.off * smooth((s - 0.52) / 0.48); }
    else { const w = (u - d) / (1 - d), w2 = w * w, w3 = w2 * w, m = -trav / d * (1 - d) * 0.55; z = -0.5 * trav * (2 * w3 - 3 * w2 + 1) + (w3 - 2 * w2 + w) * m + 0.5 * trav * (3 * w2 - 2 * w3) + (w3 - w2) * m; const K = Math.sin(Math.PI * Math.pow(w, 0.72)); h = o.lift * Math.sin(Math.PI * w) + o.kick * K * K; pit = o.off * (1 - smooth(w / 0.6)) - o.heel * smooth((w - 0.55) / 0.45) + o.kick * 2.6 * K * K * (1 - w); }
    const c = Math.cos(pit), s = Math.sin(pit); return pit > 0 ? [z + 0.13 - 0.13 * c + 0.09 * s, h + 0.13 * s + 0.09 * c, pit] : [z - 0.07 + 0.07 * c + 0.09 * s, h - 0.07 * s + 0.09 * c, pit];
  }
  update(dt) {
    const T = this.tgt, C = this.cur, s = (j, x, y = 0, z = 0) => { T[j * 3] = x; T[j * 3 + 1] = y; T[j * 3 + 2] = z; }, ad = (j, x, y = 0, z = 0) => { T[j * 3] += x; T[j * 3 + 1] += y; T[j * 3 + 2] += z; };
    T.fill(0); T[36] = 0.95; this.t += dt; const t = this.t, scl = this.mesh.scale.x, sp = this.speed / scl, g = this.gait, z = this.look.infected, old = this.look.old, sd = this.sd, M = this.m; let k = 14, ik = true;
    // aceleração inclina o tronco, curva inclina o corpo, e o passo segue a direção real do movimento
    const i1 = 1 / Math.max(dt, 0.004), ps = this.pos; this.acc = damp(this.acc, clamp((sp - this.osp) * i1, -14, 14), 7, dt); this.osp = sp; this.bank = damp(this.bank, clamp(angDiff(this.oyaw, this.yaw) * i1 * sp * 0.014, -0.17, 0.17), 7, dt); this.oyaw = this.yaw;
    if (this.ox !== null && sp > 0.3) { const dx = ps.x - this.ox, dz = ps.z - this.oz, l = Math.hypot(dx, dz); if (l > 0.002 && l < 0.6) { const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), q = 1 - Math.exp(-9 * dt); this.dir[0] += ((dx * cy - dz * sy) / l - this.dir[0]) * q; this.dir[1] += ((dx * sy + dz * cy) / l - this.dir[1]) * q; } } this.ox = ps.x; this.oz = ps.z;
    const mv = clamp(sp / 0.7), F = [[0, 0.09, 0], [0, 0.09, 0]], plant = [0, 0], wd = [0.1, 0.1], toe = [0.13, -0.13]; let cad = 0.62 + 0.235 * sp - 0.013 * sp * sp;
    if (g !== 'human') cad = g === 'recent' ? (0.72 + 0.215 * sp) * (1 + 0.16 * Math.sin(t * 2.7 + sd)) : g === 'gray' ? 0.5 + 0.24 * sp : g === 'ear' ? 0.85 + 0.25 * sp : g === 'brute' ? 0.5 + 0.17 * sp : 0.75 + 0.22 * sp; else if (old) cad = 0.8 + 0.5 * sp - 0.03 * sp * sp;
    const p0 = this.phase; this.phase = (p0 + dt * cad * (mv > 0.04 ? 1 : 0)) % 1; this.pisou = mv > 0.4 && ((p0 < 0.5) !== (this.phase < 0.5));
    const u = this.phase, p = u * TAU, S = Math.sin(p), Co = Math.cos(p);
    // o = { d apoio, lift, kick calcanhar atrás, off ponta do pé, heel calcanhar, w abertura } por perna
    const anda = (o, o2 = o) => { [o, o2].forEach((q, i) => { const tr = Math.min(sp / cad * q.d, q.max || 1.12) * (q.tr || 1), e = Math.min(1, sp / 1.3); F[i] = this.passo((u + i * 0.5) % 1, q.d, tr, { lift: q.lift * mv, kick: q.kick * mv, off: q.off * e, heel: q.heel * e }); F[i][0] += (q.zc || 0) * mv; if (q.w) wd[i] = q.w; }); };
    // respiração, com ombros
    const re = Math.sin(t * 1.7 + sd); ad(J.C, re * 0.02); s(J.AL, 0.04, 0, 0.1 + re * 0.012); s(J.AR, 0.04, 0, -0.1 - re * 0.012); s(J.FL, -0.2); s(J.FR, -0.2);
    if (g === 'human') {
      const r = smooth((sp - 2) / 1.9), A = lerp(0.36, 0.82, r) * mv * (old ? 0.6 : 1), cl = Math.cos(p - 0.25);
      anda({ d: lerp(0.62, 0.36, r), lift: lerp(0.035, 0.05, r), kick: lerp(0.015, 0.25, r), off: lerp(old ? 0.4 : 0.72, 1.0, r), heel: lerp(old ? 0.15 : 0.34, 0.1, r), w: lerp(0.085, 0.055, r), zc: -0.06 * r });
      T[36] -= (lerp(0.014, 0.055, r) + lerp(0.018, 0.034, r) * (0.5 + 0.5 * Math.cos(2 * p - 2.2 * r))) * mv;
      s(J.H, r * 0.1 + clamp(this.acc * 0.016, -0.14, 0.12), -Co * lerp(0.09, 0.17, r) * mv, S * 0.045 * mv - this.bank); T[40] = S * lerp(0.022, 0.008, r) * mv; T[41] = 0;
      s(J.S, 0.03 + r * 0.1, Co * lerp(0.1, 0.2, r) * mv, -S * 0.04 * mv); s(J.C, 0.02 + r * 0.06 + re * lerp(0.016, 0.035, r), Co * lerp(0.1, 0.2, r) * mv, -S * 0.02 * mv); s(J.N, -r * 0.2, -Co * lerp(0.1, 0.22, r) * mv, 0);
      s(J.AL, A * cl + 0.05 + r * 0.12, 0, 0.1 + r * 0.08); s(J.AR, -A * cl + 0.05 + r * 0.12, 0, -0.1 - r * 0.08); s(J.FL, -0.24 - r * 1.2 + (cl - 0.6) * lerp(0.16, 0.38, r) * mv, 0, -0.3 * r); s(J.FR, -0.24 - r * 1.2 + (-cl - 0.6) * lerp(0.16, 0.38, r) * mv, 0, 0.3 * r);
      if (mv < 1) { // parado: troca o peso de perna, solta um joelho, olha em volta
        const e = 1 - mv, w = clamp(Math.sin(t * 0.42 + sd) * 2.2, -1, 1); T[40] += w * 0.034 * e; T[36] -= 0.008 * e; ad(J.H, 0, w * 0.05 * e, w * 0.045 * e); ad(J.S, 0, -w * 0.03 * e, -w * 0.05 * e); ad(J.N, 0.02 * Math.sin(t * 0.9 + sd) * e, Math.sin(t * 0.31 + sd * 2) * 0.08 * e, w * 0.02 * e); plant[w > 0 ? 1 : 0] = 0.07 * Math.abs(w) * e; ad(J.AL, Math.sin(t * 0.8 + sd) * 0.03 * e); ad(J.AR, Math.sin(t * 0.7 + sd) * 0.03 * e); }
      if (old) { ad(J.S, 0.2); ad(J.C, 0.26); ad(J.N, -0.36); T[36] -= 0.03; ad(J.AL, -0.3); ad(J.AR, -0.3); ad(J.FL, -0.75, 0, -0.35); ad(J.FR, -0.75, 0, 0.35); }
      if (this.ready > 0.01) { // guarda: base aberta, arma pronta
        const c = this.ready * (1 - r) * (1 - this.aim); T[36] -= 0.05 * c; plant[0] += 0.17 * c * (1 - mv); plant[1] -= 0.17 * c * (1 - mv); ad(J.H, 0.05 * c, 0.16 * c); ad(J.S, 0.12 * c, 0.1 * c); ad(J.N, -0.12 * c, -0.26 * c); s(J.AR, lerp(T[18], -0.55 + Math.sin(t * 2.1) * 0.03, c), 0, lerp(T[20], -0.22, c)); s(J.FR, lerp(T[21], -1.45, c), 0, lerp(T[23], 0.15, c)); s(J.AL, lerp(T[12], -0.5, c), 0, lerp(T[14], 0.12, c)); s(J.FL, lerp(T[15], -1.5, c), 0, lerp(T[17], -0.55, c)); }
      if (this.crouch) { const c = this.crouch; T[36] -= 0.27 * c; ad(J.H, 0.12 * c); ad(J.S, 0.3 * c); ad(J.C, 0.16 * c); ad(J.N, -0.5 * c); ad(J.AL, -0.3 * c); ad(J.AR, -0.3 * c); ad(J.FL, -0.6 * c); ad(J.FR, -0.5 * c); plant[0] += 0.12 * c * (1 - mv); plant[1] -= 0.16 * c * (1 - mv); wd[0] += 0.03 * c; wd[1] += 0.03 * c; }
      if (this.aim) { const c = this.aim, q = this.aimPitch; plant[0] += 0.12 * c * (1 - mv); plant[1] -= 0.12 * c * (1 - mv); s(J.AR, lerp(T[18], -1.5 + q, c), 0.1 * c, 0.16 * c); s(J.FR, lerp(T[21], -0.05, c)); s(J.AL, lerp(T[12], (this.real ? -1.29 : -1.36) + q, c), 0, (this.real ? -0.385 : -0.5) * c); s(J.FL, lerp(T[15], -0.35, c)); ad(J.C, 0.02); }
    } else {
      // tique: a cabeça trava e salta, como se o corpo falhasse
      const n = Math.floor(t * 6 + sd), hh = hash2(n, sd | 0); const tk = hh > 0.86 ? 1 : 0; for (let i = 0; i < 3; i++) this.tic[i] = damp(this.tic[i], tk * (hash2(n, i + 3) - 0.5), tk ? 30 : 7, dt); const [t0, t1, t2] = this.tic, bad = M > 0 ? 0 : 1;
      if (g === 'recent') { // infectado recente: corre torto, puxa uma perna e se joga para a frente
        const r = smooth((sp - 1.5) / 1.8), v = sd % 3 | 0, cl = Math.cos(p - 0.35), G1 = { d: lerp(0.64, 0.38, r), lift: lerp(0.02, 0.06, r), kick: lerp(0.01, 0.24, r), off: lerp(0.45, 0.95, r), heel: 0.1, w: 0.075 }, G2 = { d: lerp(0.7, 0.45, r), lift: lerp(0.004, 0.02, r), kick: lerp(0, 0.09, r), off: lerp(0.5, 0.8, r), heel: -0.1, w: 0.13, tr: 0.86 };
        if (r > 0.5 && (this.stm -= dt) < 0) this.stm = rnd(3, 7); const st = r * Math.sin(Math.PI * clamp((0.55 - this.stm) / 0.55)); // tropeço
        if (bad) anda(G1, G2); else anda(G2, G1); T[36] -= (0.03 + 0.05 * r + (0.02 + 0.03 * r) * (0.5 + 0.5 * Math.cos(2 * p - 2.2 * r)) + 0.03 * Math.max(0, S * M)) * mv + 0.02 + st * 0.13;
        s(J.H, 0.04 + 0.16 * r + clamp(this.acc * 0.012, -0.1, 0.12), -Co * 0.2 * mv, S * 0.07 * mv - this.bank - M * 0.03); T[40] = S * 0.03 * mv; s(J.S, 0.2 + 0.12 * r + st * 0.4, Co * 0.2 * mv, -M * 0.1 - S * 0.06 * mv); s(J.C, 0.2 + re * 0.04, Co * 0.24 * mv, M * 0.05); s(J.N, -0.34 - 0.2 * r + t0 * 1.1 - st * 0.3, -Co * 0.25 * mv + t1 * 1.5, M * 0.22 + t2 * 1.2 + Math.sin(t * 1.3 + sd) * 0.07);
        const re1 = v === 0 || (v === 2 && !bad) ? 1 : 0, re2 = v === 0 || (v === 2 && bad) ? 1 : 0, arm = (j, f, on, sg, q) => { s(j, on ? lerp(-0.12, -1.25, r) + q * 0.3 * mv : lerp(0.06, 0.42, r) + q * 0.5 * mv, 0, sg * (on ? 0.1 - 0.12 * r : 0.2 + 0.18 * r)); s(f, on ? -0.35 - q * 0.22 - 0.3 * r : -0.3 - Math.max(0, q) * 0.6 * r, 0, -sg * 0.12); }; arm(J.AL, J.FL, re1, 1, cl); arm(J.AR, J.FR, re2, -1, -cl); ad(J.AL, -st * 0.7, 0, st * 0.4); ad(J.AR, -st * 0.7, 0, -st * 0.4);
      } else if (g === 'gray') { // cinzento: arrasta um pé de lado e cai sobre a perna boa
        const G1 = { d: 0.6, lift: 0.035, kick: 0.02, off: 0.5, heel: 0.12, w: 0.1 }, G2 = { d: 0.5, lift: 0, kick: 0, off: 0.85, heel: -0.62, w: 0.17, zc: -0.12, tr: 0.75 }; if (bad) anda(G1, G2); else anda(G2, G1); toe[bad] *= 4.5;
        T[36] -= 0.03 + (0.05 * Math.max(0, S * M) + 0.012) * mv; s(J.H, 0.05, -Co * 0.13 * mv, S * 0.09 * mv - this.bank); T[40] = (S * 0.045 - M * 0.015) * mv + Math.sin(t * 0.7 + sd) * 0.03 * (1 - mv); s(J.S, 0.17, Co * 0.08 * mv, -S * 0.12 * mv - M * 0.1); s(J.C, 0.2 + re * 0.03, Co * 0.06 * mv, -S * 0.05 * mv); s(J.N, 0.1 + t0 * 0.8, Math.sin(t * 0.6 + sd) * 0.25 + t1, M * 0.36 + Math.sin(p + 0.8) * 0.07 * mv + t2 * 0.7);
        const L1 = M > 0, h1 = -0.95 + Math.sin(t * 1.2 + sd) * 0.08 - S * 0.06, h0 = 0.1 + Math.sin(p - 0.9) * 0.16 * mv; s(J.AL, L1 ? h1 : h0, 0, L1 ? 0.04 : 0.09 - S * 0.06 * mv); s(J.AR, L1 ? h0 : h1, 0, L1 ? -0.09 - S * 0.06 * mv : -0.04); s(J.FL, L1 ? -0.45 : -0.12); s(J.FR, L1 ? -0.12 : -0.45);
      } else if (g === 'ear') { // ouvinte: agachado, passos curtos e rápidos, escuta aos trancos
        anda({ d: 0.46, lift: 0.07, kick: 0.05, off: 0.75, heel: -0.2, w: 0.15, zc: 0.1 }); T[36] -= 0.25 + (0.5 + 0.5 * Math.cos(2 * p - 2)) * 0.035 * mv; const n2 = Math.floor(t * 1.6 + sd), hx = (hash2(n2, 1) - 0.5) * 1.3, hz = (hash2(n2, 2) - 0.5) * 0.9, e = this.act ? 0 : 1 - mv * 0.6; this.ea = damp(this.ea || 0, hx * e, 16, dt); this.eb = damp(this.eb || 0, hz * e, 16, dt);
        s(J.H, 0.24, -Co * 0.18 * mv, S * 0.07 * mv - this.bank); s(J.S, 0.5 + re * 0.03, Co * 0.18 * mv, 0); s(J.C, 0.4, Co * 0.15 * mv + this.ea * 0.2); s(J.N, -0.95 + t0 * 0.6, this.ea, this.eb); s(J.AL, -0.95 + Co * 0.55 * mv + re * 0.04, 0, 0.24); s(J.AR, -0.95 - Co * 0.55 * mv, 0, -0.24); s(J.FL, -0.75 + 0.45 * Co * mv, 0, -0.15); s(J.FR, -0.75 - 0.45 * Co * mv, 0, 0.15);
      } else if (g === 'brute') { // pesado: base larga, o chão recebe cada passo
        const h = clamp((sp - 1.6) / 1.6); anda({ d: lerp(0.62, 0.5, h), lift: 0.06, kick: 0.06 * h, off: 0.55, heel: 0.22, w: 0.15 }); const im = Math.pow(0.5 + 0.5 * Math.cos(2 * p - 0.9), 2); T[36] -= 0.045 + im * 0.055 * mv; s(J.H, 0.06 + 0.1 * h, -Co * 0.2 * mv, S * 0.085 * mv - this.bank); T[40] = S * 0.05 * mv; s(J.S, 0.16 + im * 0.09 * mv, Co * 0.2 * mv, -S * 0.09 * mv); s(J.C, 0.2 + re * 0.045, Co * 0.24 * mv); s(J.N, -0.3 - im * 0.08 * mv + t0 * 0.4, -Co * 0.2 * mv, t2 * 0.4);
        s(J.AL, Co * 0.62 * mv - 0.14, 0, 0.34 + re * 0.02); s(J.AR, -Co * 0.62 * mv - 0.14, 0, -0.34 - re * 0.02); s(J.FL, -0.55 + Co * 0.25 * mv, 0, -0.2); s(J.FR, -0.55 - Co * 0.25 * mv, 0, 0.2);
      } else { // coro: desliza na ponta dos pés, pescoço para trás
        anda({ d: 0.62, lift: 0.015, kick: 0, off: 0.7, heel: -0.35, w: 0.06 }); T[36] -= 0.02; T[40] = Math.sin(t * 1.1 + sd) * 0.03; s(J.H, 0, -Co * 0.05 * mv, -this.bank); s(J.S, -0.06, 0, Math.sin(t * 1.1 + sd) * 0.05); s(J.C, -0.12 + re * 0.05, 0, Math.sin(t * 2) * 0.05); s(J.N, -0.4 + t0 * 0.7, t1 * 0.8, Math.sin(t * 1.5) * 0.2); s(J.AL, 0.15 + Math.sin(t * 0.9) * 0.08, 0, 0.35); s(J.AR, 0.15 + Math.sin(t * 0.8) * 0.08, 0, -0.35); s(J.FL, -0.9 + Math.sin(t * 3.1) * 0.06); s(J.FR, -0.9 + Math.sin(t * 2.7) * 0.06);
      }
    }
    // levantar depois da queda e cair em dois tempos: o joelho cede, depois o corpo tomba
    if (this.stance !== 'dead') { if (this.fd > 0.3) this.rise = 1; this.fd = 0; } if (this.rise > 0 && !this.stance) { const r = this.rise = Math.max(0, this.rise - dt / 0.9), q = r * r; T[36] -= 0.5 * q; ad(J.H, 0.5 * q, M * 0.3 * q, 0); ad(J.S, 0.6 * q); ad(J.C, 0.3 * q); ad(J.N, -0.5 * q); ad(J.AL, -0.9 * q, 0, 0.3 * q); ad(J.AR, -0.9 * q, 0, -0.3 * q); plant[0] += 0.25 * q * M; plant[1] -= 0.25 * q * M; k = 11; }
    if (this.stance && this.stance !== 'cross' && this.stance !== 'mic' && this.stance !== 'radio' && this.stance !== 'type') { ik = false; s(J.H, 0); T[40] = 0; for (let j = J.LL; j <= J.SR; j++) s(j, 0); }
    switch (this.stance) {
      case 'sit': T[36] = 0.56; s(J.LL, -1.45, 0, 0.06); s(J.LR, -1.45, 0, -0.06); s(J.SL, 1.4); s(J.SR, 1.4); s(J.S, 0.05); s(J.AL, -0.6, 0, 0.05); s(J.AR, -0.6, 0, -0.05); s(J.FL, -0.9); s(J.FR, -0.9); break;
      case 'desk': T[36] = 0.56; s(J.LL, -1.45); s(J.LR, -1.45); s(J.SL, 1.4); s(J.SR, 1.4); s(J.AL, -0.85, 0, -0.05); s(J.AR, -0.85 + (this.talking ? Math.sin(t * 3) * 0.16 : 0), 0, 0.05); s(J.FL, -0.8, 0, -0.3); s(J.FR, -0.8 + (this.talking ? Math.sin(t * 2.3) * 0.2 : 0), 0, 0.3); s(J.N, 0.02 + (this.talking ? Math.sin(t * 4) * 0.035 : 0), Math.sin(t * 0.8) * 0.06); break;
      case 'floor': T[36] = 0.16; T[37] = 0; s(J.H, -0.35); s(J.LL, -1.3, 0, 0.18); s(J.LR, -1.05, 0, -0.1); s(J.SL, 0.5); s(J.SR, 0.2); s(J.S, 0.1); s(J.C, 0.25); s(J.N, 0.25 + Math.sin(t * 1.2) * 0.05, 0, 0.15); s(J.AL, -0.35, 0, 0.12); s(J.AR, -0.8, 0, 0.2); s(J.FL, -0.3); s(J.FR, -1.1); break;
      case 'lie': T[36] = 0.13; s(J.H, -1.54); s(J.S, 0.05); s(J.C, 0.05 + Math.sin(t * 2) * 0.02); s(J.N, 0.1, 0.25); s(J.AL, 0.05, 0, 0.3); s(J.AR, -0.1, 0, -0.25); s(J.LL, -0.05, 0, 0.08); s(J.LR, -0.2, 0, -0.05); s(J.SR, 0.3); s(J.FR, -0.5); break;
      case 'dead': {
        k = 24; this.fd += dt; const q = clamp(this.fd / 0.95), fdir = this.fallDir || -1.55, a = smooth(q / 0.42), b0 = clamp((q - 0.3) / 0.5), b = b0 * b0, bo = q > 0.8 ? Math.sin((q - 0.8) / 0.2 * Math.PI) * 0.035 : 0, lim = a * (1 - b), fr = fdir > 0 ? 1 : 0;
        T[36] = lerp(lerp(0.95, 0.6, a), 0.13, b) + bo; T[41] = -Math.sign(fdir) * 0.22 * lim; s(J.H, fdir * b - 0.1 * lim, M * 0.35 * a, 0.06 * b); s(J.S, 0.4 * lim + 0.04 * b, M * 0.12 * b); s(J.C, 0.3 * lim, M * 0.16 * b); s(J.N, 0.55 * lim + (fr ? -0.12 : 0.1) * b, M * 0.75 * b, 0.2 * lim);
        s(J.AL, lerp(-0.7 * a, fr ? -2.3 : 0.12, b), 0, lerp(0.35 * a, fr ? 0.5 : 1.0, b)); s(J.AR, lerp(-0.5 * a, fr ? -0.3 : 0.3, b), 0, -lerp(0.4 * a, 0.6, b)); s(J.FL, -0.4 * (1 - b * (fr ? 0 : 0.6)) - 0.5 * lim); s(J.FR, -0.2 - 0.5 * lim);
        s(J.LL, lerp(-0.95 * a, M > 0 ? -0.5 : -0.12, b) * (fr ? 0.4 : 1), 0, 0.2 * b); s(J.SL, lerp(1.6 * a, M > 0 ? 0.95 : 0.35, b)); s(J.LR, lerp(-0.75 * a, M > 0 ? 0.05 : -0.4, b) * (fr ? 0.4 : 1), 0, -0.18 * b); s(J.SR, lerp(1.4 * a, M > 0 ? 0.2 : 0.8, b)); T[38] = -0.4 * a * (1 - b) + 0.5 * b; T[39] = -0.4 * a * (1 - b) + 0.45 * b; break; }
      case 'vira': this.vira(dt, T, s, F); ik = this.vk; k = 20; break;
      case 'crawl': T[36] = 0.2; s(J.H, 1.4); s(J.N, -0.9); s(J.AL, -2.6 + S * 0.4, 0, 0.2); s(J.AR, -2.6 - S * 0.4, 0, -0.2); s(J.FL, -0.4); s(J.FR, -0.4); break;
      case 'kneel': T[39] = 0.75; T[38] = -0.1; T[36] = 0.52; s(J.LL, -1.5); s(J.SL, 1.6); s(J.LR, 0.05); s(J.SR, 1.55); s(J.S, 0.3); s(J.C, 0.2); s(J.AL, -0.9, 0, -0.1); s(J.AR, -0.9 + Math.sin(t * 7) * 0.08, 0, 0.1); s(J.FL, -0.5); s(J.FR, -0.6 + Math.sin(t * 5) * 0.1); break;
      case 'tied': T[36] = 0.56; s(J.LL, -1.45); s(J.LR, -1.45); s(J.SL, 1.5); s(J.SR, 1.5); s(J.S, 0.15 + Math.sin(t * 3) * 0.03); s(J.N, 0.45, Math.sin(t * 2.2) * 0.2, Math.sin(t * 1.7) * 0.15); s(J.AL, 0.5, 0, 0); s(J.AR, 0.5, 0, 0); s(J.FL, -0.4, 0, -0.5); s(J.FR, -0.4, 0, 0.5); break;
      case 'cross': s(J.AL, -0.55, 0, -0.1); s(J.AR, -0.55, 0, 0.1); s(J.FL, -1.35, 0, -0.9); s(J.FR, -1.35, 0, 0.9); break;
      case 'mic': s(J.AR, -0.75, 0, 0.15); s(J.FR, -1.75, 0, 0.35); s(J.N, 0, Math.sin(t) * 0.1); break;
      case 'radio': s(J.AR, -0.7, 0, 0.0); s(J.FR, -2.0, 0, 0.5); s(J.N, 0.12); break;
      case 'drive': T[36] = 0.6; s(J.LL, -1.4); s(J.LR, -1.4); s(J.SL, 0.9); s(J.SR, 0.9); s(J.AL, -1.05, 0, -0.1); s(J.AR, -1.05, 0, 0.1); s(J.FL, -0.4); s(J.FR, -0.4); break;
      case 'plead': T[36] = 0.52; s(J.LL, 0.05); s(J.SL, 1.55); s(J.LR, 0.05); s(J.SR, 1.55); s(J.AL, -1.1, 0, -0.1); s(J.AR, -1.1, 0, 0.1); s(J.FL, -0.8, 0, -0.2); s(J.FR, -0.8, 0, 0.2); s(J.N, -0.45); break;
      case 'brace': s(J.AL, -1.6, 0, 0.1); s(J.AR, -1.6, 0, -0.1); s(J.FL, -0.2); s(J.FR, -0.2); s(J.H, 0.18); s(J.S, 0.14 + Math.sin(t * 5) * 0.02); s(J.C, 0.05, 0, Math.sin(t * 3.3) * 0.03); s(J.N, 0.15); plant[0] = 0.3; plant[1] = -0.42; T[36] = 0.84 + Math.sin(t * 5) * 0.01; ik = true; break;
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
    const a = this.act; let rw = 0;
    if (a) {
      a.t += dt; const q = clamp(a.t / a.dur), up = Math.sin(q * Math.PI), hv = this.hv; k = 26;
      switch (a.name) {
        case 'swing0': case 'swing1': { const d = a.name === 'swing0' ? 1 : -1, w = q < 0.3 ? -smooth(q / 0.3) : lerp(-1, 1.15, smooth((q - 0.3) / 0.35)) * (1 - smooth((q - 0.72) / 0.28)); s(J.AR, -1.35 - 0.25 * Math.abs(w), d * w * 1.5, 0.1); s(J.FR, -0.5 + 0.3 * Math.abs(w)); s(J.C, 0.12 + 0.08 * w, d * w * 0.62, -d * w * 0.1); s(J.S, 0.16 + 0.08 * w, d * w * 0.4); s(J.H, 0.08 * w, d * w * 0.3); s(J.N, -0.1, -d * w * 0.75); s(J.AL, -0.55 - d * w * 0.4, 0, 0.35); s(J.FL, -1.1); const l = (0.5 + 0.5 * w) * up * (1 - mv * 0.6); plant[d > 0 ? 0 : 1] += 0.36 * l; plant[d > 0 ? 1 : 0] -= 0.2 * l; T[36] -= 0.09 * l; T[41] += 0.1 * l; break; }
        case 'swing2': { const w = q < 0.4 ? smooth(q / 0.4) : 1 - smooth((q - 0.4) / 0.25) * 1.5; s(J.AR, -1.1 - w * 1.9); s(J.AL, -1.1 - w * 1.8, 0, -0.35); s(J.FR, -0.5); s(J.FL, -0.6); s(J.S, 0.3 - w * 0.5); s(J.C, 0.25 - w * 0.4); s(J.H, -0.1 * w); s(J.N, 0.25 * w - 0.1); plant[0] += 0.3 * up; plant[1] -= 0.24 * up; T[36] += 0.02 * w - 0.12 * up * (q > 0.4 ? 1 : 0.3); T[41] += 0.12 * (q > 0.4 ? up : 0); break; }
        case 'claw': { // bote: recua, abre a boca, joga o corpo e rasga com um braço enquanto o outro agarra
          const w = q < 0.42 ? smooth(q / 0.42) : 1 - smooth((q - 0.42) / 0.2) * 1.7 * (1 - smooth((q - 0.75) / 0.25)), hi = -1.1 - w * 1.5, gr = -1.35 - 0.2 * up, ra = hv > 0, ln = q > 0.36 ? up : -0.3 * up; s(J.AR, ra ? hi : gr, ra ? 0.35 * w : 0, ra ? -0.35 * w : 0.12); s(J.AL, ra ? gr : hi, ra ? 0 : -0.35 * w, ra ? -0.12 : 0.35 * w); s(J.FR, ra ? -0.7 : -0.25); s(J.FL, ra ? -0.25 : -0.7);
          ad(J.H, 0.16 * ln, hv * w * 0.2); ad(J.S, 0.2 * ln, hv * w * 0.25); ad(J.C, 0.12 * ln, hv * w * 0.35); ad(J.N, -0.4 * up, -hv * w * 0.5, 0.25 * hv * up); plant[ra ? 1 : 0] += 0.34 * Math.max(0, ln); T[36] -= 0.08 * Math.max(0, ln); T[41] += 0.16 * ln; break; }
        case 'slam': { const w = q < 0.55 ? smooth(q / 0.55) : 1 - smooth((q - 0.55) / 0.15) * 1.5; s(J.AR, -0.7 - w * 2.3, 0, -0.1); s(J.AL, -0.7 - w * 2.3, 0, 0.1); s(J.FR, -0.3); s(J.FL, -0.3); s(J.S, 0.45 - w * 0.8); s(J.C, 0.4 - w * 0.6); s(J.H, 0.15 - w * 0.25); s(J.N, -0.4 + w * 0.2); plant[0] += 0.28 * up; plant[1] -= 0.22 * up; T[36] += w > 0 ? 0.02 * w : -0.13 * up; T[41] += w < 0 ? 0.18 * up : -0.08 * w; break; }
        case 'roll': { // agacha, apoia as mãos, rola por cima do ombro e já sai de pé no passo da corrida
          const w = rw = smooth(q / 0.24) * (1 - smooth((q - 0.58) / 0.42)), th = smooth(q / 0.92) * TAU, g = 1 - smooth((q - 0.16) / 0.2), t0 = T[0], m2 = (h, x, y = 0, z = 0) => s(h, lerp(T[h * 3], x, w), lerp(T[h * 3 + 1], y, w), lerp(T[h * 3 + 2], z, w));
          m2(J.H, 0, 0.34, 0.3); T[0] = C[0] = t0 * (1 - w) + (th > Math.PI ? th - TAU : th); C[1] = T[1]; C[2] = T[2]; T[36] = lerp(T[36], 0.38, w); T[40] *= 1 - w; m2(J.S, 0.5); m2(J.C, 0.5); m2(J.N, 0.75, 0.25);
          m2(J.AL, lerp(-1.15, -1.9, g), 0, 0.12); m2(J.AR, lerp(-1.15, -1.75, g), 0, -0.12); m2(J.FL, lerp(-1.5, -0.5, g), 0, -0.25); m2(J.FR, lerp(-1.4, -0.45, g), 0, 0.25); k = lerp(16, 34, smooth(q / 0.2)); this.kl = 48; break; }
        case 'hit': { const e = Math.sin(Math.PI * Math.pow(q, 0.55)); ad(J.H, -0.1 * e, hv * 0.15 * e); ad(J.S, -0.24 * e, hv * 0.22 * e, hv * 0.12 * e); ad(J.C, -0.2 * e, hv * 0.4 * e); ad(J.N, 0.3 * e, hv * 0.4 * e, -hv * 0.25 * e); ad(J.AL, -0.35 * e, 0, 0.45 * e); ad(J.AR, -0.35 * e, 0, -0.45 * e); T[36] -= 0.07 * e; T[41] -= 0.08 * e; plant[hv > 0 ? 0 : 1] -= 0.26 * e * (1 - mv); break; }
        case 'throw': { const w = q < 0.45 ? smooth(q / 0.45) : 1 - smooth((q - 0.45) / 0.2) * 1.6; s(J.AR, -1.2 - w * 1.5, 0, -0.2); s(J.FR, -0.4 - w); s(J.C, 0.1 - w * 0.2, -w * 0.5); s(J.AL, -0.9 * up, 0, 0.3 * up); s(J.H, 0.08 - w * 0.12, -w * 0.25); s(J.N, 0, w * 0.6); plant[0] += 0.32 * up; plant[1] -= 0.16 * up; T[36] -= 0.06 * up; break; }
        case 'shoot': ad(J.AR, -0.3 * (1 - q)); ad(J.AL, -0.2 * (1 - q)); ad(J.C, -0.08 * (1 - q)); break;
        case 'reload': s(J.AR, -0.8); s(J.FR, -1.0); s(J.AL, -0.7 - up * 0.2, 0, -0.35); s(J.FL, -1.1 + up * 0.4); s(J.N, 0.3); break;
        case 'heal': s(J.AL, -0.75, 0, -0.1); s(J.FL, -1.3, 0, -0.4); s(J.AR, -0.7, 0, 0.3); s(J.FR, -1.5 + Math.sin(q * 25) * 0.15, 0, 0.5); s(J.N, 0.4); break;
        case 'scream': s(J.S, -0.25 * up); s(J.C, -0.35 * up); s(J.N, -0.8 * up + Math.sin(t * 50) * 0.04); s(J.AL, 0.5 * up, 0, 0.9 * up); s(J.AR, 0.5 * up, 0, -0.9 * up); s(J.FL, -0.9 * up); s(J.FR, -0.9 * up); plant[0] += 0.12 * up; plant[1] -= 0.12 * up; T[36] -= 0.06 * up; break;
        case 'inject': s(J.AR, -1.35 * up, 0, 0.1); s(J.FR, -0.3); s(J.S, 0.15 * up); break;
        case 'bite': { const e = smooth(q / 0.3), mo = q > 0.35 ? Math.sin(t * 24) * 0.1 : 0; ad(J.H, 0.14 * e); ad(J.S, 0.32 * up); ad(J.N, -0.4 * up + mo, mo * 1.6, M * 0.4 * e); s(J.AL, -1.45 * e, 0, -0.18 * e); s(J.AR, -1.45 * e, 0, 0.18 * e); s(J.FL, -0.75 * e); s(J.FR, -0.75 * e); plant[0] += 0.28 * e * (1 - mv); T[36] -= 0.06 * e; T[41] += 0.18 * e; break; }
      }
      if (q >= 1) { this.act = null; }
    }
    // pernas: joelho e tornozelo calculados a partir do ponto em que o pé pisa
    const Lv = Game.L; this.gh = this.gh || [0, 0]; let gmin = 0;
    if (ik) for (let i = 0; i < 2; i++) { let q = 0; if (Lv && Lv.h && !this.ar && this.mesh.parent) { const lz = (F[i][0] * lerp(1, this.dir[1], mv) + plant[i] + 0.05) * scl, lx = ((i ? -1 : 1) * wd[i] + F[i][0] * this.dir[0] * mv) * scl, c = Math.cos(this.yaw), n = Math.sin(this.yaw), d = Lv.h(ps.x + lx * c + lz * n, ps.z - lx * n + lz * c) - ps.y; q = Math.abs(d) < 0.45 ? d / scl : 0; } this.gh[i] = Math.abs(q) + Math.abs(this.gh[i]) < 0.002 ? 0 : damp(this.gh[i], q, 22, dt); if (this.gh[i] < gmin) gmin = this.gh[i]; } T[36] += gmin;
    if (ik) for (let i = 0; i < 2; i++) { const [f0, fy0, fp] = F[i], fy = fy0 + this.gh[i], sg = i ? -1 : 1, al = f0 + plant[i] * (1 - 0.4 * mv), dl = Math.hypot(this.dir[0], this.dir[1]) || 1, nx = this.dir[0] / dl * mv, nz = lerp(1, this.dir[1] / dl, mv), fz = al * nz - T[41], fx = sg * wd[i] + al * nx - T[40], hx = sg * 0.095, hy = T[36] - 0.03 - T[2] * 0, dy = Math.max(0.2, hy - fy), c = Math.min(0.8285, Math.hypot(dy, fz)), th = Math.atan2(fz, dy), be = Math.acos(clamp((0.1849 + c * c - 0.16) / (0.86 * c), -1, 1)), kn = Math.PI - Math.acos(clamp((0.1849 + 0.16 - c * c) / 0.344, -1, 1)), a1 = i ? J.LR : J.LL, a2 = i ? J.SR : J.SL; s(a1, -(th + be) - T[0], toe[i] * (1 - 0.6 * mv) - T[1], Math.atan2(fx - hx, dy) - T[2]); s(a2, kn); T[38 + i] = fp - (kn - th - be); }
    if (rw > 0) { const m2 = (h, x, z = 0) => s(h, lerp(T[h * 3], x, rw), T[h * 3 + 1] * (1 - rw), lerp(T[h * 3 + 2], z, rw)); m2(J.LL, -2.05, 0.12); m2(J.LR, -1.7, -0.12); m2(J.SL, 2.2); m2(J.SR, 2.05); T[38] = lerp(T[38], 0.35, rw); T[39] = lerp(T[39], 0.35, rw); } this.rw = rw;
    this.kl = damp(this.kl, ik && !this.stance ? 48 : 16, ik ? 5 : 40, dt); const e = 1 - Math.exp(-k * dt), el = 1 - Math.exp(-Math.max(k, this.kl) * dt); for (let i = 0; i < 42; i++) C[i] += (T[i] - C[i]) * (i > 23 && i < 40 ? el : i < 3 || i > 39 ? Math.max(e, el * 0.7) : e);
    for (let j = 0; j < 12; j++) this.bones[j].rotation.set(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]); this.bones[18].rotation.x = C[38]; this.bones[19].rotation.x = C[39];
    this.bones[0].position.set(C[40], C[36], C[41]); this.mesh.rotation.y = this.yaw;
    this.contato(ik);
    if (Game.cam && !this.m2) { const f = Game.cam.position.distanceToSquared(this.pos), R = this.lodR * (Game.cam.fov < 47 ? 1.6 : 1), at = Math.max(0, this.geos.indexOf(this.mesh.geometry)), R2 = R * R; let w = f > (at > 0 ? R2 * 0.8 : R2) ? 1 : 0; if (this.geos.length > 2 && f > R2 * (at > 1 ? 4 : 5)) w = 2; w = Math.min(w, this.geos.length - 1); if (this.geos[w] !== this.mesh.geometry) this.mesh.geometry = this.geos[w]; } // longe usa a malha leve
    // rosto: pisca, abre a boca nas sílabas e mexe as sobrancelhas
    const an = this.act && this.act.name, b13 = this.bones; if ((this.bl -= dt) < -0.12) this.bl = rnd(1.6, 5); const shut = this.olhos !== undefined ? this.olhos : this.stance === 'dead' && !z || this.sleep ? 1 : this.bl < 0 ? 1 : 0.001; b13[14].scale.set(shut > 0.5 ? 1 : 0.001, shut, shut > 0.5 ? 1 : 0.001);
    const op = an === 'scream' || an === 'bite' ? 1 : an === 'claw' || an === 'slam' || an === 'hit' ? 0.75 : this.talking > 0 ? clamp(Math.max(0, Math.sin(t * 12.4 + Math.sin(t * 3.7) * 1.7)) * (0.30 + 0.75 * Math.abs(Math.sin(t * 2.6 + 1))) * smooth((Math.sin(t * 1.7) + 0.93) * 5)) : this.boca !== undefined ? this.boca : z ? 0.18 + Math.sin(t * 2.2) * 0.12 : 0; this.mth = damp(this.mth, op, 26, dt); b13[13].rotation.x = this.mth * (z ? 0.42 : 0.24); b13[20].position.y = 0.0685 + this.mth * 0.0042; b13[20].position.z = 0.09 + this.mth * 0.0012;
    const grip = an === 'claw' ? 0.5 : this.hk ? 1.55 : sp > 2.6 && !z ? 1.2 : z ? 0.35 : 0.12; this.gp = damp(this.gp || 0, grip, 12, dt); b13[16].rotation.z = this.gp; b13[17].rotation.z = -(sp > 2.6 && !z ? 1.2 : z ? 0.35 : this.aim > 0.5 ? 1.2 : 0.12);
    this.cabelo(Math.min(dt, 0.05), C, sp);
    this.brow = damp(this.brow, this.mood, 7, dt); b13[15].position.y = 0.169 + this.brow * 0.006; if (this.real) this.rosto(shut);
  }
  // cabelo solto: dois pêndulos presos na cabeça, puxados pela gravidade, pela freada, pela curva e pelo passo
  cabelo(dt, C, sp) {
    const st = this.look.style; if (st !== 'long' && st !== 'bob' && st !== 'braids' || dt <= 0) return; const h = this.hc || (this.hc = { a: [0, 0, 0, 0], v: [0, 0, 0, 0], y: this.yaw, s: sp, p: 0 }), t = this.t;
    const pit = C[0] + C[3] + C[6] + C[9], rol = C[2] + C[5] + C[8] + C[11], vira = (h.r = damp(h.r || 0, clamp((angDiff(h.y, this.yaw) + C[10] + C[7] + C[4] - h.p) / dt, -9, 9), 20, dt)), ac = clamp((sp - h.s) / dt, -16, 16); h.y = this.yaw; h.s = sp; h.p = C[10] + C[7] + C[4];
    const passo = Math.sin(this.phase * TAU * 2) * Math.min(sp, 6), vento = Math.sin(t * 1.3 + this.sd) * 0.018 + Math.sin(t * 2.9 + this.sd * 2) * 0.01, ax = clamp(-pit * 0.75, -0.55, 0.9) + sp * 0.065 + ac * 0.030 + passo * 0.045 + vento + Math.abs(vira) * 0.02, az = clamp(-rol * 0.75, -0.6, 0.6) + clamp(vira * 0.095, -0.45, 0.45) + Math.sin(this.phase * TAU) * Math.min(sp, 6) * 0.048 + vento * 0.7, m = (st === 'bob' ? 0.6 : 1) * smooth((this.bones[0].position.y - 0.3) / 0.3), al = [ax * m, az * m, (ax * 0.6 - h.a[0] * 0.15 - h.v[0] * 0.09) * m, (az * 0.6 - h.a[1] * 0.15 - h.v[1] * 0.09) * m];
    for (let n = Math.ceil(dt / 0.017), d = dt / n; n > 0; n--) for (let i = 0; i < 4; i++) { h.v[i] += ((al[i] - h.a[i]) * (i < 2 ? 95 : 60) - h.v[i] * (i < 2 ? 7.5 : 5.5)) * d; h.a[i] = clamp(h.a[i] + h.v[i] * d, i & 1 ? -0.5 : i ? -0.3 : -0.16, i & 1 ? 0.5 : 0.85); }
    this.bones[21].rotation.set(h.a[0], 0, h.a[1]); this.bones[22].rotation.set(h.a[2], 0, h.a[3]);
  }
  // ---------- transformação ----------
  // duas peles no mesmo esqueleto: a infecção avança do pescoço e troca uma pela outra
  infectar(look) {
    const v = this.vt = { value: 0 }; if (look.real) { this.lk2 = look; this.vq = 0; this.va = 0; Real.poe(this); if (this.real) return this; } const [a, b] = [0, 1].map((l) => Hdr.poe(charMaterial({ v, l }))), m = this.mesh, det = Q.low ? 0.6 : 1; this.lk2 = look; m.geometry = humanGeo(this.look, det); m.material = a; const m2 = this.m2 = new THREE.SkinnedMesh(humanGeo(look, det), b); m2.bind(m.skeleton, m.bindMatrix); m2.boundingSphere = m.boundingSphere; m2.castShadow = false; m.add(m2); this.vq = 0; this.va = 0; return this;
  }
  // fim da transformação: vira de vez o infectado, no lugar em que ficou de pé
  virou(gait = 'recent') {
    const z = this.cur[41] * this.mesh.scale.x; this.pos.x += Math.sin(this.yaw) * z; this.pos.z += Math.cos(this.yaw) * z; this.cur[41] = 0; this.stance = null; this.look = this.lk2; this.gait = gait; this.boca = this.olhos = undefined;
    const m = this.mesh; if (this.real) { const v = this.vt; this.vt = null; m.material.dispose(); Real.poe(this); this.vt = v; this.ox = null; return; } m.remove(this.m2); this.m2.material.dispose(); m.material.dispose(); m.material = Mat.char; this.m2 = null; this.geos = [humanGeo(this.look, 0.6), humanGeo(this.look, 0.4)]; m.geometry = this.geos[0]; this.ox = null;
  }
  vira(dt, T, s, F) {
    const q = this.vq += dt * this.va, n = VIRA.length; let i = 0; while (i < n - 2 && VIRA[i + 1].t < q) i++; const A = VIRA[i], B = VIRA[i + 1], w = smooth((q - A.t) / (B.t - A.t)), t = this.t, tr = lerp(A.x || 0, B.x || 0, w), L = (a, b, o) => lerp(a === undefined ? o : a, b === undefined ? o : b, w);
    T[36] = L(A.y, B.y, 0.13); T[41] = L(A.z, B.z, 0); this.vk = !!(A.ik && B.ik); for (const j in J) { const a = A[j] || [0, 0, 0], b = B[j] || [0, 0, 0], h = J[j]; s(h, lerp(a[0], b[0], w) + Math.sin(t * 31 + h * 2.1) * tr * 0.16, lerp(a[1] || 0, b[1] || 0, w) + Math.sin(t * 27 + h) * tr * 0.08, lerp(a[2] || 0, b[2] || 0, w) + Math.sin(t * 37 + h * 1.3) * tr * 0.1); }
    if (!this.vk) { T[38] = L(A.p, B.p, 0.5); T[39] = T[38]; } else { F[0][0] = 0.62 - 0.02 * this.m; F[1][0] = 0.62 + 0.05 * this.m; } // os pés ficam onde estavam quando ele deitou
  }
  // o corpo não atravessa o chão nem as paredes: primeiro o tronco é empurrado para fora, depois cada braço e perna dobra até caber
  contato(ik) {
    const L = this.L || Game.L, st = this.stance; if (!L || !L.bucket || !this.mesh.parent && !this.L) return; const cam = Game.cam, px = this.pos.x, pz = this.pos.z, py = this.pos.y;
    if (cam && !this.L && (px - cam.position.x) ** 2 + (pz - cam.position.z) ** 2 > 900) return;
    const livre = !st || SOLTO[st] || st === 'cross' || st === 'mic' || st === 'radio' || st === 'brace', roll = this.act && this.act.name === 'roll', muda = ik && (this.kl < 46 || st === 'vira'), solo = !ik || this.act || this.rise > 0 || muda, scl = this.mesh.scale.x, perto = livre && !this.ar && L.aperto(px, pz, 1.9 * scl, py); if (!solo && !perto) return;
    const G = pontosDe(this.geos[0]), B = this.bones, M = this.mesh, mw = (o, g) => { o.updateMatrixWorld(true); for (const p of G) if (g === undefined || p.g === g) p.w.set(p.x, p.y, p.z).applyMatrix4(B[p.b].matrixWorld); }, alt = (p) => { if (this.ar) return py; const h = L.h(p.w.x, p.w.z); return Math.abs(h - py) < 0.5 ? h : py; };
    M.updateMatrix(); mw(M);
    const sobe = () => { let lo = -1e9; for (const p of G) { if (p.g && !(p.g > 2 && p.j === p.b && p.j % 2 === 0 && p.y > (st === 'floor' ? -0.34 : -0.14)) && !(st === 'kneel' || st === 'plead' || st === 'crawl' && p.g > 2 || roll)) continue; if (ik && p.g > 2 && !roll) continue; const d = alt(p) - p.w.y; if (d > lo) lo = d; } return lo; };
    if (solo) { const lo = sobe(), q = DEITA[st] && !ik && B[0].position.y < 0.3 ? 1 : 0; if (roll) { this.rl = this.rl === undefined ? 0 : damp(this.rl, lo > 0 ? lo : Math.max(lo, -0.09) * this.rw * this.rw, 22, 1 / 60); B[0].position.y += Math.max(this.rl, lo - 0.035) * smooth(this.rw / 0.3) / scl; mw(M); } else if (lo > 0 || q && lo > -0.25) { B[0].position.y += lo / scl; mw(M); } if (!roll) this.rl = undefined; }
    if (perto) { // tronco (e pernas soltas) para fora das paredes
      for (let it = 0; it < 2; it++) { let x0 = 0, x1 = 0, z0 = 0, z1 = 0; for (const p of G) { if (!roll && (p.g === 1 || p.g === 2 || p.g && ik)) continue; if (!L.dentro(px, pz, p.w, py, vn)) continue; if (vn.x > x1) x1 = vn.x; if (vn.x < x0) x0 = vn.x; if (vn.z > z1) z1 = vn.z; if (vn.z < z0) z0 = vn.z; } const dx = x0 + x1, dz = z0 + z1; if (!dx && !dz) break; const c = Math.cos(this.yaw), s = Math.sin(this.yaw); B[0].position.x += (dx * c - dz * s) / scl; B[0].position.z += (dx * s + dz * c) / scl; mw(M); }
    }
    for (let g = 1; g < 5 && !roll; g++) { if (ik && g > 2 && !perto && !muda) continue; const up = g * 2 + 2, lo = up + 1;
      for (let it = 0; it < 7; it++) { let deep = 0.006, P = null; vc.set(0, 0, 0); for (const p of G) { if (p.g !== g) continue; let d; if ((ik && g > 2 ? it > 0 || muda : solo) && (d = alt(p) - p.w.y) > (ik && g > 2 ? Math.max(deep, 0.02) : deep)) { deep = d; P = p; vc.copy(ACIMA); } if (perto && L.dentro(px, pz, p.w, py, vn) && (d = vn.length()) > deep) { deep = d; P = p; vc.copy(vn).divideScalar(d); } } if (!P) break;
        // gira a junta que melhor afasta o ponto; o cotovelo ou o joelho ajuda quando ele mesmo já está fora
        const j = P.j === lo && it % 2 === 0 ? lo : up, bn = B[j]; va.setFromMatrixPosition(bn.matrixWorld); vb.copy(P.w).sub(va); const len = vb.length() || 0.1, al = vb.dot(vc); va.copy(vb).cross(vc); const h = va.length(); if (h < 0.02) va.set(vc.z || 1, 0, -vc.x).cross(vc).normalize(); else va.divideScalar(h);
        const a0 = Math.asin(clamp(al / len, -1, 1)), a1 = Math.asin(clamp((al + deep + 0.004) / len, -1, 1)), an = clamp(a1 - a0, 0, 0.9); if (an < 0.002) { if (it % 2) break; continue; }
        qa.setFromAxisAngle(va, an); bn.parent.getWorldQuaternion(qb); bn.quaternion.premultiply(qb).premultiply(qa).premultiply(qb.invert()); mw(bn, g); } }
  }
  snap() { const a = this.act; this.act = null; for (let i = 0; i < 6; i++) this.update(0.4); this.act = a; }
  headPos(v) { return this.bones[3].getWorldPosition(v); }
}
