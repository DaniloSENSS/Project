'use strict';
// Cenário: transforma um mapa em texto (1 letra = 2 m) em geometria, colisão e malha de navegação
const CELL = 2;
const Q = { get low() { return Opt.quality === 'baixa'; } };
class Level {
  constructor(def) {
    this.def = def; const map = def.map.filter((r) => r.length); this.H = map.length; this.W = Math.max(...map.map((r) => r.length));
    this.map = map.map((r) => r.padEnd(this.W, '#')); this.scene = new THREE.Scene(); this.geos = {}; this.boxes = []; this.lamps = []; this.at = {}; this.dyn = []; this.updaters = []; this.glows = [];
    this.bucket = Array.from({ length: this.W * this.H }, () => []); this.rng = rngOf(def.seed || 7); this.fields = new Map(); this.h = def.h || (() => 0); this.wallH = def.wallH || 4;
    this.wall = new Uint8Array(this.W * this.H); // 1 parede/prédio, 2 parede baixa, 3 vazio
    for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) { const ch = this.map[r][c]; this.wall[r * this.W + c] = ch === '#' ? 1 : ch === 'W' ? 2 : ch === ' ' ? 3 : 0; if (!'#W .,'.includes(ch)) (this.at[ch] = this.at[ch] || []).push({ x: c * 2 + 1, z: r * 2 + 1 }); }
    this.build();
  }
  geo(m) { const g = new Geo(); g.tam = Mat[m] && Mat[m].uvs; g.veio = m === 'wood'; return g; }
  g(m) { return this.geos[m] || (this.geos[m] = this.geo(m)); }
  cellWall(c, r) { return c < 0 || r < 0 || c >= this.W || r >= this.H ? 1 : this.wall[r * this.W + c]; }
  wallTop(c, r) { const w = this.cellWall(c, r); if (!w || w === 3) return -9; if (w === 2) return this.def.lowH || 4.2; return this.def.outdoor ? 7 + Math.floor(hash2((c / 5) | 0, (r / 5 | 0) + (this.def.seed || 1)) * 7) * 3 : this.def.wallTopY || this.wallH; }
  height(x, z) { return this.h(x, z); }
  build() {
    const d = this.def, W = this.W, H = this.H, fm = d.floorMat || 'concrete', fc = col(d.floorCol || '#8a8a88'), e = 0.02;
    const ceilG = d.ceilCol ? col(d.ceilCol) : col('#6b6a68');
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const w = this.wall[r * W + c], x = c * 2, z = r * 2;
      if (!w) {
        const ch = this.map[r][c], alt = d.alt && d.alt[ch], m = alt ? alt[0] : fm, k = 0.9 + this.rng() * 0.16, cc = mulc(alt ? col(alt[1]) : fc, k), s = Mat[m].uvs;
        const y = [this.h(x + e, z + 2 - e), this.h(x + 2 - e, z + 2 - e), this.h(x + 2 - e, z + e), this.h(x + e, z + e)];
        const ramp = Math.max(...y) - Math.min(...y) > 0.1, n = ramp ? new V3(x + 2 - x, y[1] - y[0], 0).cross(new V3(0, y[0] - y[3], 2)).normalize().negate() : { x: 0, y: 1, z: 0 };
        if (ramp) { // degraus
          const alongX = Math.abs(y[1] - y[0]) > Math.abs(y[3] - y[0]), n2 = 5; for (let i = 0; i < n2; i++) { const t0 = i / n2, a = alongX ? this.h(x + t0 * 2 + 0.2, z + 1) : this.h(x + 1, z + t0 * 2 + 0.2); if (alongX) this.g(m).box(x + t0 * 2 + 0.2, a - 1.2, z + 1, 0.4, 1.2, 2, mulc(cc, 0.86 + (i % 2) * 0.2), { uv: s }); else this.g(m).box(x + 1, a - 1.2, z + t0 * 2 + 0.2, 2, 1.2, 0.4, mulc(cc, 0.86 + (i % 2) * 0.2), { uv: s }); }
        } else this.g(m).quad([x, y[0], z + 2], [x + 2, y[1], z + 2], [x + 2, y[2], z], [x, y[3], z], [n.x, n.y, n.z], cc, [[x / s, (z + 2) / s], [(x + 2) / s, (z + 2) / s], [(x + 2) / s, z / s], [x / s, z / s]], cc, [[0, 1], [1, 1], [1, 0], [0, 0]].map(([a, b]) => [0, [this.cellWall(c + a - 1, r + b - 1), this.cellWall(c + a, r + b - 1), this.cellWall(c + a - 1, r + b), this.cellWall(c + a, r + b)].some((q) => q === 1 || q === 2) ? 1 : 0, -2, 0]));
        if (d.ceil && !(d.noCeil && d.noCeil(r, c))) { const cy = typeof d.ceil === 'function' ? d.ceil(x + 1, z + 1) : d.ceil; const s2 = Mat.concrete.uvs; this.g('concrete').quad([x, cy, z], [x + 2, cy, z], [x + 2, cy, z + 2], [x, cy, z + 2], [0, -1, 0], ceilG, [[x / s2, z / s2], [(x + 2) / s2, z / s2], [(x + 2) / s2, (z + 2) / s2], [x / s2, (z + 2) / s2]]); }
        // desnível entre células de piso
        for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!this.cellWall(c + dx, r + dz)) { const a = this.h(x + 1 + dx * 0.98, z + 1 + dz * 0.98), b = this.h(x + 1 + dx * 1.02, z + 1 + dz * 1.02); if (a - b > 0.3) this.face(x, z, dx, dz, b, a, 'concrete', col('#8a8680'), col('#d8b13a')); }
      } else if (w !== 3) {
        const top = this.wallTop(c, r), low = w === 2, m = low ? (d.lowMat || 'brick') : d.outdoor ? 'facade' : (d.wallMat || 'concrete'), base = low ? col(d.lowCol || '#9a7a62') : d.outdoor ? col(['#9a8f84', '#7f8a94', '#a58c74', '#8c8c90', '#8f7d78'][hash2((c / 5 | 0) + 3, r / 5 | 0) * 5 | 0]) : col(d.wallCol || '#a8a59c');
        for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const nw = this.cellWall(c + dx, r + dz), nt = nw && nw !== 3 ? this.wallTop(c + dx, r + dz) : null; if (c + dx < 0 || r + dz < 0 || c + dx >= W || r + dz >= H) continue;
          const f = nt === null ? (d.wallBase === undefined ? -0.1 : d.wallBase) : nt; if (f >= top) continue;
          const ox = dx, oz = dz;
          if (nt === null && !d.outdoor && d.wainsCol && !low) { const wy = (d.wainsH || 1.3) + this.h(x + 1 + dx * 1.1, z + 1 + dz * 1.1); this.face(x, z, ox, oz, f, wy, m, mulc(col(d.wainsCol), 0.7), col(d.wainsCol), top); this.face(x, z, ox, oz, wy, top, m, base, mulc(base, 0.8), top); }
          else this.face(x, z, ox, oz, f, top, m, mulc(base, nt === null ? 0.6 : 1), base);
          if (nt === null) { const by = this.h(x + 1 + dx * 1.1, z + 1 + dz * 1.1); this.g('plain').box(x + 1 + dx * 1.03, by, z + 1 + dz * 1.03, dx ? 0.06 : 2, d.outdoor ? 0.5 : 0.14, dx ? 2 : 0.06, d.outdoor ? col('#4a4642') : col('#2c2b2a')); if (low) this.g('plain').box(x + 1, top, z + 1, 2.1, 0.12, 2.1, col('#5b564e')); }
        }
      }
    }
    if (d.legend) for (const ch in d.legend) for (const p of this.at[ch] || []) d.legend[ch](this, p.x, p.z);
    for (const ch in PROPS) if (!(d.legend && d.legend[ch])) for (const p of this.at[ch] || []) PROPS[ch](this, p.x, p.z);
    if (d.build) d.build(this);
    this.finish(); this.lights(); this.sky(); this.navBuild(); for (const c of this.corpos || []) { c.L = this; this.collide(c.pos, 0.35, c.pos.y); c.snap(); c.L = null; }
  }
  face(x, z, dx, dz, y0, y1, m, c0, c1, topo = y1) {
    const s = Mat[m].uvs, px = x + 1 + dx, pz = z + 1 + dz, tx = -dz, tz = dx; // tangente
    const a = [px + tx * -1, y0, pz + tz * -1], b = [px + tx, y0, pz + tz], u0 = (dx ? a[2] : a[0]) / s, u1 = (dx ? b[2] : b[0]) / s;
    if ((dx && dx > 0) || dz < 0) { } // orientação tratada abaixo
    const ch = this.h(x + 1 + dx * 1.1, z + 1 + dz * 1.1); const A = [b[0], y0, b[2]], B = [a[0], y0, a[2]], C = [a[0], y1, a[2]], D = [b[0], y1, b[2]];
    this.g(m).quad(A, B, C, D, [dx, 0, dz], c0, [[u1, y0 / s], [u0, y0 / s], [u0, y1 / s], [u1, y1 / s]], c1, [y0, y0, y1, y1].map((y) => [0, y - ch, -1, topo - y]));
  }
  // o cenário é cortado em blocos de 20 m: a placa de vídeo só recebe os que estão na frente da câmera e antes da neblina fechar
  finish() {
    const LADO = 20; this.blocos = [];
    const poe = (m, g) => { const me = new THREE.Mesh(g.build(), Mat[m]); me.receiveShadow = m !== 'glow'; me.castShadow = m !== 'glow' && m !== 'glass'; me.geometry.computeBoundingSphere(); me.matrixAutoUpdate = false; this.scene.add(me); return me; };
    for (const m in this.geos) {
      const g = this.geos[m], n = g.p.length / 9; if (m === 'glow' || m === 'glass' || n < 240) { this['mesh_' + m] = poe(m, g); continue; }
      const b = new Map(), P = g.p; for (let t = 0; t < n; t++) { const i = t * 9, k = Math.floor((P[i] + P[i + 3] + P[i + 6]) / 3 / LADO) * 4096 + Math.floor((P[i + 2] + P[i + 5] + P[i + 8]) / 3 / LADO); let q = b.get(k); if (!q) b.set(k, q = new Geo()); for (const [a, w] of [['p', 3], ['n', 3], ['c', 3], ['u', 2], ['l', 4]]) { const src = g[a], dst = q[a], o = t * 3 * w; for (let c = 0; c < 3 * w; c++) dst.push(src[o + c]); } }
      for (const q of b.values()) this.blocos.push(poe(m, q));
    }
    this.geos = {}; if (this.objs) Obj.monta(this);
  }
  // objetos pequenos somem longe, onde ocupariam poucos pontos da tela
  // esconde os blocos que a neblina já cobriu por inteiro (com céu não: a silhueta dos prédios aparece contra ele)
  corta(cam) { const f = this.scene.fog, R = !f || !f.density || this.def.sky ? 1e6 : 2.7 / f.density, c = cam.position; for (const b of this.blocos) { const s = b.boundingSphere || b.geometry.boundingSphere, d = Math.min(R, b.longe || 1e6) + s.radius; b.visible = c.distanceToSquared(s.center) < d * d; } }
  // colisor em caixa
  solid(cx, cz, w, d, h, o = {}) {
    const y = o.y === undefined ? this.h(cx, cz) : o.y, b = Object.assign({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y0: y, y1: y + h, on: true, nav: true }, o); this.boxes.push(b);
    for (let r = Math.floor(b.z0 / 2); r <= Math.floor(b.z1 / 2); r++) for (let c = Math.floor(b.x0 / 2); c <= Math.floor(b.x1 / 2); c++) if (r >= 0 && c >= 0 && r < this.H && c < this.W) this.bucket[r * this.W + c].push(b); return b;
  }
  // peças giradas em torno de um centro
  part(cx, cz, ry = 0, y = this.h(cx, cz)) { const C = Math.cos(ry), S = Math.sin(ry); return (m, x, y0, z, w, h, d, c, o = {}) => this.g(m).box(cx + x * C + z * S, y + y0, cz - x * S + z * C, w, h, d, typeof c === 'string' ? col(c) : c, Object.assign({ uv: Mat[m].uvs }, o, { ry: ry + (o.ry || 0) })); }
  // longe de qualquer parede?
  free0(x, z) { for (const [a, b] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) if (this.cellWall(Math.floor((x + a) / 2), Math.floor((z + b) / 2))) return false; return true; }
  // objeto realista (Obj): devolve false se o modelo não veio, e aí vale a versão de caixas
  obj(n, x, z, ry = 0, o = {}) { if (!Obj.t[n]) return false; (this.objs = this.objs || []).push({ n, x, z, ry, rx: o.rx, rz: o.rz, s: o.s, c: o.c, y: this.h(x, z) + (o.y || 0) }); return true; }
  cyl(m, x, y, z, r, h, c, o = {}) { this.g(m).add(new THREE.CylinderGeometry(o.r2 === undefined ? r : o.r2, r, h, o.seg || 12), col(c), MX(x, y + (o.lie ? 0 : h / 2), z, o.rx || 0, o.ry || 0, o.rz || 0), Math.max(1, Math.round(TAU * r / Mat[m].uvs * 4)) / 4, h / Mat[m].uvs); }
  lamp(x, y, z, c = '#ffd9a0', i = 30, dist = 14, o = {}) {
    const L = Object.assign({ x, y, z, c: new THREE.Color(c), i, dist, on: true, f: 1 }, o); this.lamps.push(L);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Mat.sprite, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: Hdr.on ? 0.17 : 0.55, fog: true })); s.position.set(x, y, z); s.scale.setScalar(o.halo === undefined ? 1.6 : o.halo); this.scene.add(s); L.s = s; return L;
  }
  mesh(m, fn) { const g = this.geo(m); fn(g); const me = new THREE.Mesh(g.build(), Mat[m]); me.castShadow = me.receiveShadow = true; this.scene.add(me); return me; }
  lights() {
    const d = this.def, s = this.scene, h = d.hemi || ['#8aa0c0', '#3a3430', 0.5]; s.add(this.hemi = new THREE.HemisphereLight(h[0], h[1], h[2] * 1.9));
    const f = d.fog || ['#0b0f16', 0.03]; s.fog = new THREE.FogExp2(f[0], f[1]); s.background = new THREE.Color(f[0]); Mat.rim.value.set(d.rim || '#6688aa');
    if (d.sun) { const l = this.sun = new THREE.DirectionalLight(d.sun[0], d.sun[1] * 1.5); this.sunDir = new V3(...d.sun[2]).normalize(); if (!Q.low) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const c = l.shadow.camera; c.left = c.bottom = -24; c.right = c.top = 24; c.near = 1; c.far = 90; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.05; } s.add(l, l.target); }
    this.pool = []; const n = Q.low ? 3 : 6; for (let i = 0; i < n; i++) { const p = new THREE.PointLight(0xffffff, 0, 14, 1.7); s.add(p); this.pool.push({ p, L: null, k: 0 }); }
    this.poolT = 0;
  }
  updLights(dt, x, z) {
    this.poolT -= dt; const now = performance.now() / 1000;
    if (this.poolT <= 0) { this.poolT = 0.25; const near = this.lamps.filter((l) => l.on).map((l) => [dist2(l.x, l.z, x, z) - l.i * 0.05, l]).sort((a, b) => a[0] - b[0]).slice(0, this.pool.length).map((a) => a[1]); for (const q of this.pool) q.want = near.includes(q.L); const used = this.pool.filter((q) => q.want).map((q) => q.L); const free = near.filter((l) => !used.includes(l)); for (const q of this.pool) if (!q.want && q.k < 0.05) { q.L = free.shift() || null; q.want = !!q.L; } }
    for (const l of this.lamps) { l.f = l.flick ? (hash2(Math.floor(now * 14), l.x + l.z) < l.flick ? 0.15 : 1) : l.fire ? 0.75 + 0.25 * Math.sin(now * 13 + l.x) * Math.sin(now * 7.3 + l.z) : l.spin ? (Math.sin(now * l.spin + l.x) > 0 ? 1 : 0.05) : 1; l.s.material.opacity = l.on ? 0.55 * l.f : 0; }
    for (const q of this.pool) { q.k = damp(q.k, q.want && q.L && q.L.on ? 1 : 0, 9, dt); if (q.L) { q.p.position.set(q.L.x, q.L.y, q.L.z); q.p.color.copy(q.L.c); q.p.distance = q.L.dist; q.p.intensity = q.L.i * q.k * q.L.f; } else q.p.intensity = 0; }
    if (this.sun) { this.sun.target.position.set(x, 0, z); this.sun.position.set(x + this.sunDir.x * 40, this.sunDir.y * 40, z + this.sunDir.z * 40); }
  }
  sky() {
    const d = this.def, s = this.scene, cx = this.W, cz = this.H; if (!d.sky) return;
    const [t, b, disc] = d.sky, m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(t) }, b: { value: new THREE.Color(b) }, sd: { value: new V3(...(disc || [0, -1, 0])).normalize() }, sc: { value: new THREE.Color(d.disc || '#fff2d0') } }, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'varying vec3 v; uniform vec3 a,b,sd,sc; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ vec3 d=normalize(v); float y=max(d.y,0.); vec3 c=mix(b,a,pow(y,.55)); vec2 q=d.xz/(y+.18)*1.6; float cl=n(q)*.55+n(q*2.3)*.3+n(q*5.)*.15; c=mix(c,b*1.25,smoothstep(.45,.85,cl)*.55*smoothstep(0.,.25,y)); float s=max(dot(d,sd),0.); c+=sc*(pow(s,900.)*2.+pow(s,14.)*.35); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }' });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 16), m); this.dome.renderOrder = -2; s.add(this.dome);
    if (d.skyline) { // cidade ao longe, com janelas que podem acender
      const r = rngOf(4), geo = new Geo(); for (let i = 0; i < 90; i++) { const a = r() * TAU, R = 130 + r() * 90, h = 18 + r() * r() * 75; geo.box(cx + Math.cos(a) * R, -30, cz + Math.sin(a) * R, 10 + r() * 14, 30 + h - (d.skyDrop || 0), 10 + r() * 14, col('#3b4048'), { uv: 24, ry: r() * 3, ao: 1 }); }
      const mt = Mat.facade.clone(); mt.fog = true; mt.emissiveMap = Mat.facadeMaps.many; mt.emissiveIntensity = d.skylineLit || 0; this.skylineMat = mt; const me = new THREE.Mesh(geo.build(), mt); me.position.y = -(d.skyDrop || 0); s.add(me);
    }
  }
  // ---------- colisão ----------
  nearBoxes(x, z) { const c = x / 2 | 0, r = z / 2 | 0; return c < 0 || r < 0 || c >= this.W || r >= this.H ? [] : this.bucket[r * this.W + c]; }
  collide(p, rad, y) { // empurra o círculo para fora das paredes e caixas
    for (let it = 0; it < 2; it++) {
      const c0 = Math.floor((p.x - rad) / 2), c1 = Math.floor((p.x + rad) / 2), r0 = Math.floor((p.z - rad) / 2), r1 = Math.floor((p.z + rad) / 2);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (this.cellWall(c, r)) this.push(p, rad, c * 2, r * 2, c * 2 + 2, r * 2 + 2);
        else if (this.h(clamp(p.x, c * 2 + 0.02, c * 2 + 1.98), clamp(p.z, r * 2 + 0.02, r * 2 + 1.98)) - y > 0.6) this.push(p, rad * 0.6, c * 2, r * 2, c * 2 + 2, r * 2 + 2);
        if (c >= 0 && r >= 0 && c < this.W && r < this.H) for (const b of this.bucket[r * this.W + c]) if (b.on && b.y1 > y + 0.35 && b.y0 < y + 1.6) this.push(p, rad, b.x0, b.z0, b.x1, b.z1);
      }
    }
  }
  // há parede ou caixa ao alcance do corpo?
  aperto(x, z, r, y) {
    for (let j = Math.floor((z - r) / 2); j <= Math.floor((z + r) / 2); j++) for (let i = Math.floor((x - r) / 2); i <= Math.floor((x + r) / 2); i++) { const gx = x - clamp(x, i * 2, i * 2 + 2), gz = z - clamp(z, j * 2, j * 2 + 2); if (gx * gx + gz * gz > r * r) continue; if (this.cellWall(i, j)) return true; if (i >= 0 && j >= 0 && i < this.W && j < this.H) for (const b of this.bucket[j * this.W + i]) if (b.on && b.y1 > y + 0.15 && b.y0 < y + 2 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; }
    return false;
  }
  // o ponto p de um corpo em (x, z) está dentro de algo? devolve em n o vetor que o tira, pelo lado em que o corpo está
  dentro(x, z, p, y, n) {
    const i = Math.floor(p.x / 2), j = Math.floor(p.z / 2), w = this.cellWall(i, j); let ok = false; n.set(0, 0, 0);
    if (w && !this.cellWall(Math.floor(x / 2), Math.floor(z / 2)) && (w === 3 || p.y < this.wallTop(i, j))) { ok = this.sai(x, z, p, i * 2, j * 2, i * 2 + 2, j * 2 + 2, n, (a, b) => this.cellWall(i + a, j + b)); }
    else if (!w) for (const b of this.nearBoxes(p.x, p.z)) if (b.on && b.y1 > y + 0.15 && p.y < b.y1 - 0.01 && p.y > b.y0 && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && !(x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) { if (this.sai(x, z, p, b.x0, b.z0, b.x1, b.z1, n)) { ok = true; break; } }
    return ok;
  }
  sai(x, z, p, x0, z0, x1, z1, n, tapa) {
    let best = 1e9; for (let k = 0; k < 4; k++) { const a = k === 0 ? -1 : k === 1 ? 1 : 0, b = k === 2 ? -1 : k === 3 ? 1 : 0, lado = a < 0 ? x < x0 : a > 0 ? x > x1 : b < 0 ? z < z0 : z > z1; if (!lado || tapa && tapa(a, b)) continue; const d = (a < 0 ? p.x - x0 : a > 0 ? x1 - p.x : b < 0 ? p.z - z0 : z1 - p.z) + 0.012; if (d < best) { best = d; n.set(a * d, 0, b * d); } } return best < 1e9;
  }
  // rede de segurança: se algo empurrar um corpo para dentro de uma parede, volta ao último ponto válido
  keep(o) { const p = o.pos; if (this.cellWall(Math.floor(p.x / 2), Math.floor(p.z / 2))) { if (o.okx !== undefined) { p.x = o.okx; p.z = o.okz; } } else { o.okx = p.x; o.okz = p.z; } }
  push(p, rad, x0, z0, x1, z1) {
    const nx = clamp(p.x, x0, x1), nz = clamp(p.z, z0, z1), dx = p.x - nx, dz = p.z - nz, d = dx * dx + dz * dz; if (d >= rad * rad) return;
    if (d > 1e-9) { const l = Math.sqrt(d); p.x = nx + dx / l * rad; p.z = nz + dz / l * rad; } else { const a = p.x - x0, b = x1 - p.x, c = p.z - z0, e = z1 - p.z, m = Math.min(a, b, c, e); if (m === a) p.x = x0 - rad; else if (m === b) p.x = x1 + rad; else if (m === c) p.z = z0 - rad; else p.z = z1 + rad; }
  }
  // distância livre ao longo de um raio (câmera e tiros)
  ray(o, d, max, step = 0.15, gate = true) {
    for (let t = step; t < max; t += step) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, c = Math.floor(x / 2), r = Math.floor(z / 2), w = this.cellWall(c, r);
      if (w === 3) { if (!this.def.open) return t - step; } else if (w && y < this.wallTop(c, r)) return t - step;
      if (!w) { if (y < this.h(x, z) + 0.05) return t - step; if (this.def.ceil && y > (typeof this.def.ceil === 'function' ? this.def.ceil(x, z) : this.def.ceil) - 0.1) return t - step; }
      for (const b of this.nearBoxes(x, z)) if (b.on && !b.see && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return t - step;
    } return max;
  }
  sees(ax, ay, az, bx, by, bz) { const d = new V3(bx - ax, by - ay, bz - az), l = d.length(); if (l < 0.5) return true; d.divideScalar(l); return this.ray({ x: ax, y: ay, z: az }, d, l, 0.4) >= l - 0.5; }
  // ---------- navegação ----------
  navBuild() {
    const nx = this.nx = this.W * 2, nz = this.nz = this.H * 2, N = this.nav = new Uint8Array(nx * nz), hh = this.navH = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = i + 0.5, z = j + 0.5, k = j * nx + i; if (this.cellWall(i >> 1, j >> 1)) { N[k] = 1; continue; } const y = hh[k] = this.h(x, z), m = 0.32; for (const b of this.nearBoxes(x, z)) if (b.on && b.nav && !b.gate && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && b.y1 > y + 0.35 && b.y0 < y + 1.6) { N[k] = 1; break; } }
    this.fields.clear();
  }
  free(x, z) { const i = Math.floor(x), j = Math.floor(z); return i >= 0 && j >= 0 && i < this.nx && j < this.nz && !this.nav[j * this.nx + i]; }
  nearest(x, z, R = 6) { if (this.free(x, z)) return { x, z }; for (let r = 1; r < R; r++) for (let a = 0; a < 16; a++) { const X = x + Math.cos(a / 16 * TAU) * r, Z = z + Math.sin(a / 16 * TAU) * r; if (this.free(X, Z)) return { x: Math.floor(X) + 0.5, z: Math.floor(Z) + 0.5 }; } return { x, z }; }
  field(x, z) { // distâncias em passos até o ponto (BFS), guardadas em cache por célula
    const p = this.nearest(x, z), i = Math.floor(p.x), j = Math.floor(p.z), key = j * this.nx + i; let f = this.fields.get(key); if (f) return f;
    const nx = this.nx, N = this.nav, hh = this.navH; f = new Int16Array(nx * this.nz).fill(-1); const q = new Int32Array(nx * this.nz); let a = 0, b = 0; q[b++] = key; f[key] = 0;
    while (a < b) { const k = q[a++], d = f[k] + 1; for (const o of [1, -1, nx, -nx]) { const n = k + o; if (n < 0 || n >= f.length || f[n] >= 0 || N[n] || hh[k] - hh[n] > 0.5 || hh[n] - hh[k] > 1.5) continue; f[n] = d; q[b++] = n; } }
    if (this.fields.size > 14) this.fields.delete(this.fields.keys().next().value); this.fields.set(key, f); return f;
  }
  step(f, x, z) { // direção do próximo passo descendo o campo
    const nx = this.nx, i = Math.floor(x), j = Math.floor(z), k = j * nx + i; let best = f[k] < 0 ? 1e9 : f[k], bi = 0, bj = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, K = (j + dj) * nx + I; if (I < 0 || I >= nx || K < 0 || K >= f.length || f[K] < 0 || f[K] >= best || this.navH[K] - this.navH[k] > 0.5) continue; if (di && dj && (this.nav[j * nx + I] || this.nav[(j + dj) * nx + i])) continue; best = f[K]; bi = di; bj = dj; }
    if (!bi && !bj) return null; const X = i + bi + 0.5 - x, Z = j + bj + 0.5 - z, l = Math.hypot(X, Z) || 1; return { x: X / l, z: Z / l, d: best };
  }
  dispose() { for (const m of this.inst || []) m.dispose(); this.scene.traverse((o) => { if (o.geometry && !o.geometry.userData.fica && !Object.values(charGeoCache).includes(o.geometry)) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.isSprite) o.material.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }
}

// ---------- objetos de cena (letras minúsculas dos mapas) ----------
const CARC = ['#7a2f2a', '#2f4a63', '#8c8c86', '#d0cdc4', '#35383c', '#8a6b32', '#3f5a48'];
function car(L, x, z, ry, c, o = {}) {
  const p = L.part(x, z, ry), C = col(c || CARC[L.rng() * CARC.length | 0]), g = 'gloss', van = o.van, glass = '#141a20';
  const lona = !van && !o.ghost && hash2(x + 1, z) < 0.1; if (!L.obj(van ? 'furgao' : lona ? 'carro' : 'seda', x, z, ry, lona ? { c: '#b9b6ae' } : { c: '#' + new THREE.Color(...C).getHexString() })) {
  p(g, 0, 0.32, 0, 1.78, 0.42, 4.2, C, { bottom: 1 }); p(g, 0, 0.72, 0.05, 1.74, van ? 0.3 : 0.2, 4.05, mulc(C, 1.08), { top: 0.95 });
  if (van) { p(g, 0, 1.0, -0.35, 1.76, 1.25, 3.4, C, { top: 0.95 }); p(g, 0, 1.32, 1.38, 1.5, 0.62, 0.1, glass, { rx: -0.2, ao: 1 }); }
  else { p(g, 0, 0.9, -0.2, 1.62, 0.56, 2.25, glass, { top: 0.78, ao: 1 }); p(g, 0, 1.44, -0.2, 1.3, 0.06, 1.75, C); for (const s of [1, -1]) p(g, s * 0.76, 0.9, -0.2, 0.05, 0.54, 0.09, C, {}); }
  for (const a of [1, -1]) for (const b of [1, -1]) { const X = a * 0.82, Z = b * 1.32, cs = Math.cos(ry), sn = Math.sin(ry); L.cyl('plain', x + X * cs + Z * sn, L.h(x, z) + 0.33, z - X * sn + Z * cs, 0.33, 0.24, '#17171a', { lie: 1, rz: Math.PI / 2, ry }); L.cyl('gloss', x + X * 1.02 * cs + Z * sn, L.h(x, z) + 0.33, z - X * 1.02 * sn + Z * cs, 0.17, 0.25, '#8f9296', { lie: 1, rz: Math.PI / 2, ry, seg: 8 }); }
  for (const s of [1, -1]) { p('plain', s * 0.65, 0.62, 2.1, 0.32, 0.14, 0.04, '#d9d6c8', { ao: 1 }); p('plain', s * 0.65, 0.65, -2.1, 0.34, 0.12, 0.04, '#7a1512', { ao: 1 }); }
  p('plain', 0, 0.3, 2.1, 1.7, 0.16, 0.12, '#26272a'); p('plain', 0, 0.3, -2.1, 1.7, 0.16, 0.12, '#26272a'); }
  if (o.amb) { p('plain', 0.886, 1.1, -0.55, 0.012, 0.2, 2.8, '#d1452c', { ao: 1 }); p('plain', -0.886, 1.1, -0.55, 0.012, 0.2, 2.8, '#d1452c', { ao: 1 }); for (const s of [1, -1]) { p('plain', s * 0.9, 1.5, -0.6, 0.02, 0.5, 0.16, '#d1452c', { ao: 1 }); p('plain', s * 0.9, 1.67, -0.6, 0.02, 0.16, 0.5, '#d1452c', { ao: 1 }); } p('plain', 0, 2.25, 0.9, 1.2, 0.14, 0.3, '#26272a'); p('glow', -0.35, 2.3, 0.9, 0.42, 0.13, 0.26, '#ff3a26', { ao: 1 }); p('glow', 0.35, 2.3, 0.9, 0.42, 0.13, 0.26, '#3a6cff', { ao: 1 }); }
  const cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)); if (!o.ghost) L.solid(x, z, 1.85 * cs + 4.2 * sn, 1.85 * sn + 4.2 * cs, van ? 2.3 : 1.45);
}
function streetLamp(L, x, z, on = true, c = '#ffb765') { const y = L.h(x, z), h = hash2(x + 9, z); if (L.def.outdoor && h < 0.55 && L.obj(h < 0.2 ? 'quadro' : 'lixeira', x + 0.02, z - 0.45, h < 0.2 ? Math.PI : h * 9)) { L.solid(x, z - 0.45, h < 0.2 ? 0.95 : 0.6, 0.55, 1); if (h > 0.2) L.obj('saco', x + 0.5, z - 0.4, h * 20, { s: 0.95 }); if (h > 0.35) L.obj('saco', x - 0.45, z - 0.5, h * 31, { s: 0.8 }); } L.cyl('metal', x, y, z, 0.09, 5, '#55585c', { r2: 0.06, seg: 8 }); L.g('metal').box(x, y + 4.95, z + 0.6, 0.08, 0.08, 1.4, col('#55585c')); L.g(on ? 'glow' : 'plain').box(x, y + 4.86, z + 1.25, 0.24, 0.07, 0.5, col(on ? c : '#777'), { bottom: 1, ao: 1 }); L.solid(x, z, 0.24, 0.24, 5); if (on) L.lamp(x, y + 4.6, z + 1.25, c, 34, 15, { halo: 2.4, flick: hash2(x, z) > 0.7 ? 0.12 : 0 }); }
function body(L, x, z, ry) { const c = new Char({ ...ZL.recent[(x + z) % 4 | 0], infected: 0, jaw: 0, blood: 1 }); c.stance = 'dead'; c.set(x, L.h(x, z), z, ry || L.rng() * 6); c.snap(); L.scene.add(c.mesh); (L.corpos = L.corpos || []).push(c); return c; }
function fireBarrel(L, x, z) { const y = L.h(x, z); if (!L.obj('barril', x, z, hash2(x, z) * 6, { s: 1.06, c: '#8a7a70' })) L.cyl('metal', x, y, z, 0.32, 0.9, '#6b4a36', { seg: 12 }); L.solid(x, z, 0.6, 0.6, 0.9); L.lamp(x, y + 1.3, z, '#ff8a3c', 26, 11, { fire: 1, halo: 1.5 }); L.fires = L.fires || []; L.fires.push({ x, y: y + 0.95, z, s: 0.5 }); }
const ceilY = (L, x, z) => typeof L.def.ceil === 'function' ? L.def.ceil(x, z) : (L.def.ceil || 4);
const PROPS = {
  c: (L, x, z) => car(L, x, z, Math.PI / 2 + (L.rng() - 0.5) * 0.5 + (L.rng() < 0.5 ? Math.PI : 0)), v: (L, x, z) => car(L, x, z, (L.rng() - 0.5) * 0.4 + (L.rng() < 0.5 ? Math.PI : 0)),
  l: (L, x, z) => streetLamp(L, x, z, hash2(x, z + 2) > 0.3, L.def.lampCol), o: fireBarrel,
  t: (L, x, z) => { const p = L.part(x, z); p('gloss', 0, 0, 0, 0.5, 1.05, 1.5, '#8d9296'); p('glow', 0, 1.05, 0.4, 0.2, 0.03, 0.2, '#e0452f', { ao: 1 }); p('gloss', 0.7, 0.8, 0, 0.9, 0.05, 0.05, '#c0c4c8'); L.solid(x, z, 0.6, 1.5, 1.1); },
  b: (L, x, z) => { if (L.obj('banco', x, z, 0, { c: '#c9b8a8', s: [1, 0.8, 1] })) { if (hash2(x + 3, z) < 0.4) L.obj('mala', x + 0.45, z + 0.02, 0.25, { y: 0.525, s: 0.8 }); L.solid(x, z, 1.7, 0.55, 0.6); return; } const p = L.part(x, z); p('wood', 0, 0.42, 0, 1.7, 0.07, 0.5, '#9a7a56', { bottom: 1 }); p('wood', 0, 0.62, -0.25, 1.7, 0.4, 0.06, '#9a7a56'); for (const s of [1, -1]) p('metal', s * 0.7, 0, 0, 0.07, 0.42, 0.46, '#3a3c40'); L.solid(x, z, 1.7, 0.55, 0.6); },
  p: (L, x, z) => { const top = ceilY(L, x, z), y = L.h(x, z); L.g(L.def.pillarMat || 'tile').box(x, y, z, 0.9, top - y, 0.9, col(L.def.pillarCol || '#9fb0ac'), {}); L.g('plain').box(x, y + 1.6, z, 0.94, 0.34, 0.94, col(L.def.accent || '#b7472f'), { ao: 1 }); L.solid(x, z, 0.92, 0.92, 9); },
  k: (L, x, z) => { const a0 = (hash2(x, z) - 0.5) * 0.2; if (L.obj('caixa2', x, z - 0.34, a0, { s: 1.15 })) { L.obj('caixa2', x, z + 0.34, -a0 / 2 + Math.PI, { s: 1.15 }); L.obj('caixa2', x + 0.34, z, Math.PI / 2 + a0, { s: 1.12, y: 0.53 }); L.obj('caixa1', x - 0.32, z - 0.25, Math.PI / 2 - a0, { s: 1.05, y: 0.53 }); L.obj('papelao', x - 0.34, z + 0.5, 0.4, { y: 0.53 }); L.obj('caixa1', x + 0.2, z - 0.1, 0.35, { s: 1.15, y: 1.04 }); L.obj('papelao', x + 0.32, z + 0.4, -0.3, { y: 1.04, s: 1.2 }); L.solid(x, z, 1.5, 1.5, 1.6); return; } const p = L.part(x, z, (L.rng() - 0.5) * 0.3); p('wood', 0, 0, 0, 1.3, 1.1, 1.3, '#a98a5e'); p('wood', 0.02, 1.1, 0.05, 0.95, 0.8, 0.95, '#94744c', { ry: 0.3 }); L.solid(x, z, 1.5, 1.5, 1.9); },
  j: (L, x, z) => { if (L.obj('barreira', x, z, (hash2(x, z) - 0.5) * 0.2)) { L.solid(x, z, 1.95, 0.75, 1); return; } const p = L.part(x, z, (L.rng() - 0.5) * 0.2); p('concrete', 0, 0, 0, 1.9, 0.5, 0.7, '#a8a49c'); p('concrete', 0, 0.4, 0, 1.9, 0.6, 0.34, '#a8a49c'); p('hazard', 0, 0.62, 0.175, 1.9, 0.2, 0.02, '#ffffff', { ao: 1 }); L.solid(x, z, 1.95, 0.75, 1); },
  y: (L, x, z) => { const p = L.part(x, z); p('concrete', 0, 0, 0, 2, 1.1, 0.8, '#8f8d80'); p('concrete', 0, 1.1, 0, 2, 0.35, 0.6, '#7d7a60'); L.solid(x, z, 2, 0.9, 1.6); },
  w: (L, x, z) => { const y = L.h(x, z), r = L.rng, ln = 5 + r() * 2, a = (r() - 0.5) * 0.12; for (let i = 0; i < 7; i++) L.cyl('wood', x + a * i * i * 0.18, y + i * ln / 7, z, 0.17 - i * 0.012, ln / 7 + 0.05, '#7d6a50', { r2: 0.14 - i * 0.012, seg: 8 }); const tx = x + a * 9; for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + r(); for (let s = 0; s < 4; s++) L.g('plain').box(tx + Math.cos(an) * (0.4 + s * 0.62), y + ln - 0.02 + [0.12, 0.22, 0, -0.5][s], z + Math.sin(an) * (0.4 + s * 0.62), 0.72, 0.03, 0.42 - s * 0.08, mulc(col('#4c6b38'), 0.7 + r() * 0.5), { ry: -an, bottom: 1, ao: 1 }); } L.solid(x, z, 0.36, 0.36, 5); },
  g: (L, x, z) => { if (hash2(x, z + 5) < 0.35 && L.obj('rodas', x, z, hash2(z, x) * 6, {})) { L.solid(x, z, 0.8, 0.9, 0.9); return; } const a = (L.rng() - 0.5) * 0.7, p = L.part(x, z, a); p('gloss', 0, 0.62, 0, 0.72, 0.07, 1.95, '#a8adb0', { bottom: 1 }); p('plain', 0, 0.69, 0, 0.66, 0.1, 1.85, '#b9c4bd'); p('plain', 0, 0.79, 0.68, 0.5, 0.09, 0.36, '#dedcd2'); if (L.rng() < 0.5) p('plain', 0.05, 0.795, -0.2, 0.42, 0.012, 0.6, '#5a1518', { ao: 1 }); for (const s of [1, -1]) for (const q of [1, -1]) p('metal', s * 0.28, 0.06, q * 0.75, 0.04, 0.57, 0.04, '#777c80'); L.solid(x, z, 1, 1.95, 0.85); },
  h: (L, x, z) => { const p = L.part(x, z); p('gloss', 0, 0.25, 0, 0.98, 0.25, 2, '#9fa6a6', { bottom: 1 }); p('plain', 0, 0.5, 0, 0.92, 0.16, 1.9, '#c6cfc8'); p('plain', 0, 0.62, -0.15, 0.96, 0.07, 1.3, '#6d9a94'); p('plain', 0, 0.64, 0.72, 0.6, 0.12, 0.34, '#e4e1d6'); p('gloss', 0, 0.3, 1, 1, 0.75, 0.06, '#c4c6c0'); p('gloss', 0, 0.3, -1, 1, 0.5, 0.06, '#c4c6c0'); p('metal', 0.72, 0, 0.7, 0.04, 1.9, 0.04, '#9a9da0'); p('glass', 0.72, 1.55, 0.7, 0.14, 0.26, 0.08, '#ffffff'); L.solid(x, z, 1.1, 2.05, 0.8); },
  d: (L, x, z) => { const Y = L.def.deskYaw || 0, C = Math.cos(Y), S = Math.sin(Y), em = (a, b) => [x + a * C + b * S, z - a * S + b * C]; if (L.obj('mesa', x, z, Y, { s: 0.93 })) { L.obj('tv', ...em(0.35, 0), Y + 0.15, { y: 0.735, s: 0.85 }); if (hash2(x, z) < 0.5) L.obj('papelao', ...em(-0.5, 0.05), Y + 0.5, { y: 0.735, s: 0.7 }); const cd = em(0.1, -0.62); if (L.free0(...cd)) { L.obj('cadeira', ...cd, Y + 0.3); L.solid(...cd, 0.5, 0.5, 0.9); } L.solid(x, z, 1.85, 0.9, 0.95); return; } const p = L.part(x, z, L.def.deskYaw || 0); p('wood', 0, 0.72, 0, 1.8, 0.06, 0.85, '#8d745a', { bottom: 1 }); p('metal', -0.6, 0, 0, 0.45, 0.72, 0.75, '#6e7478'); p('metal', 0.85, 0, 0, 0.06, 0.72, 0.75, '#6e7478'); p('plain', 0.15, 0.78, 0.1, 0.5, 0.34, 0.05, '#1d2126'); p('plain', -0.5, 0.78, 0, 0.3, 0.05, 0.24, '#d8d3c4'); L.solid(x, z, 1.85, 0.9, 0.95); },
  m: (L, x, z) => { const p = L.part(x, z); if (!L.obj('mesa', x, z, 0, { s: [0.95, 0.985, 0.95] })) p('metal', 0, 0, 0, 1.9, 0.78, 0.9, '#4b525a'); p('plain', 0, 0.78, 0.05, 1.8, 0.05, 0.7, '#22262b'); for (let i = -1; i < 2; i++) { p('plain', i * 0.58, 0.95, -0.25, 0.52, 0.38, 0.06, '#15181c'); p(L.def.dark ? 'plain' : 'glow', i * 0.58, 0.985, -0.215, 0.46, 0.31, 0.01, L.def.dark ? '#20262c' : ['#2d6f78', '#386a4a', '#7a3a30'][(i + 1 + x) % 3 | 0], { ao: 0.7 }); } L.solid(x, z, 1.95, 0.95, 1.2); },
  f: (L, x, z) => { if (L.obj('estante', x - 0.47, z)) { L.obj('estante', x + 0.47, z, Math.PI); const y = [0.435, 0.925, 1.415], N = [['papelao', 0.9], ['papelao', 1.1], ['caixa1', 0.7], ['pecas', 1], ['municao', 1.2], ['kit', 0.9], ['mala', 0.7]]; for (let i = 0; i < 12; i++) { const h = hash2(x * 3 + i, z + i * 7), k = N[h * 7 | 0]; if (hash2(i, x + z) < 0.28) continue; L.obj(k[0], x - 0.68 + (i % 4) * 0.46, z, (h * 13 % 1 - 0.5) * 0.5 + (k[0] === 'caixa1' || k[0] === 'mala' || k[0] === 'kit' ? Math.PI / 2 : 0), { s: k[1] * 0.9, y: y[i / 4 | 0] }); } L.solid(x, z, 1.9, 0.62, 2.1); return; } const p = L.part(x, z), r = L.rng; for (let i = 0; i < 4; i++) p('metal', 0, 0.1 + i * 0.6, 0, 1.8, 0.05, 0.55, '#6d7378', { bottom: 1 }); for (const s of [1, -1]) p('metal', s * 0.9, 0, 0, 0.05, 2.1, 0.55, '#5a6064'); for (let i = 0; i < 9; i++) p('plain', -0.7 + (i % 3) * 0.62 + r() * 0.12, 0.15 + (i / 3 | 0) * 0.6, 0, 0.3 + r() * 0.2, 0.2 + r() * 0.24, 0.34, ['#9b7b4c', '#4b6470', '#8c3f34', '#b7b19f'][r() * 4 | 0]); L.solid(x, z, 1.9, 0.62, 2.1); },
  n: (L, x, z) => { const p = L.part(x, z); for (let i = -1; i < 2; i++) { p('metal', i * 0.6, 0, 0, 0.56, 1.95, 0.55, '#6f8791'); p('plain', i * 0.6, 1.5, 0.28, 0.3, 0.14, 0.01, '#2a3034', { ao: 1 }); } L.solid(x, z, 1.85, 0.6, 1.95); },
  q: (L, x, z) => { const p = L.part(x, z); p('gloss', 0, 0, 0, 1.7, 2.2, 1.0, '#23282e'); for (let i = 0; i < 8; i++) for (let s = 0; s < 5; s++) p('glow', -0.6 + s * 0.3, 0.3 + i * 0.23, 0.505, 0.09, 0.03, 0.01, L.rng() < 0.75 ? '#35c5b4' : '#f0503a', { ao: 1 }); L.solid(x, z, 1.75, 1.05, 2.2); },
  z: (L, x, z) => { const y = L.h(x, z), r = L.rng; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 1.1, s = 0.25 + r() * 0.5; L.g('flesh').add(new THREE.SphereGeometry(1, 10, 7), mulc([1, 1, 1], 0.6 + r() * 0.5), new THREE.Matrix4().compose(new V3(x + Math.cos(a) * d, y + s * 0.25, z + Math.sin(a) * d), new THREE.Quaternion(), new V3(s * 1.3, s * 0.8, s * 1.3))); } L.lamp(x, y + 0.9, z, '#ff6a5c', 5, 6, { halo: 1.4, fire: 1 }); L.solid(x, z, 1.4, 1.4, 0.8); },
  x: (L, x, z) => { const r = L.rng, y = L.h(x, z); if (L.def.outdoor && hash2(x, z) < 0.6) L.obj('pneu', x + 0.5, z - 0.4, 1, { rx: -Math.PI / 2 + 0.12, y: 0.2 }); for (let i = 0; i < 9; i++) L.g('concrete').box(x + (r() - 0.5) * 1.9, y - 0.05, z + (r() - 0.5) * 1.9, 0.2 + r() * 0.7, 0.1 + r() * 0.35, 0.2 + r() * 0.6, mulc(col('#8e8a82'), 0.6 + r() * 0.5), { ry: r() * 3, uv: 3, rx: (r() - 0.5) * 0.5 }); },
  s: (L, x, z) => body(L, x, z),
  L: (L, x, z) => { const y = ceilY(L, x, z), c = L.def.lampCol || '#dfeeff'; L.g('glow').box(x, y - 0.1, z, 1.5, 0.07, 0.28, col(c), { bottom: 1, ao: 1 }); L.g('metal').box(x, y - 0.04, z, 1.6, 0.05, 0.4, col('#777')); L.lamp(x, y - 0.4, z, c, L.def.lampI || 20, 12, { halo: 1.4, flick: hash2(x, z) > 0.55 ? 0.2 : 0 }); },
  r: (L, x, z) => { const y = ceilY(L, x, z); L.g('glow').box(x, y - 0.16, z, 0.24, 0.14, 0.24, col('#ff3a22'), { bottom: 1, ao: 1 }); L.lamp(x, y - 0.5, z, '#ff3a22', 16, 11, { halo: 1.6, spin: 5 }); },
  i: (L, x, z) => { const y = L.h(x, z); L.cyl('metal', x, y, z, 0.02, 1.9, '#a7abae', { seg: 6 }); L.g('glass').box(x + 0.1, y + 1.5, z, 0.14, 0.26, 0.07, [1, 1, 1]); L.cyl('metal', x, y, z, 0.25, 0.05, '#777', { seg: 8 }); },
};
