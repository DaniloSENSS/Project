'use strict';
// Modelo realista (teste só com o Caio): malha escaneada do Microsoft Rocketbox (licença MIT, ver modelos/LICENCA.txt),
// convertida para o esqueleto do jogo por tools/realista. Enquanto o arquivo não chega, ou se falhar, vale o boneco antigo.
const Real = {
  g: null, fila: [], pediu: false,
  carrega() {
    if (this.pediu) return; this.pediu = true;
    fetch('modelos/socorrista.bin').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => { this.g = this.malha(b); this.veste(); }).catch((e) => { this.falhou = e; });
    const lado = Q.low ? 1280 : 2560, foto = (n, cor) => {
      const t = new THREE.Texture(); t.flipY = false; t.anisotropy = Q.low ? 2 : 4; if (cor) t.colorSpace = THREE.SRGBColorSpace;
      fetch(`tex/${n}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { URL.revokeObjectURL(u); let s = im; if (im.width > lado) { s = document.createElement('canvas'); s.width = lado; s.height = lado * 0.6; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, s.width, s.height); } t.image = s; t.needsUpdate = true; t.pronta = true; this.veste(); }; im.onerror = () => { this.falhou = 1; }; im.src = u; }).catch((e) => { this.falhou = e; }); return t;
    };
    const cor = this.cor = foto('socorrista_cor.webp', true), rel = this.rel = foto('socorrista_relevo.jpg');
    const m = this.mat = new THREE.MeshStandardMaterial({ map: cor, normalMap: rel, roughnessMap: rel, roughness: 1, metalness: 0, shadowSide: THREE.BackSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = Mat.rim;
      s.fragmentShader = ('uniform vec3 uRim; float cPele = 0.;\n' + s.fragmentShader)
        // relevo guardado em dois canais; o terceiro é o brilho
        .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.); mapN.z = sqrt(max(0., 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);')
        .replace('#include <roughnessmap_fragment>', 'float boca = step(.6, vMapUv.x) * step(vMapUv.x, .667) * step(.373 + (vMapUv.x - .6) * .70, vMapUv.y) * step(vMapUv.y, .667); float roughnessFactor = clamp(texture2D(roughnessMap, vRoughnessMapUv).b, .16, 1.); { vec3 c = diffuseColor.rgb; cPele = smoothstep(.02, .10, c.r - c.b) * smoothstep(.0, .03, c.g - c.b) * step(c.g, c.r); }')
        .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `if (cPele > .01) { float nl = dot(geometryNormal, directLight.direction); reflectedLight.directDiffuse += cPele * directLight.color * material.diffuseColor * vec3(.055, .017, .009) * smoothstep(-.32, .10, nl) * (1. - smoothstep(.10, .62, nl)); }
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );`))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (boca > .5) { diffuseColor.rgb *= vec3(.13, .06, .055); roughnessFactor = .8; } float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); totalEmissiveRadiance += uRim * fr * .10 * (1. - boca) + diffuseColor.rgb * .045;');
    };
    if (Hdr.on) Hdr.poe(m);
  },
  malha(b) {
    const v = new DataView(b), hl = v.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), n = H.n; let o = 4 + hl;
    const le = (T, q) => { const a = new T(b, o, q); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const P = le(Float32Array, n * 3), N = le(Int8Array, n * 4), U = le(Uint16Array, n * 2), SI = le(Uint8Array, n * 4), SW = le(Uint8Array, n * 4), I = le(Uint16Array, H.ix), tot = H.mc.reduce((a, c) => a + c, 0), MI = le(Uint16Array, tot), MO = le(Int16Array, tot * 3);
    const G = new THREE.BufferGeometry(), A = (k, a, s, nz) => G.setAttribute(k, new THREE.BufferAttribute(a, s, nz));
    A('position', P, 3); A('normal', N, 4, true); A('uv', U, 2, true); A('skinIndex', SI, 4); A('skinWeight', SW, 4, true); G.setIndex(new THREE.BufferAttribute(I, 1));
    let k = 0; G.morphTargetsRelative = true; G.morphAttributes.position = H.mc.map((q) => { const d = new Float32Array(n * 3); for (let i = 0; i < q; i++, k++) for (let c = 0; c < 3; c++) d[MI[k] * 3 + c] = MO[k * 3 + c] * 1e-5; return new THREE.BufferAttribute(d, 3); });
    return G;
  },
  pronto() { return this.g && this.cor.pronta && this.rel.pronta; },
  // troca os bonecos que já estavam em cena quando o arquivo terminou de chegar
  veste() { if (!this.pronto()) return; for (const c of this.fila.splice(0)) this.poe(c); },
  poe(ch) {
    if (!this.pronto()) { this.fila.push(ch); return; }
    const m = ch.mesh; ch.real = true; ch.geos = [this.g, this.g]; m.geometry = this.g; m.material = this.mat; m.updateMorphTargets(); ch.bones[3].scale.set(1, 1, 1); ch.bones[12].position.set(0.028, -0.352, 0.045); // a palma da mão fica mais baixa que a do boneco antigo
    if (ch.mesh.parent) ch.rosto();
  },
};
