'use strict';
// Objetos realistas do cenário: modelos da Poly Haven (CC0), reduzidos por tools/realista. Se um arquivo não vier, vale a versão de caixas.
const Obj = {
  nomes: ['carro', 'barril', 'barreira', 'caixa1', 'caixa2', 'mesa', 'tv', 'cadeira', 'estante', 'papelao', 'banco', 'saco', 'lixeira', 'pneu', 'gerador', 'kit', 'municao', 'pecas', 'pistola', 'fuzil', 'rodas', 'mala', 'quadro'],
  t: {}, vez: null,
  carrega() { Carro.pega(); return this.vez || (this.vez = Promise.all(this.nomes.map((n) => this.um(n).catch(() => {})))); },
  async um(n) {
    const r = await fetch(`modelos/obj_${n}.bin`); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(), l = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)));
    let o = 4 + l; const g = new THREE.BufferGeometry(), A = (k, T, c, w, nz) => { const a = new T(b, o, H.n * c); o += a.byteLength; g.setAttribute(k, new THREE.BufferAttribute(a, w, nz)); };
    A('position', Float32Array, 3, 3); A('normal', Int8Array, 4, 4, true); A('uv', Uint16Array, 2, 2, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, H.ix), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.fica = 1;
    const tl = new THREE.TextureLoader(), [cor, rel] = await Promise.all([tl.loadAsync(`tex/obj_${n}_cor.webp`), tl.loadAsync(`tex/obj_${n}_relevo.jpg`)]); cor.colorSpace = THREE.SRGBColorSpace; for (const x of [cor, rel]) { x.flipY = false; x.anisotropy = 4; }
    // o relevo guarda a normal em R e G e o brilho em B
    const m = new THREE.MeshStandardMaterial({ map: cor, normalMap: rel, roughnessMap: rel, normalScale: new THREE.Vector2(1, -1), metalness: H.met * 0.75, roughness: 1 });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * texture2D(roughnessMap, vRoughnessMapUv).b;').replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z = sqrt(max(0.05, 1.0 - dot(mapN.xy, mapN.xy))); mapN.xy *= normalScale;')); };
    m.customProgramCacheKey = () => 'objeto'; Hdr.poe(m); this.t[n] = { g, m, cor, rel };
  },
  ambiente() { for (const n in this.t) Hdr.poe(this.t[n].m); },
  // na troca de fase as texturas saem da placa de vídeo; voltam sozinhas se forem usadas
  folga() { for (const n in this.t) if (this.t[n].cor) { this.t[n].cor.dispose(); this.t[n].rel.dispose(); } },
  solto(n, s = 1) { const o = this.t[n]; if (!o) return null; const m = new THREE.Mesh(o.g, o.m); m.castShadow = m.receiveShadow = true; m.scale.setScalar(s); return m; },
  // junta os iguais de cada bloco de 20 m numa chamada só
  monta(L) {
    const G = new Map(); for (const p of L.objs) { const k = p.n + '|' + Math.floor(p.x / 20) + '|' + Math.floor(p.z / 20); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), C = new THREE.Color();
    for (const l of G.values()) {
      const o = this.t[l[0].n], me = new THREE.InstancedMesh(o.g, o.m, l.length); l.forEach((p, i) => { e.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); me.setMatrixAt(i, M.compose(new V3(p.x, p.y, p.z), q.setFromEuler(e), new V3(...(Array.isArray(p.s) ? p.s : [p.s || 1, p.s || 1, p.s || 1])))); me.setColorAt(i, C.set(p.c || '#ffffff')); });
      me.castShadow = me.receiveShadow = true; me.computeBoundingSphere(); me.longe = 14 + o.g.boundingSphere.radius * 28; me.matrixAutoUpdate = false; L.scene.add(me); L.blocos.push(me); (L.inst = L.inst || []).push(me);
    }
  },
};
