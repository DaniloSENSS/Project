'use strict';
// HDR: a cena é desenhada em ponto flutuante (luz sem corte), o que passa do branco brilha em volta,
// o "olho" se acostuma com claro e escuro, e só no fim a imagem é comprimida para a tela.
const Hdr = {
  on: false, adapta: 1,
  init(r) {
    this.r = r; this.on = Opt.hdr !== false && r.capabilities.isWebGL2 && !!(r.extensions.get('EXT_color_buffer_float') || r.extensions.get('EXT_color_buffer_half_float')); this.pmrem = new THREE.PMREMGenerator(r);
    const alvo = (o) => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, o));
    this.cena = alvo({ depthBuffer: true, samples: 4 }); this.niveis = Array.from({ length: Q.low ? 3 : 5 }, () => alvo()); this.olho = [alvo(), alvo()]; this.olho.forEach((t) => t.setSize(1, 1)); this.zera = 1;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const mat = (u, f, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; ' + f }, o)), U = (v) => ({ value: v });
    // desce: média de 13 pontos, sem piscar; o primeiro passo separa só a luz forte
    this.desce = mat({ t: U(null), px: U(new THREE.Vector2()), corte: U(0), ex: U(1) }, `uniform sampler2D t; uniform vec2 px; uniform float corte, ex; vec3 a(float x, float y) { vec3 c = min(texture2D(t, v + px * vec2(x, y)).rgb, vec3(40.)); if (corte > 0.) c /= 1. + max(c.r, max(c.g, c.b)) * ex * .5; return c; }
      void main() { vec3 c = a(0., 0.) * .125 + (a(-1., -1.) + a(1., -1.) + a(-1., 1.) + a(1., 1.)) * .125 + (a(-2., 0.) + a(2., 0.) + a(0., -2.) + a(0., 2.)) * .0625 + (a(-2., -2.) + a(2., -2.) + a(-2., 2.) + a(2., 2.)) * .03125;
        if (corte > 0.) { float m = max(c.r, max(c.g, c.b)); c /= max(.02, 1. - min(m * ex * .5, .98)); float l = max(c.r, max(c.g, c.b)) * ex; c *= smoothstep(corte, corte * 2.6, l); } gl_FragColor = vec4(max(c, 0.), 1.); }`);
    this.sobe = mat({ t: U(null), px: U(new THREE.Vector2()), k: U(1) }, `uniform sampler2D t; uniform vec2 px; uniform float k; vec3 a(float x, float y) { return texture2D(t, v + px * vec2(x, y)).rgb; }
      void main() { gl_FragColor = vec4((a(0., 0.) * 4. + (a(-1., 0.) + a(1., 0.) + a(0., -1.) + a(0., 1.)) * 2. + a(-1., -1.) + a(1., -1.) + a(-1., 1.) + a(1., 1.)) / 16. * k, 1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.mede = mat({ t: U(null), ant: U(null), k: U(1) }, `uniform sampler2D t, ant; uniform float k; void main() { float s = 0., w = 0.; for (int i = 0; i < 7; i++) for (int j = 0; j < 5; j++) { vec2 p = vec2(float(i) + .5, float(j) + .5) / vec2(7., 5.); float q = 1.2 - distance(p, vec2(.5)); s += log(max(.004, dot(min(texture2D(t, p).rgb, vec3(6.)), vec3(.25, .65, .1)))) * q; w += q; } gl_FragColor = vec4(mix(texture2D(ant, vec2(.5)).r, s / w, k), 0., 0., 1.); }`);
    this.fim = mat({ t: U(null), b: U(null), olho: U(null), fb: U(0.9), ad: U(1), tempo: U(0) }, `uniform sampler2D t, b, olho; uniform float fb, ad, tempo; vec3 cp(vec2 p) { vec3 c = min(texture2D(t, p).rgb, vec3(200.)); return c / (1. + c); }
      void main() { vec2 px = 1. / vec2(textureSize(t, 0)); vec3 c = cp(v), c1 = cp(v + vec2(px.x, 0.)), c2 = cp(v - vec2(px.x, 0.)), c3 = cp(v + vec2(0., px.y)), c4 = cp(v - vec2(0., px.y)), mn = min(c, min(min(c1, c2), min(c3, c4))), mx = max(c, max(max(c1, c2), max(c3, c4))); c = clamp(c + (c - (c1 + c2 + c3 + c4) * .25) * .7, mix(c, mn, .6), mix(c, mx, .6)); c = c / max(vec3(.004), 1. - c); // nitidez leve, sem passar do vizinho
        c += texture2D(b, v).rgb * fb; float l = exp(texture2D(olho, vec2(.5)).r); c *= mix(1., clamp(pow(.16 / l, .32), .78, 1.42), ad); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        vec2 d = v - .5; gl_FragColor.rgb *= 1. - dot(d, d) * .30;
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + tempo, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.; }`, { toneMapped: true });
  },
  passa(m, alvo) { this.q.material = m; this.r.setRenderTarget(alvo); this.r.render(this.s, this.cam); },
  tamanho() { const v = this.r.getDrawingBufferSize(this.v || (this.v = new THREE.Vector2())); if (this.w === v.x && this.h === v.y) return; this.w = v.x; this.h = v.y; this.cena.setSize(v.x, v.y); let d = Q.low ? 4 : 2; for (const n of this.niveis) { n.setSize(Math.max(2, v.x / d | 0), Math.max(2, v.y / d | 0)); d *= 2; } },
  render(cena, cam, dt = 0.016) {
    const r = this.r; if (!this.on) return r.render(cena, cam); this.tamanho(); const N = this.niveis, ac = r.autoClear;
    r.setRenderTarget(this.cena); r.render(cena, cam); r.autoClear = false; const D = this.desce.uniforms, S = this.sobe.uniforms; let de = this.cena;
    N.forEach((n, i) => { D.t.value = de.texture; D.px.value.set(1 / de.width, 1 / de.height); D.corte.value = i ? 0 : 1.6; D.ex.value = r.toneMappingExposure; if (!i && Q.low) D.px.value.multiplyScalar(1.6); this.passa(this.desce, n); de = n; });
    for (let i = N.length - 1; i > 0; i--) { S.t.value = N[i].texture; S.px.value.set(1 / N[i].width, 1 / N[i].height); S.k.value = 0.85; this.passa(this.sobe, N[i - 1]); }
    const M = this.mede.uniforms; M.t.value = this.cena.texture; M.ant.value = this.olho[0].texture; M.k.value = this.zera ? 1 : 1 - Math.exp(-dt * 1.4); this.zera = 0; this.passa(this.mede, this.olho[1]); this.olho.reverse();
    const F = this.fim.uniforms; F.t.value = this.cena.texture; F.b.value = N[0].texture; F.fb.value = Q.low ? 0.52 : 0.34; F.olho.value = this.olho[0].texture; F.ad.value = this.adapta; F.tempo.value = (performance.now() * 0.06) % 97; this.passa(this.fim, null); r.autoClear = ac;
  },
  // luz do ambiente em HDR (céu, chão, sol ou lâmpadas da fase) para os reflexos na pele, nos olhos, no couro e no metal
  ambiente(def) {
    const h = def.hemi || ['#8aa0c0', '#3a3430', 0.5], ceu = def.sky || [h[0], h[0]], s = new THREE.Scene(), k = def.sky ? 1 : 0.55, c = (x, e) => new THREE.Color(x).multiplyScalar(e), dir = new V3(...(def.sun ? def.sun[2] : [0.3, 0.9, 0.2])).normalize();
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, toneMapped: false, uniforms: { a: { value: c(ceu[0], k) }, b: { value: c(ceu[1], k * 1.1) }, g: { value: c(h[1], 0.5) }, sol: { value: dir }, cs: { value: c(def.sun ? def.sun[0] : '#ffe9c8', def.sun ? 26 : 0) }, in1: { value: def.sun ? 0 : 1 } }, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 p; uniform vec3 a, b, g, sol, cs; uniform float in1; void main() { vec3 d = normalize(p); vec3 c = d.y > 0. ? mix(b, a, pow(d.y, .55)) : mix(b * .6, g, smoothstep(0., -.25, d.y)); c += cs * smoothstep(.975, .992, dot(d, sol)); vec2 q = abs(fract(d.xz / max(d.y, .05) * .45) - .5); c += in1 * vec3(7., 6.6, 5.8) * step(.25, d.y) * smoothstep(.10, .06, q.x) * smoothstep(.34, .28, q.y); gl_FragColor = vec4(c, 1.); }' });
    const b = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); s.add(b); const v = this.pmrem.fromScene(s, 0.02, 0.1, 30); b.geometry.dispose(); m.dispose(); if (this.env) this.env.dispose(); this.env = v; this.forca = Q.low ? 0.30 : 0.38; this.poe(Mat.char); Real.ambiente(); if (!Q.low) for (const n of ['metal', 'glass', 'gloss']) if (Mat[n] && Mat[n].isMeshStandardMaterial) this.poe(Mat[n]); this.zera = 1;
  },
  poe(m) { if (this.env) { m.envMap = this.env.texture; m.envMapIntensity = this.forca; m.needsUpdate = true; } return m; },
};
