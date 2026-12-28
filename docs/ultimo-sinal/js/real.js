'use strict';
// Modelos realistas: pessoas escaneadas do Microsoft Rocketbox (licença MIT, ver modelos/LICENCA.txt), convertidas para o
// esqueleto do jogo por tools/realista. Cada fase baixa só quem aparece nela; se um arquivo falhar, vale o boneco antigo.
const RUIDO = `float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fb(vec3 p) { return n3(p) * .6 + n3(p * 2.3 + 7.) * .4; }
`;
const DONO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 7, 3, 3, 3, 7, 5, 9, 11, 3, 3, 3];
const Real = {
  mods: {}, fila: [],
  nome: (look) => look.real === 1 ? 'socorrista' : look.real,
  carrega(n) {
    let M = this.mods[n]; if (M) return M; M = this.mods[n] = { n, mats: {}, geo: {} }; const fim = () => { if (M.g && M.cor.pronta && M.rel.pronta && !M.ok) { M.ok = true; M.res(); this.veste(); } }, ruim = (e) => { M.falhou = e || 1; M.res(); }; M.espera = new Promise((r) => { M.res = r; });
    const pega = (u, como) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r[como](); });
    pega(`modelos/${n}.bin`, 'arrayBuffer').then((b) => { this.malha(b, M); fim(); }).catch(ruim);
    const lado = n === 'socorrista' ? (Q.low ? 1280 : 2560) : Q.low ? 1280 : 2048, foto = (f, cor) => {
      const t = new THREE.Texture(); t.flipY = false; t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace;
      pega(`tex/${f}`, 'blob').then((b) => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { URL.revokeObjectURL(u); if (M.fora) return; let s = im; if (im.width > lado) { s = document.createElement('canvas'); s.width = lado; s.height = Math.round(lado * im.height / im.width); const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, s.width, s.height); } t.image = s; t.needsUpdate = true; t.pronta = true; fim(); }; im.onerror = ruim; im.src = u; }).catch(ruim); return t;
    };
    M.cor = foto(`${n}_cor.webp`, true); M.rel = foto(`${n}_relevo.jpg`); return M;
  },
  // quem aparece na fase: lê o mapa e o roteiro dela. Solta da memória quem ficou para trás
  elenco(def) {
    const txt = [def.run, ...(def.steps || []).map((s) => typeof s === 'object' ? (s.run || '') + (s.skip || '') : s), def.build].join(' ') + Object.values(def.h || {}).join(' '), mapa = [].concat(def.map || []).join(''), S = new Set(['socorrista']), poe = (l) => l && l.real && S.add(this.nome(l));
    for (const k in LOOKS) if (new RegExp(`['"\`{ .]${k}\\b`).test(txt)) poe(LOOKS[k]);
    const T = { R: 'recent', C: 'gray', O: 'ear', H: 'shell', Q: 'choir', G: 'guard' }; for (const t in ZL) if (new RegExp(`['.]${t}\\b`).test(txt)) ZL[t].forEach(poe); for (const k in T) if (mapa.includes(k)) (ZL[T[k]] || [LOOKS.guarda]).forEach(poe); if (/horde\(|body\(/.test(txt)) { ZL.recent.forEach(poe); ZL.gray.forEach(poe); }
    for (const v of def.victims || []) poe(LOOKS[VITIMAS[v] || 'p1']);
    for (const n in this.mods) if (!S.has(n)) this.solta(n);
    return [...S].map((n) => this.carrega(n).espera);
  },
  solta(n) { const M = this.mods[n]; delete this.mods[n]; M.fora = true; M.cor.dispose(); M.rel.dispose(); for (const k in M.mats) M.mats[k].dispose(); for (const k in M.geo) M.geo[k].forEach((g) => g.dispose()); },
  // o: { v: infecção 0 a 1, tom, veia, sang, mord, olho }
  material(M, o) {
    const m = new THREE.MeshStandardMaterial({ map: M.cor, normalMap: M.rel, roughnessMap: M.rel, roughness: 1, metalness: 0, shadowSide: THREE.BackSide, side: M.H.op ? THREE.DoubleSide : THREE.FrontSide, alphaTest: M.H.op ? 0.32 : 0 });
    const L = M.H.larg || 2560, U = { uCab: { value: M.n === 'socorrista' ? new THREE.Vector3(0.6, 2.5, 1.5) : new THREE.Vector3(1024 / L, L / 1024, 1) }, uVira: o.v, uTom: { value: new THREE.Color(o.tom || '#8f9a86') }, uFx: { value: new THREE.Vector4(o.veia || 0, o.sang || 0, o.mord || 0, o.olho || 0) }, uRim: Mat.rim, uOlho: { value: new THREE.Vector3(...M.olho) }, uNu: { value: new THREE.Vector3({ nu: 2, noiva: 1.02, p4: 1.02, marlene: 1.02, helena: 2 }[M.n] || 0, M.H.op ? 2048 / L : 2, o.sem || 0) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = position;');
      s.fragmentShader = ('uniform vec3 uRim, uCab, uTom, uNu, uOlho; uniform vec4 uFx; uniform float uVira; varying vec3 vR; float cPele = 0., cOlho = 0.;\n' + RUIDO + s.fragmentShader)
        // relevo guardado em dois canais; o terceiro é o brilho
        .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.); mapN.z = sqrt(max(0., 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);')
        .replace('#include <roughnessmap_fragment>', `vec2 hu = vec2((vMapUv.x - uCab.x) * uCab.y, vMapUv.y * uCab.z); float cabe = step(0., hu.x) * step(hu.x, 1.), boca = cabe * step(hu.x, .167) * step(.56 + hu.x * .42, hu.y) * step(hu.y, 1.); float roughnessFactor = clamp(texture2D(roughnessMap, vRoughnessMapUv).b, .16, 1.);
  { vec3 c = diffuseColor.rgb; cPele = smoothstep(.02, .10, c.r - c.b) * smoothstep(.0, .03, c.g - c.b) * step(c.g, c.r); cOlho = cabe * step(.2, hu.x) * step(hu.x, .37) * step(.84, hu.y); }
  if (uVira > .001 || uFx.y + uFx.z > 0.) { // infecção: avança a partir da mordida no pescoço
    vec3 c = diffuseColor.rgb; float n = fb(vR * 21.), l = dot(c, vec3(.3, .59, .11)), k = smoothstep(0., .28, uVira * 2.1 - distance(vR, vec3(.05, 1.49, .04)) + (n - .5) * .35), eh = cabe * (1. - cOlho) * (1. - boca);
    float onde = max(max(cabe, step(1.5 - uNu.x, vR.y)), max(step(1.42, vR.y), step(.165, abs(vR.x)) * step(vR.y, 1.25))) * step(vMapUv.x, uNu.y); float pe = onde * max(cPele, eh * smoothstep(.05, .16, l) * step(c.b, c.r)); vec3 mo = uTom * clamp(l * 2.0, .10, .95); mo = mix(mo, mo * vec3(.62, .47, .46), smoothstep(.46, .78, n) * .8); mo *= .74 + .5 * n3(vR * 170.); mo = mix(mo, c * .55, .22);
    float ve = (1. - smoothstep(.0, .045, abs(fb(vR * vec3(44., 23., 44.) + 3.) - .5))) * smoothstep(.45, .75, n3(vR * 15. + 5.)); mo = mix(mo, mo * vec3(.42, .36, .52), ve * uFx.x * .8);
    vec3 q = vec3(abs(vR.x), vR.yz) - uOlho; float fu = 1. - smoothstep(.013, .036, length(q * vec3(.8, 1., .8))); mo *= 1. - fu * .78 * uFx.x; c = mix(c, mo, k * pe); roughnessFactor = mix(roughnessFactor, .5 + n * .3, k * pe * .6);
    float su = fb(vR * 7. + uNu.z) * .55 + fb(vR * 43.) * .45, ba = smoothstep(1.0, .1, vR.y) * .22; c = mix(c, vec3(l), k * (1. - pe) * (1. - boca) * .42); c = mix(c, mix(c * vec3(.50, .45, .38), vec3(.055, .045, .035), .25), smoothstep(.66, .36, su - ba) * k * (1. - pe) * (1. - cOlho) * (1. - boca)); // roupa e cabelo sujos
    if (cOlho > .5) { c = mix(c, uFx.w > 1.5 ? vec3(.03, .01, .01) : mix(vec3(.40, .38, .29), c, .5), k * step(.5, uFx.w)); }
    vec3 bc = vec3(0., uOlho.y - .082, uOlho.z + .015); float fi = fb(vR * 62.), ch = fb(vR * 10. + uNu.z) * .72 + fi * .28, bo = exp(-dot((vR - bc) * vec3(1., .75, 1.), (vR - bc) * vec3(1., .75, 1.)) * 560.), pt = exp(-(vR.x * vR.x * 62. + (vR.y - 1.29) * (vR.y - 1.29) * 34.)) * smoothstep(-.02, .06, vR.z), mrd = 1. - smoothstep(.018, .062, distance(vR, vec3(.055, 1.485, .035)) + (n - .5) * .045);
    float sa = max(uFx.y * k * max(smoothstep(.40, .66, bo + (n - .5) * .7), max(smoothstep(.50, .78, pt * .72 + (ch - .5) * 1.5), smoothstep(.655, .73, ch) * .85)), uFx.z * max(mrd, smoothstep(.62, .8, pt * .6 + (n - .5) * .9 + smoothstep(1.3, 1.46, vR.y) * .25))) * (1. - cOlho) * (1. - boca); vec3 sg = mix(vec3(.052, .0045, .004), vec3(.016, .003, .003), smoothstep(.3, .7, fi * .6 + n * .4)); c = mix(c, sg * (.6 + l), sa * .92); roughnessFactor = mix(roughnessFactor, .26 + n * .35, sa); cPele *= (1. - k * .75) * (1. - sa); diffuseColor.rgb = c; }`)
        .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `if (cPele > .01) { float nl = dot(geometryNormal, directLight.direction); reflectedLight.directDiffuse += cPele * directLight.color * material.diffuseColor * vec3(.055, .017, .009) * smoothstep(-.32, .10, nl) * (1. - smoothstep(.10, .62, nl)); }
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );`))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (boca > .5) { diffuseColor.rgb *= vec3(.13, .06, .055); roughnessFactor = .8; } float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); totalEmissiveRadiance += uRim * fr * .10 * (1. - boca) + diffuseColor.rgb * (.045 + .10 * cOlho * uVira * step(.5, uFx.w) * .6);');
    };
    return Hdr.on ? Hdr.poe(m) : m;
  },
  veste1(M, look, v, fim) { // material de uma aparência; os iguais dividem o mesmo
    const z = look.infected, mt = look.blood && !z, o = { v: v || { value: z || mt ? 1 : 0 }, tom: z ? (SKIN[look.skin] || look.skin) : mt ? '#a99a8c' : (SKIN[fim && fim.skin] || (fim && fim.skin) || SKIN.z), veia: z || v ? 1 : 0, sang: look.blood ? 1 : z ? 0.7 : 0, mord: look.mordido ? 1 : 0, olho: z || v ? (look.eyes === 0 ? 2 : 1) : 0 };
    if (v) return this.material(M, o); o.sem = (look.top || 'aaa').charCodeAt(3) * 1.7 % 9; const k = JSON.stringify([o.sem, o.v.value, o.tom, o.veia, o.sang, o.mord, o.olho]); return M.mats[k] || (M.mats[k] = this.material(M, o));
  },
  ambiente() { Obj.ambiente(); for (const n in this.mods) for (const k in this.mods[n].mats) Hdr.poe(this.mods[n].mats[k]); },
  malha(b, M) {
    const v = new DataView(b), hl = v.getUint32(0, true), H = M.H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), n = H.n; let o = 4 + hl;
    const le = (T, q) => { const a = new T(b, o, q); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const P = le(Float32Array, n * 3), N = le(Int8Array, n * 4), U = le(Uint16Array, n * 2), SI = le(Uint8Array, n * 4), SW = le(Uint8Array, n * 4), I = le(Uint16Array, H.ix), I1 = H.l1 && le(Uint16Array, H.l1), I2 = H.l2 && le(Uint16Array, H.l2), tot = H.mc.reduce((a, c) => a + c, 0), MI = le(Uint16Array, tot), MO = le(Int16Array, tot * 3);
    const G = new THREE.BufferGeometry(), A = (k, a, s, nz) => G.setAttribute(k, new THREE.BufferAttribute(a, s, nz));
    if (H.op) for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (U[i * 2] / 65535 * H.larg < 2047 || U[i * 2 + 1] > 32767 || y > 1.62) continue; const w = Math.round(smooth((1.62 - y) / 0.16) * 215), d = (1.62 - y) > 0.12 ? 22 : 21; SI.set([d, 3, SI[i * 4], 0], i * 4); const pe = Math.round((255 - w) * smooth((y - 1.38) / 0.1)); SW.set([w, pe, 255 - w - pe, 0], i * 4); } // mechas soltas balançam
    A('position', P, 3); A('normal', N, 4, true); A('uv', U, 2, true); A('skinIndex', SI, 4); A('skinWeight', SW, 4, true); G.setIndex(new THREE.BufferAttribute(I, 1));
    let k = 0; G.morphTargetsRelative = true; G.morphAttributes.position = H.mc.map((q) => { const d = new Float32Array(n * 3); for (let i = 0; i < q; i++, k++) for (let c = 0; c < 3; c++) d[MI[k] * 3 + c] = MO[k * 3 + c] * 1e-5; return new THREE.BufferAttribute(d, 3); });
    { const c = M.n === 'socorrista' ? [0.6, 2.5, 1.5] : [1024 / H.larg, H.larg / 1024, 1], q = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const x = (U[i * 2] / 65535 - c[0]) * c[1], y = U[i * 2 + 1] / 65535 * c[2]; if (x > 0.2 && x < 0.37 && y > 0.84 && y <= 1) { q[0] += Math.abs(P[i * 3]); q[1] += P[i * 3 + 1]; q[2] += P[i * 3 + 2]; q[3]++; } } M.olho = q[3] ? [q[0] / q[3], q[1] / q[3], q[2] / q[3]] : [0.033, 1.7, 0.11]; }
    M.g = G; M.ix = [I1, I2]; M.geo[1] = this.leves(G, M);
  },
  // longe da câmera: os mesmos pontos com menos triângulos, sem as expressões do rosto
  leves(G, M) { G.userData.fica = 1; return [G, ...M.ix.filter(Boolean).map((ix) => { const g = new THREE.BufferGeometry(); for (const k in G.attributes) g.setAttribute(k, G.attributes[k]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.userData.fica = 1; return g; })]; },
  // corpo mais largo (chefes): engorda em volta do eixo de cada osso
  geos(M, look) {
    const k = look.bulk || 1, br = look.bigArm || 1, key = k === 1 && br === 1 ? 1 : `${k},${br}`; if (M.geo[key]) return M.geo[key];
    const G = M.g.clone(), P = M.g.attributes.position, S = G.attributes.skinIndex, W = G.attributes.skinWeight, Pn = new Float32Array(P.count * 3), p = [0, 0, 0];
    const F = BONES.map((_, i) => { const b = DONO[i], e = BONES[b][1], s = Math.sign(e); if (b === 3) return [1 + (k - 1) * 0.16, 0, 0]; if (b < 3) return [k, 0, 0]; const g = (1 + (k - 1) * 0.62) * (b === 6 || b === 7 ? br * 0.8 + 0.2 : 1); return [g, e, b < 8 ? s * 0.165 * (k - 1) * 0.42 : s * 0.05 * (k - 1)]; });
    for (let i = 0; i < P.count; i++) { p[0] = P.getX(i); p[1] = P.getY(i); p[2] = P.getZ(i); let x = 0, z = 0, t = 0; const om = 1 - smooth((p[1] - 1.24) / 0.22) * 0.62; for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (!w) continue; const f = F[S.getComponent(i, j)]; const e = f[1] ? f[0] : 1 + (f[0] - 1) * om; x += w * (f[1] + (p[0] - f[1]) * e + f[2]); z += w * p[2] * e; t += w; } Pn[i * 3] = x / t; Pn[i * 3 + 1] = p[1]; Pn[i * 3 + 2] = z / t; }
    G.setAttribute('position', new THREE.BufferAttribute(Pn, 3)); return M.geo[key] = this.leves(G, M);
  },
  // carne, fungos, placas e espinhos nascem da própria pele do modelo: sorteia pontos da malha e segue a normal
  extra(M, look, G) {
    if (!look.lumps && !look.fungus && !look.plates && !look.spikes && !look.sac) return null; const key = 'x' + JSON.stringify([look.lumps, look.fungus, look.plates, look.spikes, look.sac, look.bulk, look.bigArm, look.lumpc]); if (M.geo[key]) return M.geo[key][0];
    const B = new Body(), P = G.attributes.position, N = G.attributes.normal, S = G.attributes.skinIndex, W = G.attributes.skinWeight, k = look.bulk || 1, wet = MT.dead, br = look.bigArm;
    const pega = (ok, q, lon) => { const c = [], out = []; for (let i = 0; i < P.count; i += 1) { const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)]; if (ok(p, n, S.getX(i))) c.push([p, n, [S.getX(i), W.getX(i), S.getY(i), W.getY(i)].map((x, j) => j % 2 ? x + 0.001 : x)]); } for (let t = 0; t < q * 30 && out.length < q && c.length; t++) { const e = c[hash2(t, q * 3 + 1) * c.length | 0]; if (out.every((o) => Math.hypot(o[0][0] - e[0][0], o[0][1] - e[0][1], o[0][2] - e[0][2]) > lon)) out.push(e); } return out; };
    const em = (e, d) => [0, 1, 2].map((i) => e[0][i] + e[1][i] * d), tor = (p, n, b) => p[1] > 1.0 && p[1] < 1.44 && b < 3;
    if (look.lumps) { const c = mulc(col(look.lumpc || '#7b3f42'), look.lumpGlow ? 0.55 : 1), braco = br ? 7 : 0; [...pega(tor, look.lumps, 0.05), ...pega((p, n, b) => b === 6 || b === 7, braco, 0.05)].forEach((e, i) => { const r = (0.018 + hash2(i, 9) * 0.03) * k, g = look.lumpGlow && i % 3 === 0 ? look.lumpGlow * 0.3 : 0, p = em(e, -r * 0.35); B.ball(p[0], p[1], p[2], r, r * 1.1, r, (v, a) => mulc(c, 0.22 + hash2(i, 11) * 0.25 + 0.12 * Math.sin(a * 5 + v * 11)), e[2], { seg: 14, n: 10, m: wet, lump: 0.24, g }); for (let j = 0; j < 3; j++) { const a = hash2(i, j + 20) * TAU, r2 = r * (0.3 + hash2(i, j + 30) * 0.3), q = [p[0] + Math.cos(a) * r * 0.9 * (1 - Math.abs(e[1][0])), p[1] + Math.sin(a) * r * 0.9, p[2] + Math.cos(a) * r * 0.9 * Math.abs(e[1][0])]; B.ball(q[0], q[1], q[2], r2, r2, r2, mulc(c, 0.2 + hash2(j, i) * 0.3), e[2], { seg: 8, n: 5, m: wet, lump: 0.12, g: g * 0.7 }); } }); }
    if (look.fungus) pega((p, n, b) => p[1] > M.olho[1] - 0.035 && p[2] > 0.0 && n[2] > 0.1 && b === 3, 46, 0.011).forEach((e, i) => { const r = 0.009 + hash2(i, 6) * 0.013, c = col(['#7a5a48', '#4d2c28', '#8d7560'][i % 3]), p = em(e, r * 0.25); if (i % 2) B.ball(p[0], p[1], p[2], r, r * 0.9, r * 0.85, (v, a) => mulc(c, 0.45 + 0.35 * Math.abs(Math.sin(a * 3 + v * 8 + i))), e[2], { seg: 10, n: 7, m: wet, lump: 0.34 });
      else { const R = 0.022 + hash2(i, 8) * 0.026, a = [e[1][2], 0, -e[1][0]], L = Math.hypot(a[0], a[2]) || 1, tl = (hash2(i, 13) - 0.35) * 0.9; B.grid(14, 5, (u, j) => { const t = u / 14 * TAU, rr = [0.02, 0.6, 0.94, 1, 0.8, 0.02][j] * R * (1 + 0.16 * Math.sin(t * 5 + i) + 0.07 * Math.sin(t * 11)), f = Math.cos(t) * rr * 0.62 + R * 0.3, s = Math.sin(t) * rr, y = [0.007, 0.005, 0.002, -0.001, -0.006, -0.007][j] + f * tl + Math.sin(t * 5 + i) * rr * 0.12; return { p: [e[0][0] + e[1][0] * f + a[0] / L * s, e[0][1] + y, e[0][2] + e[1][2] * f + a[2] / L * s], c: mulc(c, j < 2 ? 0.55 : j < 4 ? 1.25 : 0.35), b: e[2] }; }, true, wet); } });
    if (look.plates) pega((p, n, b) => tor(p, n, b) || (b === 4 || b === 6) && p[1] > 1.2 && Math.abs(n[1]) < 0.7, 64, 0.05).forEach((e, i) => { const w = (0.052 + hash2(i, 3) * 0.03) * k * 0.72, h = 0.05 + hash2(i, 4) * 0.035, a = [e[1][2], 0, -e[1][0]], L = Math.hypot(a[0], a[2]) || 1, c = col(['#4a3d30', '#352c25', '#5e4e3d'][i % 3]); B.grid(16, 5, (u, j) => { const t = u / 16 * TAU, r = [0.001, 0.62, 0.98, 1, 0.9, 0.001][j], d = [0.030, 0.026, 0.015, 0.004, -0.01, -0.012][j], y = Math.sin(t) * r * h * (1 + 0.13 * Math.sin(t * 3 + i) + 0.07 * Math.sin(t * 7 + i * 3)), x = Math.cos(t) * r * w, D = d * (0.7 + 0.5 * hash2(i, 12)) + (y < 0 ? -y * 0.42 : y * 0.1) + 0.004 * Math.sin(t * 7 + i * 2) * r; return { p: [e[0][0] + a[0] / L * x + e[1][0] * D, e[0][1] + y, e[0][2] + a[2] / L * x + e[1][2] * D], c: mulc(c, 0.45 + 0.6 * r + 0.2 * Math.sin(y * 420 + i)), b: e[2] }; }, true, wet); });
    if (look.spikes) [...pega((p, n, b) => tor(p, n, b) && n[2] < -0.3 && p[1] > 1.08, look.spikes, 0.045), ...pega((p, n, b) => b === 6 || b === 7, br ? 6 : 0, 0.06)].forEach((e, i) => { const l = 0.10 + hash2(i, 6) * 0.12, c = col('#c2b493'), p = em(e, -0.01), q = em(e, l * 0.55), r = em(e, l); q[1] += l * 0.2; r[1] += l * 0.62; B.ball(p[0], p[1], p[2], 0.03, 0.028, 0.03, col('#6d2a2a'), e[2], { seg: 8, n: 5, m: wet, lump: 0.2 }); B.cord([p, q, r], [0.018, 0.012, 0.001], 7, [mulc(c, 0.35), c, mulc(c, 1.1)], e[2], { m: MT.plate }); });
    if (look.sac) { const c = col('#9a4c50'), f = pega((p, n, b) => p[1] > 1.40 && p[1] < 1.52 && n[2] > 0.35 && Math.abs(p[0]) < 0.075, 7, 0.028); f.forEach((e, i) => { const r = i < 2 ? 0.055 : 0.028 + hash2(i, 5) * 0.018, p = em(e, r * 0.4); B.ball(p[0], p[1], p[2], r, r * 0.95, r * 0.85, (v, a) => mulc(c, 0.28 + 0.35 * Math.abs(Math.sin(a * 4 + v * 7 + i))), e[2], { seg: 18, n: 12, g: 0.10, m: wet, lump: 0.1 }); }); }
    const g = B.build(); g.userData.fica = 1; M.geo[key] = [g]; return g;
  },
  pronto(look) { const M = this.mods[look ? this.nome(look) : 'socorrista']; return M && M.ok; },
  // troca os bonecos que já estavam em cena quando o arquivo terminou de chegar
  veste() { for (const c of this.fila.splice(0)) this.poe(c); },
  poe(ch) {
    const M = this.carrega(this.nome(ch.look)); if (!M.ok) { if (!M.falhou) this.fila.push(ch); return; }
    const m = ch.mesh, L = ch.look; ch.real = true; ch.geos = this.geos(M, L); m.geometry = ch.geos[0]; if (ch.m2) { m.remove(ch.m2); ch.m2 = null; m.material.dispose(); } m.material = this.veste1(M, L, ch.vt, ch.lk2); m.updateMorphTargets(); ch.bones[3].scale.set(1, 1, 1); ch.bones[12].position.set(0.028, -0.352, 0.045); // a palma da mão fica mais baixa que a do boneco antigo
    if (ch.ext) { m.remove(ch.ext); ch.ext = null; } const x = this.extra(M, L, ch.geos[0]); if (x) { const e = ch.ext = new THREE.SkinnedMesh(x, Mat.char); e.bind(m.skeleton, m.bindMatrix); e.boundingSphere = m.boundingSphere; e.castShadow = true; m.add(e); }
    if (ch.mesh.parent) ch.rosto();
  },
};
