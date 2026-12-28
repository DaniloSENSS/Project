'use strict';
// Carros do cenário: carroceria em curvas (sedã e furgão), com vidro, faróis, rodas, frestas das portas e ferrugem feitas no material.
const Carro = {
  // claro: vidro por onde se vê o motorista (cena final)
  mat(claro) {
    const nm = claro ? 'mc' : 'm'; if (this[nm]) return this[nm]; const m = this[nm] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 }); if (claro) { m.transparent = true; m.side = THREE.DoubleSide; m.forceSinglePass = true; }
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tipo; varying vec3 vC; varying vec2 vT; varying vec3 vNo;').replace('#include <color_vertex>', '#include <color_vertex>\nvC = position; vT = tipo; vNo = normal; vColor.xyz = color; \n#ifdef USE_INSTANCING_COLOR\nif (tipo.x < .5) vColor.xyz = color * instanceColor.xyz;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vC; varying vec2 vT; varying vec3 vNo;
float hc(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nc(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hc(i), hc(i + vec3(1,0,0)), f.x), mix(hc(i + vec3(0,1,0)), hc(i + vec3(1,1,0)), f.x), f.y), mix(mix(hc(i + vec3(0,0,1)), hc(i + vec3(1,0,1)), f.x), mix(hc(i + vec3(0,1,1)), hc(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fr(float d, float w) { return 1. - smoothstep(w * .5, w * 1.3, abs(d)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float cR = roughness, cM = metalness; vec3 cp = vC; cp.x = abs(cp.x);
float n1 = nc(vC * 2.3 + 7.), n2 = nc(vC * 9.), n3 = nc(vC * 38.); float suj = smoothstep(.75, .1, vC.y + n1 * .3) * .75 + smoothstep(.45, .9, n1) * .3;
if (vT.x < .5) { // pintura
  float furg = vT.y, lado = step(.5, abs(vNo.x)), topo = furg > .5 ? 1.95 : 1.36;
  float por = furg > .5 ? max(fr(vC.z - 1.02, .009), max(fr(vC.z - .22, .009), fr(vC.z + 1.05, .009))) : max(fr(vC.z - .86, .009), max(fr(vC.z + .3, .009), fr(vC.z + 1.22 + (vC.y - .9) * .5, .009)));
  float f = por * step(.3, vC.y) * step(vC.y, topo) * lado; f = max(f, fr(vC.y - .3, .008) * lado * step(abs(vC.z), 1.0));
  if (furg < .5) f = max(f, step(.7, vNo.y) * max(fr(vC.z - 1.02, .01), max(fr(vC.z + 1.62, .01), fr(cp.x - .68, .008) * step(1.02, abs(vC.z)))));
  float fer = smoothstep(.72, .84, n1 * .52 + n2 * .35 + n3 * .22 + suj * .12 - .02) * (furg > .5 ? .12 : 1.); diffuseColor.rgb *= 1. - .35 * lado * fr(vC.y - (furg > .5 ? .74 : .72) - vC.z * .01, .02) * step(abs(vC.z), 1.9); float ris = smoothstep(.8, .86, nc(vec3(vC.z * 3., vC.y * 90., vC.x * 3.))) * lado * .35;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .72 + .06, ris); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.13, .055, .025), vec3(.26, .11, .045), n3), fer); cR = mix(cR, .92, fer);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), f * .92); cR = mix(cR, .95, f);
} else if (vT.x < 1.5) { cR = .1 + suj * .5 + n2 * .12; cM = .0; suj *= .7; }
else if (vT.x < 2.5) { cR = .85; }
else { cR = .28 + n3 * .2; cM = .55; }
float po = clamp(suj + step(.6, vNo.y) * (.18 + .3 * n1), 0., .8) * (.55 + .45 * n2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .145, .115) * (.6 + .5 * n3), po * .7); cR = mix(cR, .95, po * .75);${claro ? ' if (vT.x > .5 && vT.x < 1.5 && vC.y > 1.1) diffuseColor.a = .3; if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.012); cR = 1.; }' : ''}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cM;');
    };
    m.customProgramCacheKey = () => claro ? 'carroc' : 'carro'; return m;
  },
  // tipo: 0 pintura, 1 vidro e lanterna, 2 borracha e plástico, 3 metal
  geo(furg) {
    const P = [], N = [], C = [], T = [], junta = (g, c, t, M) => { g = g.index ? g.toNonIndexed() : g; if (M) g.applyMatrix4(M); const p = g.attributes.position.array, n = g.attributes.normal.array, k = col(c); for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(k[0], k[1], k[2]); T.push(t, furg ? 1 : 0); } };
    const li = (a, z) => { for (let i = 1; i < a.length; i++) if (z >= a[i][0]) { const [z0, v0] = a[i - 1], [z1, v1] = a[i]; let k = (z - z1) / (z0 - z1 || 1); if (a[i][2]) k = Math.sqrt(1 - (1 - k) * (1 - k)); if (a[i][3]) k = 1 - Math.sqrt(1 - k * k); return v1 + (v0 - v1) * clamp(k); } return a[a.length - 1][1]; };
    const F = furg ? { W: [[2.1, 0.7], [2.0, 0.8], [1.7, 0.87], [-1.95, 0.875], [-2.08, 0.84]], B: [[2.1, 0.86], [2.0, 0.98], [1.62, 1.1], [1.4, 1.16], [-2.1, 1.16]], R: [[1.42, 1.16], [0.86, 2.02], [0.66, 2.17], [0.2, 2.25], [-1.9, 2.25], [-2.0, 2.2], [-2.08, 2.1]], tr: 0.8, zw: [1.32, -1.32], pil: [[0.95, 0.27]], z: [2.1, 2.07, 2.0, 1.88, 1.42, 1.3, 1.1, 0.95, 0.86, 0.66, 0.4, 0.27, 0.2, 0, -0.3, -0.7, -1.9, -2.0, -2.05, -2.08], par: [1.42, 0.86] }
      : { W: [[2.1, 0.62], [2.05, 0.72], [1.9, 0.8], [1.5, 0.85], [0.5, 0.87], [-1.2, 0.87], [-1.8, 0.83], [-2.0, 0.76], [-2.08, 0.66]], B: [[2.1, 0.62], [2.05, 0.7], [1.9, 0.76], [1.5, 0.83], [0.98, 0.91], [0, 0.93], [-1.55, 0.97], [-1.95, 0.95], [-2.05, 0.88], [-2.08, 0.8]], R: [[0.98, 0.91], [0.6, 1.19], [0.28, 1.38], [0, 1.43], [-0.6, 1.43], [-0.95, 1.38], [-1.3, 1.2], [-1.62, 0.97]], tr: 0.56, zw: [1.32, -1.28], pil: [[0.62, -0.26], [-0.36, -1.12]], z: [2.1, 2.08, 2.05, 1.98, 1.9, 0.98, 0.8, 0.62, 0.45, 0.28, 0.1, 0, -0.26, -0.36, -0.6, -0.8, -0.95, -1.12, -1.3, -1.48, -1.62, -1.9, -1.98, -2.03, -2.08], par: [0.98, 0.28], tras: [-1.0, -1.62] };
    const RA = 0.39, yw = 0.33, Z = [...F.z]; for (const w of F.zw) for (let i = 0; i <= 10; i++) Z.push(w + RA * Math.cos(i / 10 * Math.PI)); Z.sort((a, b) => b - a); const zs = Z.filter((z, i) => !i || Z[i - 1] - z > 0.012);
    const zR = F.R[0][0], zr = F.R[F.R.length - 1][0], sec = zs.map((z) => {
      const w = li(F.W, z), b = li(F.B, z), r = z <= zR && z >= zr ? Math.max(b, li(F.R, z)) : b, alt = r - b, k = clamp(alt / (furg ? 1.05 : 0.46)), dz = Math.min(...F.zw.map((q) => Math.abs(z - q))), arco = dz < RA ? yw + Math.sqrt(RA * RA - dz * dz) : 0, fim = Math.min(1, (2.12 - Math.abs(z)) / 0.14), yb = (0.36 - 0.14 * Math.sqrt(clamp(fim))), y0 = Math.max(yb, arco), y1 = Math.max(yb + 0.1, arco + 0.012), y2 = Math.max(Math.min(0.58, b - 0.12), arco + 0.05), y3 = Math.max(b - 0.05, y2 + 0.01), wr = lerp(w * 0.8, F.tr, k), ws = w * (furg ? 0.985 : 0.95);
      return [[w * 0.95, y0], [w * 0.99, y1], [w, y2], [w * 0.99, y3], [ws, b + 0.0], [lerp(ws, wr, k ? 0.12 : 0.3), lerp(b + 0.012, b + 0.05, k)], [lerp(ws, wr, k ? 0.86 : 0.55), lerp(b + 0.018, r - 0.09 * k - 0.01, k)], [lerp(ws, wr, 1) - 0.02, lerp(b + 0.022, r - 0.035, k)], [wr * 0.84, lerp(b + 0.028, r, k)], [wr * 0.45, lerp(b + 0.04, r + 0.025, k)], [0, lerp(b + 0.045, r + 0.035, k)]].map(([x, y]) => [x, y, z]);
    });
    const V = [], I = [[], []], nl = sec[0].length, vi = (i, j, s) => (i * nl + j) * 2 + s; sec.forEach((s) => s.forEach(([x, y, z]) => { V.push(x, y, z, -x, y, z); }));
    for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < nl - 1; j++) { const zm = (zs[i] + zs[i + 1]) / 2, jan = j === 5 && F.pil.some(([a, b]) => zm < a && zm > b), pb = j >= 8 || j === 7, tb = pb && (zm < F.par[0] - 0.02 && zm > F.par[1] || F.tras && zm < F.tras[0] && zm > F.tras[1]), q = I[jan || tb ? 1 : 0]; for (const s of [0, 1]) { const a = vi(i, j, s), b = vi(i + 1, j, s), c = vi(i + 1, j + 1, s), d = vi(i, j + 1, s); s ? q.push(a, c, b, a, d, c) : q.push(a, b, c, a, c, d); } }
    for (const [i, s] of [[0, 0], [sec.length - 1, 1]]) for (let j = 0; j < nl - 1; j++) { const a = vi(i, j, 0), b = vi(i, j + 1, 0), c = vi(i, j + 1, 1), d = vi(i, j, 1); s ? I[0].push(a, d, c, a, c, b) : I[0].push(a, b, c, a, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex([...I[0], ...I[1]]); g.computeVertexNormals();
    for (const k of [0, 1]) { const h = g.clone(); h.setIndex(I[k]); junta(h, k ? '#0b0f13' : '#ffffff', k); }
    const cx = (x, y, z, w, h, d, c, t) => junta(new THREE.BoxGeometry(w, h, d), c, t, MX(x, y, z)), bo = (x, y, z, a, b, c, k, t, ry = 0) => junta(new THREE.SphereGeometry(1, 12, 8), k, t, MX(x, y, z, 0, ry, 0).multiply(new THREE.Matrix4().makeScale(a, b, c)));
    cx(0, 0.42, 0, 1.3, 0.4, 3.7, '#0a0a0b', 2); // por baixo
    const fy = furg ? 0.78 : 0.66, zf = furg ? 2.02 : 1.99, ry = furg ? 0.86 : 0.8;
    for (const s of [1, -1]) {
      const fx = furg ? 0.6 : 0.52; bo(s * fx, fy, zf + 0.012, furg ? 0.17 : 0.18, furg ? 0.115 : 0.078, 0.115, '#3a3d40', 1, s * 0.42); bo(s * (fx - 0.045), fy, zf + 0.055, 0.062, 0.058, 0.08, '#e9e6d6', 1, s * 0.3); bo(s * (fx + 0.07), fy, zf + 0.015, 0.05, 0.05, 0.09, '#c98a3a', 1, s * 0.5);
      if (furg) cx(s * 0.8, 1.02, -2.05, 0.1, 0.42, 0.08, '#6e0f0c', 1); else bo(s * 0.53, ry, -2.035, 0.19, 0.075, 0.1, '#7c100d', 1, -s * 0.36);
      const ex = furg ? 0.98 : 0.95, ey = furg ? 1.36 : 1.0, ez = furg ? 0.98 : 0.68; bo(s * ex, ey, ez, 0.1, furg ? 0.15 : 0.07, 0.055, '#ffffff', 0); cx(s * (ex - 0.1), ey - 0.03, ez, 0.12, 0.03, 0.05, '#101012', 2); bo(s * ex, ey, ez - 0.03, 0.085, furg ? 0.125 : 0.055, 0.04, '#1a2026', 1);
      for (const z of furg ? [0.34, -0.93] : [-0.17, -1.05]) cx(s * (furg ? 0.885 : 0.87), furg ? 1.04 : 0.84, z, 0.025, 0.028, 0.17, '#17181a', 2);
    }
    cx(0, furg ? 0.8 : 0.6, 2.095, furg ? 0.8 : 0.66, 0.13, 0.03, '#0c0d0e', 2); for (let i = 0; i < 3; i++) cx(0, (furg ? 0.76 : 0.565) + i * 0.035, 2.112, furg ? 0.78 : 0.64, 0.009, 0.012, '#8b8e92', 3);
    for (const [z, s] of [[2.07, 1], [-2.06, -1]]) { const b = new THREE.CapsuleGeometry(0.085, 1.34, 4, 10); junta(b, furg ? '#1b1c1f' : '#ffffff', furg ? 2 : 0, new THREE.Matrix4().makeTranslation(0, 0.42, z - s * 0.03).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); cx(0, 0.42, z + s * 0.062, 0.4, 0.13, 0.012, '#c9c8c0', 3); }
    // rodas: pneu arredondado, aro e raios
    const pf = [[0.2, -0.1], [0.27, -0.112], [0.315, -0.1], [0.332, -0.075], [0.334, 0.075], [0.315, 0.1], [0.27, 0.112], [0.2, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), ar = [[0.205, 0.095], [0.215, 0.1], [0.2, 0.06], [0.16, 0.035], [0.07, 0.05], [0.05, 0.075], [0, 0.078]].map(([r, y]) => new THREE.Vector2(r, y));
    for (const s of [1, -1]) for (const z of F.zw) { const M = new THREE.Matrix4().makeTranslation(s * 0.765, 0.333, z).multiply(new THREE.Matrix4().makeRotationZ(-s * Math.PI / 2)); junta(new THREE.LatheGeometry(pf, 22), '#121213', 2, M); const A = new THREE.LatheGeometry(ar.slice().reverse(), 22); A.computeVertexNormals(); if (A.attributes.normal.array[1] < 0) { A.index.array.reverse(); A.computeVertexNormals(); } junta(A, '#2a2b2e', 3, M); for (let i = 0; i < 5; i++) { const an = i / 5 * TAU, b = new THREE.BoxGeometry(0.055, 0.03, 0.17); b.translate(0, 0.066, 0.125); junta(b, '#a3a6aa', 3, M.clone().multiply(new THREE.Matrix4().makeRotationY(an))); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('tipo', new THREE.Float32BufferAttribute(T, 2)); G.computeBoundingSphere(); G.userData.fica = 1; return G;
  },
  pega() { if (!Obj.t.seda) for (const [n, f] of [['seda', 0], ['furgao', 1]]) Obj.t[n] = { g: this.geo(f), m: Hdr.poe(this.mat()) }; },
};
