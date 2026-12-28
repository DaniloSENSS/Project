'use strict';
// Materiais: cor + relevo (normal map) + brilho (roughness), em tamanho real.
// As imagens ficam em tex/ e são geradas por tools/texturas.py.
// tam: metros que a imagem cobre. pecas: [colunas, linhas, amarração] sorteia cada peça; passo: alinhamento do sorteio.
// tinta: [claridade, brilho] da pintura inteira; o descascado só aparece no rodapé, no topo, nas quinas e em alguns pontos.
// ganho: compensa a média da cor. quina: [cor, brilho, metal, força] do que aparece nas quinas gastas.
const SURF = {
  plaster: { f: 'parede', tam: 2, tinta: [0.8, 0.52], ganho: 1.4, quina: ['.40,.35,.28', 0.93, 0, 0.8] },
  concrete: { f: 'concreto', tam: 2.4, ganho: 1.35, quina: ['.52,.50,.46', 0.95, 0, 0.55] },
  asphalt: { f: 'asfalto', tam: 2, ganho: 1.55 },
  tile: { f: 'piso', tam: 1.8, pecas: [6, 6, 0], ganho: 1.2, quina: ['.40,.26,.18', 0.9, 0, 0.5] },
  brick: { f: 'tijolo', tam: 1.92, pecas: [8, 24, 0.5], ganho: 1.15, quina: ['.60,.32,.22', 0.95, 0, 0.35] },
  wood: { f: 'madeira', tam: 1.96, pecas: [14, 1, 0], ganho: 1.25, quina: ['.55,.38,.22', 0.8, 0, 0.7] },
  stone: { f: 'pedra', tam: 1.6, pecas: [4, 8, 0.5], ganho: 1.6, quina: ['.55,.53,.50', 0.6, 0, 0.3] },
  metal: { f: 'metal', tam: 1.2, tinta: [0.6, 0.4], ganho: 1.2, quina: ['.42,.41,.40', 0.32, 0.65, 0.9] },
  plate: { f: 'chapa', tam: 0.96, passo: 12, ganho: 1.5, quina: ['.50,.50,.50', 0.3, 0.6, 0.7] },
};
const ruidoGLSL = `
  float mh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
`;
// ruído pronto em 4 canais (8, 8, 32 e 128 ondas por lado): duas leituras substituem a conta por ponto, que pesava no celular
const LEVE = { value: 0 }; // 1 = sem relevo, ligado sozinho quando o aparelho não dá conta
let _ruido = null;
function ruidoTex() {
  if (_ruido) return _ruido; const n = 256, d = new Uint8Array(n * n * 4), r = rngOf(77);
  [8, 8, 32, 128].forEach((c, k) => {
    const g = Array.from({ length: c * c }, () => r()), s = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * c / n, v = y * c / n, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), q = (p, o) => g[(o % c) * c + p % c]; d[(y * n + x) * 4 + k] = 255 * lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }
  });
  const t = _ruido = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// cada imagem começa com uma cor média de 1 ponto e é trocada quando o arquivo chega: o jogo nunca espera
const TexMat = {
  all: {},
  one(nome, tipo, max) {
    const k = nome + '_' + tipo; if (this.all[k]) return this.all[k];
    const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = nome === 'caio' ? 'rgba(150,102,74,.02)' : tipo === 'cor' ? '#a8a49c' : tipo === 'relevo' ? '#8080ff' : '#ffc000'; g.fillRect(0, 0, 1, 1);
    const t = this.all[k] = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q.low ? 1 : 2; if (tipo === 'cor') t.colorSpace = THREE.SRGBColorSpace;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => {
      URL.revokeObjectURL(im.src);
      let src = im; const lado = max || (Q.low ? 512 : 1024);
      if (im.width > lado) { src = document.createElement('canvas'); src.width = src.height = lado; const x = src.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, lado, lado); }
      t.dispose(); t.image = src; t.needsUpdate = true; t.pronta = true;
    };
    im.onerror = () => { t.falhou = true; };
    // por fetch + blob a imagem é aceita pelo WebGL mesmo dentro de uma moldura isolada; se falhar, fica a cor média
    fetch(`tex/${k}.${tipo === 'cor' ? 'webp' : 'jpg'}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => { im.src = URL.createObjectURL(b); }).catch(im.onerror); return t;
  },
  // várias imagens numa pilha só: os personagens usam muitos panos e o celular aceita poucas imagens por material
  pilha(nomes, tipo) {
    const k = 'pilha_' + tipo; if (this.all[k]) return this.all[k]; const n = nomes.length, lado = Q.low ? (tipo === 'brilho' ? 256 : 512) : tipo === 'brilho' ? 512 : 1024, c0 = tipo === 'cor' ? [168, 164, 156, 255] : tipo === 'relevo' ? [128, 128, 255, 255] : [128, 192, 128, 255];
    const t = this.all[k] = new THREE.DataArrayTexture(new Uint8Array(nomes.flatMap(() => c0)), 1, 1, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Q.low ? 2 : 4; if (tipo === 'cor') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    Promise.all(nomes.map((nome) => fetch(`tex/${nome}_${tipo}.${tipo === 'cor' ? 'webp' : 'jpg'}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => new Promise((ok, mal) => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = mal; im.src = u; })))).then((ims) => {
      const d = new Uint8Array(lado * lado * 4 * n), c = document.createElement('canvas'); c.width = c.height = lado; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.setTransform(1, 0, 0, -1, 0, lado); // de cabeça para baixo, como as outras imagens
      ims.forEach((im, i) => { x.drawImage(im, 0, 0, lado, lado); d.set(x.getImageData(0, 0, lado, lado).data, i * lado * lado * 4); });
      t.dispose(); t.image = { data: d, width: lado, height: lado, depth: n }; t.needsUpdate = true; t.pronta = true;
    }).catch(() => { t.falhou = true; }); return t;
  },
  tres(nome) { return { map: this.one(nome, 'cor'), normalMap: this.one(nome, 'relevo'), roughnessMap: this.one(nome, 'brilho') }; },
};
function superficie(d, o = {}) {
  const t = TexMat.tres(d.f), low = Q.low, fach = o.fachada;
  const m = new THREE.MeshStandardMaterial(Object.assign({ map: fach || t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, vertexColors: true, roughness: 1, metalness: 1 }, o.extra));
  m.uvs = fach ? 24 : d.tam; const u = { tDet: { value: t.map }, tRu: { value: ruidoTex() }, uLeve: LEVE }, k = d.pecas, q = d.quina || ['0.,0.,0.', 1, 0, 0], f1 = (n) => Number(n).toFixed(4), v3 = (a, b, c) => `vec3(${f1(a)},${f1(b)},${f1(c)})`;
  // sorteio que esconde a repetição: por peça (piso, tijolo, tábua, pedra) ou por região, com emenda suave
  const cor = fach ? 'tDet' : 'map';
  const pega = k
    ? `vec2 gr = vec2(${f1(k[0])}, ${f1(k[1])}); float li = floor(uv.y * gr.y); vec2 id = vec2(floor(uv.x * gr.x + mod(li, 2.) * ${f1(k[2])}), ${k[1] === 1 ? '0.' : 'li'}); float h1 = mh(vec3(id, 3.)), h2 = mh(vec3(id.yx, 9.));
       vec2 of = vec2(floor(h1 * gr.x) / gr.x, ${k[1] === 1 ? 'h2' : 'floor(h2 * gr.y * .5) * 2. / gr.y'}); peca = mh(vec3(id, 17.));
       cT = textureGrad(${cor}, uv + of, dx, dy).rgb; if (uLeve < .5) nT = textureGrad(normalMap, uv + of, dx, dy).xyz * 2. - 1.; oT = textureGrad(roughnessMap, uv + of, dx, dy).rgb;`
    : low ? `cT = texture2D(${cor}, uv).rgb; oT = texture2D(roughnessMap, uv).rgb; if (uLeve < .5) nT = texture2D(normalMap, uv).xyz * 2. - 1.;`
    : `float sr = r1.g * 8., ia = floor(sr), fr = smoothstep(.36, .64, sr - ia); vec2 oa = vec2(mh(vec3(ia, 1., 2.)), mh(vec3(ia, 5., 7.))), ob = vec2(mh(vec3(ia + 1., 1., 2.)), mh(vec3(ia + 1., 5., 7.))); ${d.passo ? `oa = floor(oa * ${f1(d.passo)}) / ${f1(d.passo)}; ob = floor(ob * ${f1(d.passo)}) / ${f1(d.passo)};` : ''}
       if (fr > .5) { vec2 oc = oa; oa = ob; ob = oc; fr = 1. - fr; }
       cT = textureGrad(${cor}, uv + oa, dx, dy).rgb; oT = textureGrad(roughnessMap, uv + oa, dx, dy).rgb; if (uLeve < .5) nT = textureGrad(normalMap, uv + oa, dx, dy).xyz * 2. - 1.;
       if (fr > .01) { cT = mix(cT, textureGrad(${cor}, uv + ob, dx, dy).rgb, fr); oT = mix(oT, textureGrad(roughnessMap, uv + ob, dx, dy).rgb, fr); if (uLeve < .5) nT = mix(nT, textureGrad(normalMap, uv + ob, dx, dy).xyz * 2. - 1., fr); }`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 lo; varying vec4 vLo; varying vec3 vP; varying vec3 vPN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLo = lo; vP = position; vPN = normal;');
    s.fragmentShader = `uniform sampler2D tDet, tRu; uniform float uLeve; varying vec4 vLo; varying vec3 vP; varying vec3 vPN; vec3 nT; float mRough, mMetal;\n${ruidoGLSL}` + s.fragmentShader
      .replace('#include <map_fragment>', `{
        vec2 uv = vMapUv${fach ? ' * 12.' : ''}, dx = dFdx(uv), dy = dFdy(uv); vec3 cT, oT; nT = vec3(0., 0., 1.); float peca = .5; vec2 qp = abs(vPN.y) > .6 ? vP.xz : vec2(vP.x + vP.z, vP.y); vec4 r1 = texture2D(tRu, qp * .07), r2 = texture2D(tRu, qp * .22); ${pega}
        float big = r1.r * .62 + r1.b * .38, md = r2.b, fi = r2.a;
        ${d.tinta ? `float zo = smoothstep(.67, .73, r2.g * .6 + r1.g * .4); if (vLo.z < -.5) zo = max(zo, max(smoothstep(.75, .15, vLo.y), .85 * smoothstep(.55, .05, vLo.w))); else if (vLo.z > 0.) zo = max(zo, smoothstep(.13, .02, min(min(vLo.x, vLo.z - vLo.x), min(vLo.y, vLo.w - vLo.y))));
        zo = smoothstep(.44, .54, zo + (md - .5) * .45 + (fi - .5) * .12); float ti = max(smoothstep(.0, .35, 1. - oT.r), .45) * (1. - zo); cT = mix(cT, vec3(${f1(d.tinta[0])}), ti); nT.xy *= mix(.3, 1., zo); oT = mix(oT, vec3(1., ${f1(d.tinta[1])}, ${d.f === 'metal' ? '.18' : '0.'}), ti);` : ''}
        float cl = max(vColor.r, max(vColor.g, vColor.b)); vec3 c = cT * ${f1(d.ganho)} * mix(vec3(mix(.35, 1., cl)), vColor.rgb, oT.r); c *= .80 + .36 * big; ${k ? 'c *= .93 + .14 * peca;' : ''}
        mRough = oT.g + (big - .5) * .16; mMetal = oT.b; vec3 suj = vec3(.085, .066, .046) * mix(.5, 1., cl);
        if (vLo.z < -1.5) { float d = (1. - vLo.y) * 2., g = smoothstep(.62, .0, d + (md - .5) * .45); c = mix(c, suj, g * (.42 + .3 * fi)); mRough = mix(mRough + .05 - .10 * smoothstep(.7, 1.5, d), .93, g * .8); }
        else if (vLo.z < -.5) { float pe = smoothstep(.55, .0, vLo.y + (md - .5) * .5) * (.5 + .4 * fi), es = smoothstep(.55, .88, texture2D(tRu, vec2(qp.x * .2, qp.y * .014)).b) * smoothstep(1.9, .0, vLo.w + (md - .5)); c = mix(c, suj, max(pe * .75, es * .42)); mRough = mix(mRough, .92, pe * .7); mRough -= es * .12; }
        else if (vLo.z > 0.) { float me = min(vLo.z, vLo.w), W = min(.028, me * .15), d = min(min(vLo.x, vLo.z - vLo.x), min(vLo.y, vLo.w - vLo.y)); float e = (1. - smoothstep(W * .3, W, d + (md - .3) * W * 1.5 + (fi - .5) * W * .9)) * smoothstep(.12, .16, me) * ${f1(q[3])};
          c = mix(c, vec3(${q[0]}) * mix(.55, 1.1, fi) * mix(.5, 1., cl), e); mRough = mix(mRough, ${f1(q[1])}, e); mMetal = mix(mMetal, ${f1(q[2])}, e);
          float po = smoothstep(.75, .95, vPN.y) * (.10 + .22 * md); c = mix(c, vec3(.30, .27, .23) * mix(.5, 1., cl), po); mRough = mix(mRough, .9, po * 1.3); }
        ${fach ? `vec4 fc = texture2D(map, vMapUv); float vd = smoothstep(.075, .035, dot(fc.rgb, vec3(.333))); c = fc.rgb * vColor.rgb * mix(clamp(cT * 1.75, .55, 1.25) * (.8 + .36 * big), vec3(1.), vd); if (vLo.z < -.5) c = mix(c, suj, smoothstep(1.2, .0, vLo.y + (md - .5)) * .5); mRough = mix(mRough + .15, .16, vd); mMetal = 0.; nT = mix(nT, vec3(0., 0., 1.), vd);` : ''}
        if (vLo.z == 0. && vPN.y < -.5) mRough = max(mRough, .86);
        diffuseColor.rgb *= c; mRough = min(1., sqrt(mRough * mRough + max(0., .985 - length(nT)) * 1.3)); }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mRough, .12, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(mMetal, 0., 1.) * .75;')
      .replace('#include <normal_fragment_maps>', 'nT.xy *= normalScale; normal = normalize(tbn * nT);');
  };
  m.customProgramCacheKey = () => 'sup' + (fach ? 'F' : '') + d.f + low; return m;
}
