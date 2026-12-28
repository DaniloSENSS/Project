'use strict';
// Fases. Letras maiúsculas e números são marcadores usados pelo roteiro; minúsculas são objetos (ver PROPS em world.js)
// R recente, C cinzento, O ouvinte, H casca, Q coro, G guarda, V ferido, S início, @ entrada de hordas
// + curativo, * munição, ! garrafas, % peças, & molotov

// ---------- auxiliares ----------
function sign(L, text, x, y, z, w, h, ry = 0, o = {}) {
  const t = canvasTex(512, Math.max(32, Math.round(512 * h / w)), (g, W, H) => { g.fillStyle = o.bg || '#1d3f6b'; g.fillRect(0, 0, W, H); if (o.bar) { g.fillStyle = o.bar; g.fillRect(0, H * 0.84, W, H * 0.16); } g.fillStyle = o.fg || '#f3efe4'; g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = text.split('\n'); let s = H / ls.length * 0.66; g.font = `800 ${s}px "Barlow Condensed","Arial Narrow",sans-serif`; const m = Math.max(...ls.map((l) => g.measureText(l).width)); if (m > W * 0.92) { s *= W * 0.92 / m; g.font = `800 ${s}px "Barlow Condensed","Arial Narrow",sans-serif`; } ls.forEach((l, i) => g.fillText(l, W / 2, H * (o.bar ? 0.44 : 0.52) + (i - (ls.length - 1) / 2) * s * 1.05)); if (o.old) { stains(g, W, H, 8, '30,20,14', 0.5); speckle(g, W, H, 900, 0.3); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.lit ? new THREE.MeshBasicMaterial({ map: t, color: o.dim || 0xffffff }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.set(x, y, z); m.rotation.y = ry; L.scene.add(m); return m;
}
// televisão: 'static' chiado, 'bars' barras de cor, 'news' noticiário
function tvScreen(L, x, y, z, w, h, ry = 0, mode = 'static') {
  const c = document.createElement('canvas'); c.width = 160; c.height = 100; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; L.scene.add(m); let k = 0; const o = { mode, m };
  const draw = () => { if (o.mode === 'off') { g.fillStyle = '#07090b'; g.fillRect(0, 0, 160, 100); } else if (o.mode === 'bars') { ['#c0c0b4', '#c2ba2a', '#2fb3b0', '#33a84a', '#b344a0', '#c23a2c', '#3044a8'].forEach((q, i) => { g.fillStyle = q; g.fillRect(i * 23, 0, 23, 72); }); g.fillStyle = '#101418'; g.fillRect(0, 72, 160, 28); g.fillStyle = '#efe9dc'; g.font = '800 17px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('SEM SINAL', 80, 92); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * 160, Math.random() * 100, 3, 1); } if (Math.random() < 0.12) { const y0 = Math.random() * 80; g.drawImage(c, 0, y0, 160, 12, rnd(-14, 14), y0, 160, 12); } } else if (o.mode === 'news') { g.fillStyle = '#18354f'; g.fillRect(0, 0, 160, 100); g.fillStyle = '#7a1f2b'; g.beginPath(); g.arc(80, 82, 30, Math.PI, 0); g.fill(); g.fillStyle = '#5a3826'; g.beginPath(); g.arc(80, 38, 17, 0, TAU); g.fill(); g.fillStyle = '#e2b08c'; g.beginPath(); g.ellipse(80, 42, 11, 14, 0, 0, TAU); g.fill(); g.fillStyle = '#d63f27'; g.fillRect(0, 80, 160, 11); g.fillStyle = '#efe9dc'; g.fillRect(0, 91, 160, 9); } else { const d = g.createImageData(160, 100); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 210; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); } t.needsUpdate = true; }; draw();
  L.updaters.push((dt) => { if ((k -= dt) <= 0) { k = 0.09; if (o.mode !== o.last || o.mode === 'static' || o.mode === 'bars') draw(); o.last = o.mode; } }); return o;
}
function newsDesk(L, x, z, broken) { const p = L.part(x, z); p('gloss', 0, 0, 0, 3.6, 0.92, 0.9, '#23384a', { top: 1.03 }); p('gloss', 0, 0.92, 0, 3.9, 0.06, 1.15, '#d9d5c9'); p(broken ? 'plain' : 'glow', 0, 0.5, 0.47, 3.5, 0.06, 0.02, broken ? '#4a1a14' : '#ff5a3a', { ao: 1 }); if (broken) { p('concrete', 1.3, 0.96, 0.1, 0.5, 0.2, 0.4, '#77736b'); p('wood', -1.2, 0.4, 0.5, 1.6, 0.16, 0.06, '#8a6f50', { ry: 0.1 }); } }
const wall3 = (L, x, z, w, h, c, mat = 'plain') => L.g(mat).box(x, 0, z, w, h, 0.2, col(c), { uv: Mat[mat].uvs });
const NIGHT = { hemi: ['#5b7699', '#2a2622', 0.62], fog: ['#0c141d', 0.028], sun: ['#8fb0dc', 0.85, [-0.5, 0.8, 0.35]], sky: ['#0a1524', '#1c2a38', [-0.5, 0.42, 0.35]], disc: '#cfe0ff', rim: '#6f97c4' };
const door = (L, x, z, ry, c = '#6e5a46') => { const p = L.part(x, z, ry); p('wood', 0, 0, 0, 1.3, 2.4, 0.1, c); p('metal', 0.5, 1.1, 0.07, 0.06, 0.06, 0.06, '#c9c2a8'); p('plain', 0, 2.4, 0, 1.5, 0.12, 0.16, '#3a332c'); };
const countR = (G) => G.run.rescued.length;
async function hold(G, sec, label, o = {}) { let t = 0, m = 0; await G.until((dt) => { t += dt * (o.rate ? o.rate() : 1); UI.progress(label, t / sec); if (o.at && o.at[m] && t > o.at[m][0]) o.at[m++][1](); return t >= sec; }); UI.progress(null); }

// ---------- Menu ----------
const MENU_SET = { mood: 'tema', mudo: 1,
  map: ['########', '#......#', '#......#', '#......#', '#......#', '########'], wallH: 3.4, ceil: 3.4, wallMat: 'plaster', wallCol: '#8b9a94', wainsCol: '#3e5f5c', floorMat: 'tile', floorCol: '#8a8c86', quiet: 1, manualFoes: 1, hemi: ['#4e6a78', '#1c1a18', 0.35], fog: ['#070b0d', 0.05], rim: '#4e8f8a', chord: [49, 58.3, 73.4],
  build(L) { const p = L.part(8.8, 3.1, 0); p('wood', 0, 0, 0, 2, 0.7, 0.6, '#6b5138'); p('plain', 0, 0.7, 0, 1.35, 0.95, 0.5, '#17191b'); L.tv = tvScreen(L, 8.8, 1.19, 3.37, 1.16, 0.76, 0, 'bars'); L.lamp(8.8, 1.3, 4.2, '#9fd0d8', 9, 7, { halo: 0, flick: 0.12 }); p('metal', -3.4, 0, -0.4, 1.7, 1.95, 0.55, '#58707a'); L.g('wood').box(12, 0.42, 6.4, 0.6, 0.08, 2.4, col('#8a6c4a'), { bottom: 1 }); sign(L, 'BASE DE AMBULÂNCIAS\nUNIDADE 12', 11.7, 2.45, 2.03, 2.4, 0.7, 0, { bg: '#c8452d' }); const c = L.part(9.9, 5.6, 0.7); c('plain', 0, 0.45, 0, 0.5, 0.05, 0.5, '#b5452e', { bottom: 1 }); c('plain', 0, 0.5, -0.24, 0.5, 0.5, 0.05, '#b5452e'); for (const a of [1, -1]) for (const b of [1, -1]) c('metal', a * 0.2, 0, b * 0.2, 0.04, 0.45, 0.04, '#999'); },
};
Game.goMenu = function () { this.P.place(10.6, 6.4, -2.6); this.P.ch.yaw = Math.atan2(8.8 - 10.6, 3.2 - 6.4); this.P.ch.hold(null); this.P.ch.snap(); const pt = innerWidth < innerHeight; this.shot(pt ? { from: [9.4, 1.5, 9.6], to: [9.2, 1.5, 9.3], look: [9.2, 0.7, 3], t: 14, fov: 48, hand: 0.5 } : { from: [7.2, 1.45, 9.4], to: [7.6, 1.4, 8.9], look: [7.3, 1.15, 3], t: 14, fov: 42, hand: 0.5 }); };

// ---------- Fase 1: metrô ----------
const F1 = {
  map: [
    '################################################################',
    '#S.......b..############r#######################################',
    '#..........%############.#######################################',
    '#....L......############.#######################################',
    '#.t.t.t.t.t.############.#######################################',
    '#...........############.#######################################',
    '#####..#################.#######################################',
    '#####..#################.#######################################',
    '#####..#################.#######################################',
    '#####..#################@#######################################',
    '#.b...p..b..p.....p.....p..b..#####################.....########',
    '#.....L.....V.L......1..L.....#####################..%..########',
    '#b.V..p.....p.....p..b..p...!.######...############.....########',
    '#.............................######.+.############...x.#####X##',
    '#T..........................................L.......L.........##',
    '#...........................P........r....................r...##',
    '################################################################'],
  h: (x, z) => { const c = x / 2, r = z / 2; if (r < 6) return 4; if (r < 10 && c < 12) return 4 - (r - 6); if (r < 14 && c < 31) return 0; if (c < 23) return 0; if (c < 25) return -(c - 23) / 2; return -1; },
  wallTopY: 8, wallBase: -1.6, ceil: (x, z) => z < 19.5 && x < 24 ? 8 : x < 60 ? 4.6 : 3.4, wallMat: 'tile', wallCol: '#c3cdc4', wainsCol: '#2f6f6a', floorMat: 'tile', floorCol: '#8f9590', pillarCol: '#b7c2bb', lampCol: '#d9f0e8', lampI: 18, torch: 1, caio: 'caioDia1', quiet: 1, noDrop: 1,
  hemi: ['#6d8c8c', '#25211d', 0.34], fog: ['#070c0d', 0.045], rim: '#5f9a94', chord: [49, 58.3, 69.3], wind: 0.05, victims: ['Dona Célia', 'Marcos'], yaw: 0.6,
  build(L) {
    // trem parado
    const p = L.part(20, 29.6, 0, 0); for (const x of [-9.4, 9.4]) { p('gloss', x, -0.2, 0, 18.4, 1.1, 2.9, '#c9ccc8'); p('gloss', x, 0.9, 0, 18.4, 0.28, 2.92, '#c8452d'); p('gloss', x, 1.18, 0, 18.4, 0.95, 2.86, '#12181b', { ao: 1 }); p('gloss', x, 2.13, 0, 18.4, 0.6, 2.9, '#c9ccc8', { top: 0.97 }); for (let i = -4; i < 5; i++) p('gloss', x + i * 2.1, 0.5, 0, 0.16, 1.9, 2.95, '#a9aeac'); }
    L.solid(20, 29.6, 38, 3.2, 3); L.lamp(12, 1.6, 27.4, '#bfe0d8', 9, 8, { halo: 0, flick: 0.3 });
    for (const z of [29, 30.4]) L.g('metal').box(88, -1, z, 76, 0.12, 0.09, col('#a09a90')); for (let i = 0; i < 48; i++) L.g('wood').box(50.6 + i * 1.6, -1, 29.7, 0.3, 0.06, 2.4, col('#5b4a3a'), {});
    L.g('hazard').box(30, 0, 27.7, 58, 0.02, 0.28, [1, 1, 1], { ao: 1 }); sign(L, 'METRÔ CENTRAL', 12, 6.6, 2.05, 5, 0.9, 0, { bg: '#1f6f68' }); sign(L, 'CENTRAL', 22, 2.9, 20.05, 3.4, 0.6, 0, { bg: '#1f6f68' }); sign(L, 'CENTRAL', 46, 2.9, 20.05, 3.4, 0.6, 0, { bg: '#1f6f68' }); sign(L, 'SAÍDA DE EMERGÊNCIA', 122, 2.0, 25.95, 2.6, 0.5, Math.PI, { bg: '#2f8f4a', lit: 1 });
    const X = L.at.X[0]; for (let i = 0; i < 9; i++) L.g('metal').box(X.x, -0.8 + i * 0.45, X.z - 0.5, 0.7, 0.05, 0.05, col('#c0b48e')); L.lamp(X.x, 2.4, X.z + 0.6, '#9fffb8', 14, 8, { halo: 1 });
    for (const [x, z] of [[17, 25], [33, 21.5], [41, 26], [70, 29], [9, 9]]) body(L, x, z);
  },
  steps: [
    { run: async (G, L) => {
      UI.goal('Encontre os feridos na plataforma'); G.goal('Encontre os feridos na plataforma', 'V'); G.radio([['central', 'Unidade 12, a polícia perdeu contato com quem estava aí embaixo. Cuidado.'], ['caio', 'Entendido. Descendo.']]);
      UI.tip('Arraste à esquerda para andar e à direita para olhar.', 8);
      await G.reach('V', 7); UI.tip('Chegue perto e segure o botão vermelho para tratar um ferido.');
      await G.until(() => { UI.goal(`Trate os feridos (${countR(G)} de 2)`); const l = G.inter.find((i) => i.victim); G.goalAt = l ? () => l : null; return countR(G) >= 2; });
    } },
    { cp: 1, at: [26, 24], run: async (G, L) => {
      const m = L.at[1][0]; const man = G.actor('homem', { ...ZL.recent[0], infected: 0, jaw: 0, mordido: 1, stubble: 1, skin: 'b' }, m.x, m.z, 2.6, 'lie').infectar({ ...ZL.recent[0], mordido: 1 }); man.olhos = 1; G.goal('Verifique o homem caído', m); await G.use({ at: m, label: 'Verificar o pulso', hold: 2, act: 'kneel' });
      const P = G.P; P.place(m.x + 0.95, m.z + 0.3, 0); P.ch.face(m.x, m.z); G.state = 'talk'; UI.mode('talk'); P.ch.stance = 'kneel'; P.ch.snap(); G.shot({ from: [m.x - 1.5, 1.5, m.z + 2], to: [m.x - 1.2, 1.35, m.z + 1.8], look: [m.x + 0.5, 0.6, m.z], t: 6 });
      await G.say('caio', 'Sem pulso. Sem resposta. Hora do óbito, vinte e quarenta e um.'); P.ch.stance = null; P.ch.yaw += Math.PI; await G.wait(1.1); await G.transforma(man, 'Eu conferi. Não tinha pulso.'); Au.tense(1); if (!G.actors.homem) return;
      man.face(P.pos.x, P.pos.z); P.ch.face(man.pos.x, man.pos.z); { const l = dist2(man.pos.x, man.pos.z, P.pos.x, P.pos.z), k = Math.max(0, 1 - 0.62 / l), a = [man.pos.x, man.pos.z]; const c0 = { x: (man.pos.x + P.pos.x) / 2, z: (man.pos.z + P.pos.z) / 2 }, sd = G.side(man.pos, P.pos, 2); G.shot({ from: [c0.x + sd.x * 2, 1.5, c0.z + sd.z * 2], to: [c0.x + sd.x * 1.6, 1.45, c0.z + sd.z * 1.6], look: [c0.x, 1.2, c0.z], t: 2, hand: 3, fov: 42 }); man.do('bite', 1.5); let t = 0; await G.until((dt) => { t += dt; const q = G.skipping ? 1 : clamp(t / 0.32); man.pos.x = lerp(a[0], P.pos.x, k * q); man.pos.z = lerp(a[1], P.pos.z, k * q); return q >= 1; }); }
      G.shake = 1.2; Au.play('sting'); Au.play('bite'); G.fx.burst(P.pos.x, 1.35, P.pos.z, 26, '#5a0d10', 3); P.ch.do('hit', 0.9); await G.wait(0.9); P.ch.do('throw', 0.6); await G.wait(0.3); Au.play('hit'); G.shake = 0.6; { const a = [man.pos.x, man.pos.z], ux = Math.sin(P.ch.yaw), uz = Math.cos(P.ch.yaw); man.do('hit', 0.9); let t = 0; await G.until((dt) => { t += dt; const q = G.skipping ? 1 : smooth(t / 0.45); const X = a[0] + ux * 1.3 * q, Z = a[1] + uz * 1.3 * q; if (L.free(X, Z)) { man.pos.x = X; man.pos.z = Z; } return q >= 1; }); } await G.wait(0.3);
      await G.talk([['caio', 'Não, não, não... Você não tinha pulso!']], { noFace: 1 }); G.dropActor('homem'); const e = G.spawn('recent', man.pos.x, man.pos.z, { hunt: true, look: man.look }); e.ch.yaw = man.yaw; e.stunT = 1.6; P.hp = 70; P.bit = 30; P.place(m.x + 2.4, m.z + 1, 1.57);
      G.goal('Fuja pelos trilhos', 'P'); UI.tip('Puxe a alavanca até o fim para correr. O botão de seta esquiva.'); const a = L.at['@'][0]; for (let i = 0; i < 3; i++) G.spawn('recent', a.x, a.z - i * 2, { hunt: true });
      await G.use({ at: 'P', r: 2.4, label: 'Pegar o pé de cabra' }); G.run.inv.pipe = true; Au.play('clank'); UI.toast('Pé de cabra'); UI.tip('Toque no botão grande para golpear. O terceiro golpe derruba.');
    }, skip: (G) => { G.run.inv.pipe = true; } },
    { cp: 1, at: [66, 29.5], yaw: 1.57, run: async (G, L) => {
      G.goal('Siga o túnel até a saída de emergência', 'X'); G.radio([['central', 'Unidade 12? Caio? A base... eles entraram na base. Não volte para cá.']]); await G.until(() => G.P.pos.x > 96); for (const p of [[106, 21], [110, 23]]) G.spawn('recent', ...p, { hunt: true }); Au.play('growl');
      await G.use({ at: 'X', label: 'Subir a escada', r: 2.3 }); await G.until(() => true); G.foes.forEach((f) => { f.ch.mesh.visible = false; f.dead = 20; }); UI.fade(true); Au.tense(0); await G.wait(0.9); G.P.ch.look = 0; const X = L.at.X[0]; G.P.place(X.x - 0.2, X.z + 1.2, Math.PI); G.P.ch.stance = 'floor'; G.P.ch.hold(null); G.P.ch.snap(); G.state = 'talk'; UI.mode('talk'); G.L.hemi.intensity = 1.1; G.L.hemi.color.set('#e8c49a'); G.shot({ from: [X.x - 2.4, 0.6, X.z + 2.2], to: [X.x - 2, 0.55, X.z + 2.1], look: [X.x - 0.2, -0.3, X.z + 1.2], t: 12 }); UI.fade(false);
      await G.say('caio', 'Febre. Confusão. Manchas na pele. É o que a TV disse.'); await G.say('caio', 'Sete horas... nada. Nem febre.'); await G.say('narr', 'A manhã chegou. Caio continuava sendo Caio.');
    } },
  ],
};

// ---------- Fase 2: cidade ----------
const F2 = {
  outdoor: 1, seed: 5, floorMat: 'asphalt', floorCol: '#7d7f82', alt: { ',': ['stone', '#a5a198'] }, lampCol: '#ffc27a',
  map: [
    '##################################################',
    '#S,,,,l,,,,,##########l,,,,########%..#####...@###',
    '#.+.c.......##########..c.....v...#...#####......#',
    '#...............l..........................c...l.#',
    '#..y...............C...c.........x..............C#',
    '#.....x....c.....j...C.....j.................v...#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,C,,,,,,,,#',
    '####..l..#####################..l..######..l..####',
    '####.....#%..........#########.....######.....####',
    '####..v..#...f.f..!..#########..c..######..C..####',
    '####...C.....f.f...R..........C.........C.....####',
    '####................k.##########..#######.....####',
    '####.....######..#############.....######..v..####',
    '####..l..######..#############..l..######..l..####',
    '#@,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '#....C....l......C.......C....l......c......l....#',
    '#..c..........o....BBBBBB..C......1......x....R..#',
    '#................C.BBBBBB......................@.#',
    '#.......v....l.....C...C....C.....l..j.j.j..l....#',
    '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
    '######..l..################..l..#########.....####',
    '######V....################.....#########..2..####',
    '######..c..################..V..#########.....####',
    '######.*...################.!%..#########..A..####',
    '##################################################'],
  hemi: ['#cdbba4', '#5e5148', 1.5], sun: ['#ffc48a', 2.4, [-0.7, 0.42, 0.45]], fog: ['#8f7d6a', 0.017], sky: ['#6b7480', '#c69a70', [-0.7, 0.2, 0.45]], disc: '#ffb873', skyline: 1, rim: '#c79a6a', chord: [55, 65.4, 82.4], wind: 0.08, exposure: 1.2, victims: ['Seu Anselmo', 'Rafaela'], yaw: 1.2,
  legend: { B: () => {} },
  build(L) {
    const B = L.at.B, cx = (B[0].x + B[5].x) / 2, cz = B[0].z + 1, p = L.part(cx, cz); p('gloss', 0, 0.35, 0, 11.6, 1.2, 2.7, '#e0a02e'); p('gloss', 0, 1.55, 0, 11.4, 0.95, 2.6, '#161c20', { ao: 1 }); p('gloss', 0, 2.5, 0, 11.6, 0.4, 2.7, '#e0a02e', { top: 0.98 }); for (let i = -5; i < 6; i++) p('gloss', i * 1.1, 1.5, 0, 0.12, 1.05, 2.68, '#c98c22'); p('plain', 0, 0.9, 0, 11.64, 0.14, 2.74, '#efe9dc', { ao: 1 }); for (const a of [-3.8, 3.6]) for (const s of [1, -1]) L.cyl('plain', cx + a, 0.48, cz + s * 1.2, 0.48, 0.35, '#141416', { lie: 1, rx: Math.PI / 2 }); L.solid(cx, cz, 11.7, 2.8, 2.9); L.busY = 2.9; L.bus = { x: cx, z: cz };
    const a = L.at[1][0]; car(L, a.x, a.z, 0.3, '#b03326'); const A = L.at.A[0]; door(L, A.x, A.z + 0.9, Math.PI, '#5b3b2c'); L.lamp(A.x, 3, A.z + 0.2, '#ffd9a0', 20, 9); sign(L, 'EDIFÍCIO MARÉ ALTA', A.x, 3.2, A.z + 0.94, 3, 0.45, Math.PI, { bg: '#4a3a2e' }); sign(L, 'PORTO REAL\nCENTRO', 2.05, 3.6, 12, 3, 1.3, Math.PI / 2, { bg: '#2b5d4a' }); sign(L, 'BLOQUEIO MILITAR', 7, 2.2, 7.4, 2.4, 0.6, 0, { bg: '#b9a23a', fg: '#1b1a18', old: 1 });
    for (const [x, z] of [[33, 9], [60, 13], [12, 25], [84, 30], [50, 37]]) body(L, x, z); L.fires = [{ x: 23, y: 0.9, z: 11, s: 0.9 }, { x: 81, y: 0.9, z: 7.5, s: 1.1 }]; L.lamp(23, 1.6, 11, '#ff8a3c', 20, 10, { fire: 1 });
  },
  steps: [
    { run: async (G, L) => {
      const N = G.actor('nina', 'nina', L.bus.x, L.bus.z, 0, null, { y: L.busY }); G.npcs[G.npcs.length - 1].air = 1; N.pos.y = L.busY; G.goal('Atravesse o centro até o apartamento de Lia', L.bus); G.radio([['caio', 'As pontes estão fechadas. Se a Lia está viva, está em casa ou no laboratório. Começo pela casa.']]);
      UI.tip('Os Cinzentos são lentos e andam em grupo. Agache ou jogue garrafas para distrair.', 9); G.run.inv.bottle = Math.max(2, G.run.inv.bottle);
      await G.until(() => dist2(G.P.pos.x, G.P.pos.z, L.bus.x, L.bus.z) < 19); await G.talk([['nina', 'Ei! Você aí! Socorro... e fala baixo!', async () => { N.face(G.P.pos.x, G.P.pos.z); G.P.ch.face(N.pos.x, N.pos.z); G.frameOn('nina', 'caio'); }], ['caio', 'Quantos são?'], ['nina', 'O suficiente para eu morar em cima deste ônibus desde ontem.']], { noFace: 1 });
      const c = await UI.choice('Como tirar Nina de cima do ônibus?', ['Fazer barulho', 'Disparar o alarme do carro vermelho e atrair todos para longe.'], ['Abrir caminho lutando', 'Enfrentar o grupo em volta do ônibus.']); G.run.flags.nina = c;
      const near = () => G.foes.filter((f) => !f.dead && dist2(f.pos.x, f.pos.z, L.bus.x, L.bus.z) < 9);
      if (c === 0) { G.goal('Dispare o alarme do carro vermelho', 1); G.goalAt = () => L.at[1][0]; await G.use({ at: L.at[1][0], r: 2.6, label: 'Disparar o alarme', hold: 1 }); const a = L.at[1][0]; G.radio([['nina', 'Está funcionando! Sai daí e dá a volta!']]); let t = 0, n = 0; L.updaters.push((dt) => { if ((t -= dt) <= 0 && n++ < 9) { t = 1.6; Au.play('alarm', a.x, a.z); G.noise(a.x, a.z, 44, 'alarm'); } }); L.lamp(a.x, 1.2, a.z + 1.8, '#ff9a3c', 26, 10, { spin: 9 }); G.goal('Volte ao ônibus sem ser visto', L.bus); await G.wait(3); }
      else { G.goal('Limpe a área em volta do ônibus', L.bus); await G.until(() => near().length <= 1); }
      G.goal('Ajude Nina a descer', L.bus); await G.use({ at: { x: L.bus.x, z: L.bus.z + 2 }, r: 3.6, label: 'Ajudar Nina a descer', hold: 1 });
      const n = G.npcs.find((q) => q.name === 'nina'); n.air = 0; n.ch.pos.set(G.P.pos.x + 1.2, 0, G.P.pos.z + 0.6); const q = L.nearest(n.ch.pos.x, n.ch.pos.z); n.ch.pos.set(q.x, 0, q.z); G.foes.forEach((f) => { if (dist2(f.pos.x, f.pos.z, q.x, q.z) < 8) f.stunT = 3; });
      await G.talk([['nina', 'Você foi mordido. Eu vi a faixa.'], ['caio', 'Faz vinte horas.'], ['nina', 'Ninguém dura vinte horas.'], ['caio', 'Eu sei. Preciso chegar à casa da minha irmã. Ela entende disso.'], ['nina', 'Eu entrego nessa rua há seis anos. Vem, eu mostro o caminho.']]);
    }, skip: (G, L) => { if (!G.actors.nina) G.actor('nina', 'nina', L.bus.x, L.bus.z + 4, 0); } },
    { cp: 1, at: [44, 37], yaw: 1.57, run: async (G, L) => {
      G.ally('nina'); G.goal('Chegue ao Edifício Maré Alta', 'A'); await G.reach(2, 9); const A = L.at[2][0]; for (let i = 0; i < 3; i++) G.spawn('recent', A.x - 3 + i * 2, A.z - 5, { hunt: true }); Au.play('growl'); G.radio([['nina', 'Atrás de você! Esses ainda correm!']]); G.goal('Derrube os infectados na entrada', 'A'); await G.until(() => !G.foes.some((f) => !f.dead && f.type === 'recent' && dist2(f.pos.x, f.pos.z, A.x, A.z) < 18)); G.goal('Entre no prédio', 'A'); await G.use({ at: 'A', label: 'Entrar', r: 2.3 });
    } },
  ],
};
const F2B = {
  map: ['##########', '#f..#....#', '#...#.1..#', '#........#', '#...#....#', '##.###.###', '#....+...#', '#S.......#', '##########'], wallH: 3, ceil: 3, wallMat: 'plaster', wallCol: '#c9b99c', wainsCol: '#8a6b52', wainsH: 0.9, floorMat: 'wood', floorCol: '#a88868', torch: 1, quiet: 1, noDrop: 1, hemi: ['#8a7a66', '#3a2f26', 0.6], fog: ['#1a1410', 0.03], rim: '#c79a6a', chord: [58.3, 73.4, 87.3], yaw: 1.57,
  build(L) {
    const p = L.part(4, 9, 0); L.g('plain').box(15, 0, 3, 1.6, 0.45, 3.2, col('#6e7f8e')); L.g('plain').box(15, 0.45, 3, 1.5, 0.22, 3.1, col('#d9d2c2')); L.g('plain').box(15, 0.62, 3.6, 1.55, 0.1, 1.9, col('#4d7a74')); L.solid(15, 3, 1.6, 3.2, 0.7);
    const q = L.at[1][0]; L.g('wood').box(q.x, 0, q.z - 1.2, 1.5, 0.75, 0.5, col('#7c5a3c')); L.g('plain').box(q.x, 0.75, q.z - 1.2, 0.32, 0.09, 0.24, col('#26282b')); L.g('glow').box(q.x + 0.1, 0.84, q.z - 1.15, 0.03, 0.02, 0.03, col('#ff3a22')); L.solid(q.x, q.z - 1.2, 1.5, 0.5, 0.8); L.lamp(q.x, 1.1, q.z - 0.9, '#ff5a3a', 5, 5, { spin: 4, halo: 0.5 });
    L.g('plain').box(15, 0, 14.3, 2.6, 0.42, 1, col('#7a4a3c')); L.g('plain').box(15, 0.42, 14.7, 2.6, 0.5, 0.25, col('#7a4a3c')); L.solid(15, 14.4, 2.6, 1, 0.9); sign(L, 'Lia + Caio, 2001', 6, 1.7, 2.03, 0.7, 0.5, 0, { bg: '#e8dcc0', fg: '#5a4636' }); L.lamp(6, 2.5, 13, '#ffcf96', 16, 9); L.lamp(4, 2.4, 5, '#ffb873', 10, 8, { halo: 0.8 }); for (let i = 0; i < 22; i++) L.g('plain').box(5 + rnd(0, 7), 0.005, 3 + rnd(0, 6), 0.2, 0.006, 0.28, col('#e6e0d0'), { ry: rnd(3), ao: 1 });
  },
  run: async (G, L) => {
    G.actor('nina', 'nina', 4.6, 14, 1.57); const n = G.npcs[0]; n.fixed = false; n.cd = 0; G.follow = n; G.goal('Procure por Lia', 1); G.radio([['caio', 'Lia? Sou eu.'], ['nina', 'A porta estava aberta, Caio.']]);
    await G.use({ at: 1, r: 2.2, label: 'Ouvir a secretária eletrônica' }); Au.play('static'); await G.talk([['lia', 'Caio, se a TV falou do vírus, é tarde para eu explicar direito.', null, 1], ['lia', 'Não confie no Áurea. Procure um rádio, 7.120, toda noite às nove.', null, 1], ['caio', '7.120. Preciso de um rádio de verdade.'], ['nina', 'Conheço um velho que conserta tudo. Ele tem uma oficina e um rádio do tamanho de uma geladeira.']], { noFace: 1 });
    Au.play('bang'); G.goal('Saia do apartamento', 'S'); const s = L.at.S[0]; G.spawn('recent', s.x + 1, s.z, { hunt: true }); G.spawn('recent', s.x + 6, s.z, { hunt: true }); G.radio([['nina', 'Alguém subiu a escada atrás da gente!']]); await G.until(() => G.alive() === 0); await G.use({ at: 'S', label: 'Sair', r: 2.2 });
  },
};

// ---------- Fases 3 e 7: oficina de Bento ----------
const WORKMAP = [
  '##################################################',
  '#@....l.......#######....l.....c....#####..l....@#',
  '#...c.....C...#######...............#####...1....#',
  '#......R......#######..C.....C......#####....C...#',
  '#...%.........#######.........l..........v.......#',
  '#..l....c.........l......................C...l...#',
  '####....#######.....................#####........#',
  '####....#######..WWWWWWDWWWWWW..c...#####..c.....#',
  '####..v.#######..Wf.k........W......##########..##',
  '#+......#######..W...........W.l....##########..##',
  '#...l............W......B....E...........l.......#',
  '#.......x........W...........W.....C.........v...#',
  '####....#######..Wf......M...W...c..#####....R...#',
  '####..l.#######..W.......N...W......#####...l....#',
  '####....#######..WWWWWWIWWWWWW......#####..2.....#',
  '#%.........C......l...........l.....#####....*...#',
  '#..C....l.................................C......#',
  '#....V..........v......c.......C...l.......%.....#',
  '#######..l..#######......########......##########',
  '#######.....#######..l...########..l...##########',
  '#######..c..#######......########......##########',
  '#######.3...#######...!..########.V....##########',
  '#@.........................................l....@#',
  '#....l....x.....C.....l......C........c.........*#',
  '##################################################'];
function workBuild(L) {
  const c = L.part(47, 21, 0); // interior: x 36..57, z 16..27
  car(L, 41.5, 23.5, 0.15, '#8a6b32'); c('wood', 8, 0, 4, 2.6, 0.85, 0.8, '#8d6d48'); L.solid(55, 25, 2.6, 0.9, 0.9); c('metal', 8, 0.85, 3.9, 0.5, 0.3, 0.4, '#a33a2c');
  L.g('plain').box(50, 0, 17, 2.2, 0.8, 0.7, col('#5a4632')); L.solid(50, 17, 2.2, 0.8, 0.8); L.g('metal').box(50, 0.8, 16.9, 1.5, 0.75, 0.45, col('#4d5a4c')); for (let i = 0; i < 4; i++) L.g('glow').box(49.5 + i * 0.32, 1.3, 17.13, 0.13, 0.13, 0.02, col(i % 2 ? '#ffb347' : '#5fd0b8'), { ao: 1 });
  L.radioAt = { x: 50, z: 18.2 }; sign(L, 'OFICINA DO BENTO', 47, 4.9, 13.9, 6, 1, Math.PI, { bg: '#7a3420', old: 1 }); sign(L, 'OFICINA DO BENTO', 47, 4.9, 30.1, 6, 1, 0, { bg: '#7a3420', old: 1 });
  for (let i = 0; i < 5; i++) L.g('wood').box(38 + i * 4.6, 4, 21, 0.25, 0.25, 16, col('#6b5138'), { bottom: 1 }); L.workLamps = [L.lamp(42, 3.6, 21, '#ffcf8a', 30, 13), L.lamp(51, 3.6, 22, '#ffcf8a', 30, 13)]; for (const x of [42, 51]) L.g('glow').box(x, 3.68, 21.5, 0.3, 0.1, 0.3, col('#ffd9a0'), { bottom: 1 });
}
const WORK = { outdoor: 1, seed: 11, map: WORKMAP, lowH: 4.2, lowMat: 'brick', lowCol: '#b58a6c', floorMat: 'asphalt', floorCol: '#6f7276', build: workBuild, camDist: 3 };
const gates3 = (G) => [G.gate('D', true, 2.2, 340), G.gate('I', true, 2.2, 340), G.gate('E', false, 2.2, 340)];
const F3 = { ...WORK, ...NIGHT, torch: 1, skyline: 1, chord: [51.9, 61.7, 77.8], victims: ['Tião', 'Iara'], yaw: 0,
  map: WORKMAP.map((r, i) => i === 23 ? '#....l....x.....C.....l....S.C........c.........*#' : r),
  steps: [
    { run: async (G, L) => {
      const B = L.at.B[0]; G.actor('bento', 'bento', B.x, B.z, 0, 'cross'); G.actor('nina', 'nina', L.at.S[0].x + 1.4, L.at.S[0].z, Math.PI); G.ally('nina'); G.P.yaw = Math.PI; G.goal('Chegue à oficina de Bento', 'B'); await G.reach('B', 4.5);
      await G.talk([['bento', 'Nina! Achei que eu ia ter que comer sozinho o resto da vida.'], ['nina', 'Bento, este é o Caio. Ele precisa ouvir uma frequência. 7.120.'], ['bento', 'O rádio está aqui. Falta energia, falta antena e falta bateria. Fora isso, está perfeito.'], ['bento', 'Tome. Era do meu cunhado. Faz mais barulho do que eu gostaria.', async () => { const v = G.run.inv; v.gun = true; v.clip = 8; v.ammo = Math.max(v.ammo, 12); UI.hud(); Au.play('reload'); }], ['caio', 'Eu salvo gente. Não atiro nela.'], ['bento', 'Então use para voltar vivo e continuar salvando.']]); UI.tip('O botão de mira atira e trava no alvo mais próximo. Tiros atraem infectados de longe.', 8);
    }, skip: (G, L) => { const B = L.at.B[0]; if (!G.actors.bento) G.actor('bento', 'bento', B.x, B.z, 0, 'cross'); const v = G.run.inv; if (!v.gun) { v.gun = true; v.clip = 8; v.ammo = Math.max(8, v.ammo); } if (!G.actors.nina) G.actor('nina', 'nina', B.x + 2, B.z + 2, 0); } },
    { cp: 1, at: 'N', yaw: 0, run: async (G, L) => {
      if (G.actors.nina) G.ally('nina'); const it = [[1, 'o gerador', (p, x, z) => { p('metal', 0, 0, 0, 0.9, 0.6, 0.6, '#c8452d'); p('metal', 0, 0.6, 0, 0.7, 0.12, 0.4, '#333'); }], [2, 'a antena', (p) => { p('metal', 0, 0, 0, 0.08, 2.4, 0.08, '#c9ccd0'); for (let i = 0; i < 5; i++) p('metal', 0, 1 + i * 0.3, 0, 1.4 - i * 0.2, 0.03, 0.03, '#c9ccd0'); }], [3, 'a bateria', (p) => { p('plain', 0, 0, 0, 0.5, 0.3, 0.3, '#23282c'); p('glow', 0.1, 0.3, 0, 0.06, 0.04, 0.06, '#ff5a3a'); p('glow', -0.1, 0.3, 0, 0.06, 0.04, 0.06, '#5a9aff'); }]]; let got = 0; const left = new Set([1, 2, 3]);
      for (const [k, nm, f] of it) { const a = L.at[k][0]; let m = k === 1 && Obj.solto('gerador', 1.25); if (m) L.scene.add(m); else m = L.mesh('gloss', (g) => { const p = (mm, x, y, z, w, h, d, c, o = {}) => g.box(x, y, z, w, h, d, col(c), { bottom: 1, ...o }); f(p); }); m.position.set(a.x, 0, a.z); L.lamp(a.x, 1.6, a.z, '#ffd9a0', 10, 7, { halo: 1.2 }); G.addUse({ at: a, r: 2.2, label: `Pegar ${nm}`, hold: 1.2, once: true, fn: () => { m.visible = false; got++; left.delete(k); Au.play('ok'); UI.toast(`Você pegou ${nm}`); G.noise(a.x, a.z, 12); } }); }
      await G.until(() => { UI.goal(`Encontre gerador, antena e bateria (${got} de 3)`); G.goalAt = () => { let b = null, d = 1e9; for (const k of left) { const a = L.at[k][0], q = dist2(a.x, a.z, G.P.pos.x, G.P.pos.z); if (q < d) { d = q; b = a; } } return b; }; return got >= 3; }); G.goal('Volte à oficina', 'B'); await G.reach('B', 4);
    } },
    { cp: 1, at: 'N', yaw: Math.PI, run: async (G, L) => {
      G.foes.forEach((f) => { if (dist2(f.pos.x, f.pos.z, 47, 22) < 16) { f.dead = 20; } }); const r = L.radioAt; if (G.follow) { G.follow.fixed = true; G.follow.ch.set(r.x - 1.8, 0, r.z + 0.6, 2.4); G.follow = null; } G.npcs.find((n) => n.name === 'bento').ch.set(r.x + 1.5, 0, r.z + 0.2, -2.2); G.P.place(r.x - 0.2, r.z + 0.6, Math.PI); G.shot({ from: [r.x + 2.8, 1.9, r.z + 3], to: [r.x + 2.2, 1.7, r.z + 2.4], look: [r.x, 1.2, r.z - 0.8], t: 9 }); G.state = 'talk'; UI.mode('talk'); Au.play('static'); await G.say('narr', 'Nove da noite. 7.120.');
      G.actors.caio.face(r.x, r.z - 1); await G.talk([['lia', 'Aqui é Lia Moreira. Existe uma cura possível. Preciso de três coisas.', async () => { Au.play('static'); }, 1], ['lia', 'A cepa original, a fórmula estável... e o sangue de alguém imune.', null, 1], ['nina', 'Caio... o seu braço.'], ['caio', 'Eu não fiquei doente.'], ['bento', 'Silêncio. Apaguem tudo.', async () => { L.workLamps.forEach((l) => { l.on = false; }); Au.play('ui'); }]], { noFace: 1 });
      const P = G.P; G.shot({ from: [47, 5.5, 34], to: [47, 6.5, 37], look: [47, 0.5, 44], look2: [47, 0.5, 46], t: 5 }); G.state = 'talk'; UI.mode('talk'); const z = []; for (let i = 0; i < 12; i++) { const f = G.spawn('gray', 39.4 + (i % 6) * 1.9, 45 + (i / 6 | 0) * 1.6); if (f) { f.ch.yaw = Math.PI; z.push(f); f.ch.speed = 1.2; } } L.updaters.push((dt) => { if (G.state === 'talk') for (const f of z) { f.pos.z -= dt * 1.2; L.collide(f.pos, 0.34, f.pos.y); f.ch.speed = 1.2; f.ch.yaw = Math.PI; f.ch.update(dt); } }); await G.say('narr', 'Lá fora, centenas de infectados caminhavam na direção do som.'); for (const f of z) f.hunt = true; G.state = 'play'; G.cine = null; UI.mode('play'); L.workLamps.forEach((l) => { l.on = true; }); L.holdDone = 1;
      if (G.actors.nina) G.ally('nina'); P.place(47, 24, 0); gates3(G); G.goal('Resista até o amanhecer'); G.goalAt = null; UI.tip('Segure o botão vermelho numa barricada danificada para consertá-la.', 8); G.item('ammo', 54, 21); G.item('med', 39, 26); G.item('molo', 53, 18); G.item('molo', 39, 18.5); G.item('bottle', 45, 18); G.horde({ n: 7, every: 3, types: ['gray', 'gray', 'recent'] });
      await hold(G, 130, 'Amanhecer', { at: [[45, () => { G.hordeOn.n = 9; G.hordeOn.types = ['gray', 'recent']; G.radio([['bento', 'Vêm mais pelo leste!']]); G.item('ammo', 50, 25); }], [90, () => { G.hordeOn.n = 11; G.hordeOn.every = 2; G.item('med', 48, 20); G.radio([['nina', 'Falta pouco! Segura!']]); }]] }); G.hordeOn = null;
      UI.fade(true); await G.wait(0.8); G.foes.forEach((f) => { f.dead = 20; f.ch.mesh.visible = false; }); L.hemi.intensity = 1.5; L.hemi.color.set('#ffd2a0'); L.sun.color.set('#ffb070'); L.sun.intensity = 2.4; UI.fade(false); G.P.place(47, 24, 0); await G.talk([['bento', 'Quem é essa Lia para você?'], ['caio', 'Minha irmã. E ela acabou de pedir o meu sangue.'], ['bento', 'Então comam alguma coisa. A partir de hoje, esta oficina é um abrigo.']]);
    } },
  ] };

// ---------- Fase 4: hospital ----------
const HOSP = { wallMat: 'plaster', wallCol: '#b9c2b8', wainsCol: '#4f7f74', wallH: 3.4, ceil: 3.4, floorMat: 'tile', floorCol: '#9da59c', torch: 1, fleshy: 1, hemi: ['#6f8a7c', '#33201f', 0.34], fog: ['#0d1311', 0.045], rim: '#84a898', lampCol: '#d6f2e2', lampI: 15, chord: [46.2, 55, 65.4], wind: 0.03 };
const F4 = { ...HOSP, deskYaw: Math.PI, victims: ['Dr. Naldo', 'Enf. Solange', 'Kauã'], yaw: 0.8,
  map: [
    '#####################################################',
    '#S....#..h.h.h.#..h.h.h.#......#..f.f.f..#......%####',
    '#.....#........#........#..d...#.........#..n.n..####',
    '#.d......i..O.....i........1...#....O....#...L...####',
    '#..L..#....L...#...L%...#..L...#..L......#.......####',
    '#.....####..#######..#######..#####..#######..#######',
    '#..g.......g..x.........L..x............g......L....#',
    '#...........L.O.........O...........L..g.......O....#',
    '#.....#########..#####..########..#####..########..##',
    '#.....#..h..h.#..#...#..#......#..#...#..#......#..##',
    '#..V..#.......#..#.+.#..#..V...#..#.2.#..#..*...#..##',
    '#..g..#..z.L..O.....................#....#......#..##',
    '#..L..#.......#..#.!.#..#..L..z#..#.L.#..#..V.L.#..##',
    '#z....#..h..h.#..##.##..##..####..##.##..##..####..##',
    '#######.......#................L................L..E#',
    '#######.......L..z....O.......z.......O......z......#',
    '#####################################################'],
  build(L) { sign(L, 'HOSPITAL SANTA AURORA', 6, 2.6, 2.03, 4.6, 0.6, 0, { bg: '#e9e4d8', fg: '#a33020' }); const E = L.at.E[0]; L.g('gloss').box(E.x + 0.9, 0, E.z, 0.1, 2.5, 1.8, col('#aab0b0')); L.lamp(E.x, 2.6, E.z, '#ff5a3a', 12, 7, { halo: 0.8 }); const a = L.at[1][0]; L.g('plain').box(a.x, 0, a.z, 0.3, 0.25, 0.2, col('#1a1c1f')); L.g('glow').box(a.x + 0.1, 0.25, a.z, 0.04, 0.03, 0.04, col('#ff3a22')); L.lamp(a.x, 0.7, a.z, '#ff6a4a', 6, 5, { spin: 3, halo: 0.5 }); const c = L.at[2][0]; L.g('metal').box(c.x, 0, c.z - 0.6, 1.4, 0.9, 0.6, col('#8a959a')); L.g('plain').box(c.x, 0.9, c.z - 0.5, 0.14, 0.02, 0.09, col('#efe9dc')); L.solid(c.x, c.z - 0.6, 1.4, 0.6, 0.9); const r = L.rng; for (let i = 0; i < 46; i++) { const x = 3 + r() * 98, z = 11.2 + r() * 5; if (L.cellWall(x / 2 | 0, z / 2 | 0)) continue; L.g('flesh').add(new THREE.SphereGeometry(1, 8, 5), [0.75, 0.65, 0.65], new THREE.Matrix4().compose(new V3(x, 0, z), new THREE.Quaternion(), new V3(0.4 + r() * 0.8, 0.07 + r() * 0.06, 0.4 + r() * 0.8))); } for (const [x, z] of [[13, 22], [45, 13], [90, 21]]) body(L, x, z); },
  steps: [
    { run: async (G, L) => {
      G.goal('Encontre a câmera de Davi', 1); G.radio([['caio', 'O hospital do noticiário. Não tem um som aqui dentro.'], ['bento', 'Se não tem som, não faça nenhum. O paciente zero estaria no subsolo.']]); UI.tip('Os Ouvintes são cegos e seguem qualquer som. Ande agachado e jogue garrafas.', 9); G.run.inv.bottle = Math.max(3, G.run.inv.bottle); UI.hud();
      await G.use({ at: 1, label: 'Assistir à gravação', r: 2 }); UI.tv({ title: 'Gravação', text: 'Câmera 2, dia 1, 18h40' }); $('tv').classList.add('on'); const D = G.actor('davi', 'davi', 46, 13, -1.57); await G.talk([['davi', 'Está gravando? São seis e quarenta. Ainda não entramos no ar.', async () => { G.shot({ from: [42.5, 1.6, 13.4], to: [42.7, 1.6, 13.2], look: [46, 1.45, 13], t: 9, hand: 2 }); }], ['davi', 'Aqueles homens de cinza chegaram antes de qualquer ambulância. O crachá diz Instituto Áurea.'], ['davi', 'Estão descendo com um paciente numa caixa. Uma caixa. Isso foi antes do primeiro caso.']], { noCam: 1, noFace: 1 }); G.dropActor('davi'); UI.tv(null); await G.talk([['caio', 'Eles já sabiam. Já estavam aqui.']]);
    } },
    { cp: 1, at: 1, run: async (G, L) => { G.goal('Pegue o cartão do subsolo', 2); await G.use({ at: 2, label: 'Pegar o cartão de acesso', hold: 0.8, r: 2 }); Au.play('ok'); UI.toast('Cartão de acesso'); const p = L.at[2][0]; Au.play('glass', p.x - 6, p.z); G.noise(p.x - 4, p.z + 4, 22, 'x'); G.radio([['caio', 'Droga. Eles ouviram isso.']]); G.goal('Chegue ao elevador', 'E'); await G.use({ at: 'E', label: 'Descer ao subsolo', r: 2.2 }); } },
  ] };
const F4B = { ...HOSP, quiet: 1, wallMat: 'concrete', wallCol: '#8d8a84', wainsCol: '#6a3432', wallH: 5, ceil: 5, floorMat: 'concrete', floorCol: '#7f7a74', hemi: ['#a07c76', '#4a2a26', 0.75], fog: ['#140b0b', 0.032], rim: '#b06a60', lampCol: '#ffd6c0', chord: [41.2, 49, 58.3], accent: '#7a2a24', pillarMat: 'concrete', pillarCol: '#8a857e', yaw: 0,
  map: ['######################', '#S...#################', '#.......z............#', '#+..L...........L..+.#', '#.....p...A..p.......#', '#..z..............z..#', '#....................#', '#...D..p..F...p..B...#', '#.......L......L.....#', '#..!.................#', '#.....p......p....!..#', '#..z......E.......z..#', '#...L...........L....#', '#.&......z..........*#', '######################'],
  build(L) { L.cons = ['A', 'B', 'D', 'E'].map((k) => { const p = L.at[k][0]; const q = L.part(p.x, p.z); q('metal', 0, 0, 0, 1.2, 1.3, 0.6, '#59636a'); q('plain', 0, 1.3, 0, 1.1, 0.7, 0.12, '#14181b'); L.solid(p.x, p.z, 1.3, 0.7, 1.6); const s = tvScreen(L, p.x, 1.65, p.z + 0.08, 0.95, 0.56, 0, 'off'); return { ...p, s, on: true, lamp: Object.assign(L.lamp(p.x, 2.3, p.z + 0.3, '#5fd0b8', 9, 7, { halo: 0.8 })) }; }); },
  run: async (G, L) => {
    const F = L.at.F[0]; const B = G.spawn('first', F.x, F.z); let got = 0; G.goal('Colha uma amostra do paciente zero', F); await G.reach('F', 13); await G.talk([['caio', 'Meu Deus. É ele. O Primeiro.'], ['bento', 'Ele enxerga?', null, 1], ['caio', 'Não. Mas ele me ouviu respirar.']], { noFace: 1 }); UI.tip('Ligue um monitor para atrair O Primeiro. Quando ele golpear o aparelho, o choque o deixa atordoado.', 9); B.hear(G.P.pos.x, G.P.pos.z, 8); B.seen = true;
    B.brain = (f, dt, d, toP) => { const P = G.P, c = f.ch; const act = f.con; if (act) { const cd = dist2(act.x, act.z + 1, f.pos.x, f.pos.z); if (cd > 2.1) f.go(dt, act.x, act.z + 1.2, f.def.v * 1.05); else { c.speed = 0; c.face(act.x, act.z); if (!f.sl) { f.sl = 0.65; c.do('slam', 0.95); Au.play('roar', f.pos.x, f.pos.z); } else if ((f.sl -= dt) <= 0) { f.sl = 0; f.con = null; act.on = false; act.s.mode = 'off'; act.lamp.c.set('#ff4a30'); act.ring = 0; act.cd = 26; Au.play('zap', f.pos.x, f.pos.z); Au.play('boom', f.pos.x, f.pos.z); G.shake = 1; f.stun = 8.5; f.hp -= 90; G.fx.burst(act.x, 1.6, act.z, 30, '#9fe0ff', 5); } } return; }
      if (f.st === 'seek') { const nd = dist2(f.nx, f.nz, f.pos.x, f.pos.z); if (d < f.def.reach && f.cd <= 0 && (!P.crouch || d < 1.9)) { c.yaw = toP; f.strike(); } else if (nd > 1.2 && !(c.act && c.act.name === 'slam')) f.go(dt, f.nx, f.nz, f.def.v * (f.lure ? 1 : 0.8)); else { c.speed = 0; if (f.cd <= 0) { f.cd = 2.4; c.do('slam', 0.95); f.hitAt = 0.62; } } } else { c.speed = 0; f.wt -= dt; if (f.wt <= 0) { f.wt = 4; f.nx = f.pos.x + rnd(-7, 7); f.nz = f.pos.z + rnd(-7, 7); if (L.free(f.nx, f.nz)) { f.st = 'seek'; f.mem = 5; } Au.play('click', f.pos.x, f.pos.z); } }
      if (f.hitAt > 0) { f.hitAt -= dt; if (f.hitAt <= 0) f.land(d, toP); } if ((f.snd -= dt) <= 0) { f.snd = 6; Au.play('roar', f.pos.x, f.pos.z); } };
    for (const c of L.cons) { c.use = G.addUse({ at: { x: c.x, z: c.z + 1 }, r: 1.9, label: 'Ligar o monitor', when: () => c.on && !B.con && B.stun <= 0, fn: () => { c.s.mode = 'bars'; c.ring = 5; B.con = c; B.st = 'seek'; Au.play('alarm', c.x, c.z); UI.toast('Monitor ligado. Saia de perto!'); } }); } L.updaters.push((dt) => { for (const c of L.cons) { if (c.ring > 0) { c.k = (c.k || 0) - dt; if (c.k <= 0) { c.k = 1.6; Au.play('alarm', c.x, c.z); } } if (!c.on && (c.cd -= dt) <= 0) { c.on = true; c.lamp.c.set('#5fd0b8'); } } });
    G.addUse({ at: B.pos, r: 2.7, label: 'Colher amostra', hold: 2, act: 'kneel', when: () => B.stun > 0.3, fn: () => { got++; Au.play('ok'); G.fx.burst(B.pos.x, 1.4, B.pos.z, 16, '#6a1014', 3); B.stun = Math.min(B.stun, 0.6); UI.toast(`Amostra ${got} de 3`); } }); L.updaters.push(() => { const i = G.inter.find((q) => q.label === 'Colher amostra'); if (i) { i.x = B.pos.x; i.z = B.pos.z; } });
    await G.until(() => { UI.goal(B.stun > 0 ? 'Agora! Colha a amostra' : `Atraia O Primeiro com os monitores (${got} de 3 amostras)`); G.goalAt = B.stun > 0 ? () => ({ x: B.pos.x, z: B.pos.z, y: 3 }) : () => L.cons.filter((c) => c.on).sort((a, b) => dist2(a.x, a.z, G.P.pos.x, G.P.pos.z) - dist2(b.x, b.z, G.P.pos.x, G.P.pos.z))[0]; if (B.dead) got = 3; return got >= 3; });
    B.stun = 0; B.immune = true; B.brain = null; B.dead = 0.1; B.ch.stance = 'dead'; Au.play('roar'); G.shake = 1; await G.talk([['caio', 'Tenho a cepa original. Descanse, seja lá quem você tenha sido.'], ['bento', 'Volte para casa, rapaz.', null, 1]], { noFace: 1 });
  } };

// ---------- Fase 5: emissora ----------
const F5 = { wallMat: 'plaster', wallCol: '#a29c94', wainsCol: '#3a4f66', wallH: 4, ceil: 4, floorMat: 'tile', floorCol: '#77787c', torch: 1, hemi: ['#7486a0', '#2b2420', 0.4], fog: ['#0c1016', 0.034], rim: '#7f9cc4', lampCol: '#ffe6c0', lampI: 18, chord: [55, 65.4, 77.8], accent: '#b7472f', pillarMat: 'concrete', dark: 1, victims: ['Seu Osmar', 'Bia'], yaw: 1.2,
  map: [
    '##################################################',
    '#S.....#####..f.f.f.##............####.....#######',
    '#...L..#####........##..m.m.m.m...####..L..#######',
    '#..d.........C..L...##......2.....####.....#######',
    '#......#####......O.##...L......L.......O..#######',
    '#..+...#####..####..#####..#######.######..#######',
    '#.......r.......R.......L......C......L..C......##',
    '#......................O........................##',
    '#...p....p..##..#########..#########..######..####',
    '#...........##..#...n.n.#.#.........#.#....#..####',
    '#..C.....V..##....L......#...........##.V..#..####',
    '#...L.......##..#.......#.....H......##.L.....####',
    '#...p....p..##..#.*..!..#............##....#..####',
    '#...........##..#########.....K......####.##..####',
    '#######..#####..####........................R.####',
    '#######..............L.........L...........L..####',
    '#######.%..................................%.@####',
    '##############################D###################',
    '#######@.......l..............................@###',
    '#######...y......................c.....l......####',
    '#######..................T...............x....####',
    '#######.....c......................v.........@####',
    '##################################################'],
  noCeil: (r) => r >= 18,
  build(L) { const K = L.at.K[0]; newsDesk(L, K.x, K.z - 3, false); L.solid(K.x, K.z - 3, 3.9, 1.2, 1); sign(L, 'JORNAL DA NOITE', K.x, 2.4, 18.05, 7, 1.6, 0, { bg: '#7a1f2b', bar: '#efe9dc', lit: 1, dim: 0x99958c }); L.lamp(K.x, 3.2, K.z - 1, '#ffe2b8', 32, 13, { halo: 0.6 }); L.lamp(K.x - 6, 3, K.z - 3, '#6fa8ff', 12, 9, { halo: 0.6 }); for (const s of [-1, 1]) { const p = L.part(K.x + s * 4, K.z + 0.5, -s * 0.5); p('metal', 0, 0, 0, 0.1, 1.3, 0.1, '#333'); p('plain', 0, 1.3, 0, 0.4, 0.4, 0.8, '#1b1d20'); } sign(L, 'TV PORTO REAL', 8, 2.9, 2.03, 5, 0.9, 0, { bg: '#1d3f6b', bar: '#d63f27' }); const T = L.at.T[0]; const p = L.part(T.x, T.z); p('gloss', 0, 0.35, 0, 7.6, 1.1, 2.6, '#e8e4da'); p('gloss', 0, 1.45, 0, 7.4, 0.9, 2.5, '#161c20', { ao: 1 }); p('gloss', 0, 2.35, 0, 7.6, 0.4, 2.6, '#e8e4da'); p('plain', 0, 0.9, 0, 7.64, 0.2, 2.64, '#1d3f6b', { ao: 1 }); L.solid(T.x, T.z, 7.8, 2.8, 2.8); L.lamp(T.x + 4.4, 1, T.z, '#ffe6b0', 18, 10); const q = L.at[2][0]; L.lamp(q.x, 1.8, q.z, '#ff6a4a', 8, 6, { spin: 3 }); },
  steps: [
    { run: async (G, L) => {
      L.dk = G.door('D', true, { w: 2, c: '#8a5a32' }); G.goal('Encontre o estúdio do jornal', 'K'); G.radio([['nina', 'Tem gente respondendo do prédio da TV. Doze pessoas, talvez mais.'], ['caio', 'A âncora do jornal. É a voz dela.']]); const K = L.at.K[0]; G.actor('helena', 'helena', K.x, K.z - 4.2, 0); G.actor(null, 'p1', K.x - 4, K.z - 4, 1, 'floor'); G.actor(null, 'p3', K.x + 4, K.z - 5, -1, 'floor'); G.actor(null, 'p2', K.x + 5.4, K.z - 3, -1.6, 'cross'); G.actor(null, 'p5', K.x - 5.2, K.z - 6, 0.8, 'floor');
      const bossF = G.foes.find((f) => f.type === 'shell'); if (bossF) { bossF.gone = true; L.scene.remove(bossF.ch.mesh); } await G.reach({ x: K.x, z: K.z - 1 }, 3.4);
      await G.talk([['helena', 'Se você veio pela comida, só temos café velho.'], ['caio', 'Vim por vocês. Unidade 12.'], ['helena', 'Uma ambulância. Noventa... não, quarenta e um dias atrasada.'], ['helena', 'A torre ainda funciona. O que não existe é energia para ligá-la.'], ['helena', 'Eu mandei o país inteiro trancar a porta. Tem gente que deixou a mãe do lado de fora porque eu falei.'], ['caio', 'E tem gente viva porque você falou.'], ['helena', 'O ônibus da emissora está na garagem. A chave da doca ficou na sala de controle.']]);
    }, skip: (G, L) => { L.dk = G.door('D', true, { w: 2, c: '#8a5a32' }); const K = L.at.K[0]; G.actor('helena', 'helena', K.x, K.z - 4.2, 0); for (const f of G.foes) if (f.type === 'shell') { f.gone = true; L.scene.remove(f.ch.mesh); } } },
    { cp: 1, at: 'K', yaw: Math.PI, run: async (G, L) => { G.goal('Pegue a chave na sala de controle', 2); await G.use({ at: 2, r: 2.2, label: 'Pegar a chave da doca', hold: 0.8 }); UI.toast('Chave da doca'); Au.play('ok'); for (const [t, x, z] of [['recent', 29, 13], ['recent', 31, 15], ['gray', 70, 13], ['gray', 72, 14]]) G.spawn(t, x, z, { hunt: true }); Au.play('growl'); G.goal('Abra a doca', 'D'); await G.use({ at: { x: L.at.D[0].x, z: L.at.D[0].z - 1.6 }, r: 2.4, label: 'Abrir a doca', hold: 1 }); L.dk.open(); G.noise(L.at.D[0].x, L.at.D[0].z, 20, 'd'); } },
    { cp: 1, at: { x: 61, z: 32 }, yaw: 0, run: async (G, L) => {
      L.dk.open(true); const T = L.at.T[0]; G.goal('Proteja o embarque dos sobreviventes', T); G.radio([['helena', 'Todos para o ônibus! Mulheres e crianças... não. Todos. Todos ao mesmo tempo!']]); let n = 0; G.item('ammo', 56, 38); G.item('molo', 60, 42); G.item('med', 48, 38); G.horde({ n: 7, every: 2.6, types: ['recent', 'gray', 'gray'], pts: L.at['@'].filter((p) => p.z > 34) }); const looks = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'crianca'];
      await hold(G, 80, 'Embarque', { at: Array.from({ length: 12 }, (_, i) => [3 + i * 6, () => { const nm = 'pass' + i; G.actor(nm, looks[i % 7], 61, 33, 0); G.walk(nm, [{ x: 61, z: 38 }, { x: T.x + 4.6, z: 38.5 }, { x: T.x + 4.4, z: T.z }], 2.6).then(() => G.dropActor(nm)); }]) }); G.hordeOn = null; G.goal('Entre no ônibus', { x: T.x + 4.6, z: T.z }); await G.use({ at: { x: T.x + 4.3, z: T.z }, r: 2.8, label: 'Entrar no ônibus' }); G.run.flags.helena = true; if (!G.run.rescued.includes('Grupo da emissora')) G.run.rescued.push('Grupo da emissora');
    } },
  ] };

// ---------- Fase 6: Instituto Áurea ----------
const F6 = { wallMat: 'plaster', wallCol: '#d5d9d8', wainsCol: '#b08d3e', wainsH: 0.35, wallH: 4, ceil: 4, floorMat: 'tile', floorCol: '#c4c8c8', torch: 1, hemi: ['#a9bccb', '#4a4a4c', 0.62], fog: ['#1a2228', 0.024], rim: '#9fc4dc', lampCol: '#e8f4ff', lampI: 20, chord: [58.3, 69.3, 87.3], wind: 0.02, accent: '#b08d3e', pillarMat: 'concrete', pillarCol: '#cfd2d0', victims: ['Aline'], yaw: 0,
  map: [
    '####################################################',
    '#S..##############################################.#',
    '#...##############################################.#',
    '#.C.######..%.####....................#######....L.#',
    '#..L######.r..####..d..d..L..d..d.....#######.##.#.#',
    '#.........C...####................G...#######.##.#.#',
    '#.L.######....####..p.....p.....p.....#.......##...#',
    '#...######.*..####....................#.L..G..##.L.#',
    '#..o######.........G......L......L..........d.##...#',
    '#...##########.###........................#...####D#',
    '#.C.##########.###..p.....p.....p...G.#.....+.####.#',
    '#...##########.###....................#.......#....#',
    '#.L....C....L..###..d..d.....d..d..1..#########.H..#',
    '#...##########################################..L..#',
    '#...#%.!######..q.q..#....2....#..q.q.##.......#...#',
    '######..######.......#.........#.....4##.V.f...#...#',
    '######..######....L..#..L...L..#..L...##....L.....H#',
    '######................................................#',
    '######.L...3.......................L..............L..#',
    '######.......####..H...####.....z...####.....#......X#',
    '######################################################'],
  build(L) {
    sign(L, 'INSTITUTO ÁUREA', 56, 2.8, 6.05, 7, 1, 0, { bg: '#cfa94a', fg: '#1b1a18' }); const a = L.at[2][0]; L.lab = a; L.g('glass').box(a.x, 0, 34.1, 17.6, 3.4, 0.08, [1, 1, 1]); L.glass = L.solid(a.x, 34.1, 18, 0.2, 3.4, { see: 1 }); const p = L.part(a.x + 3, a.z - 0.4); p('gloss', 0, 0.8, 0, 3, 0.08, 1, '#e4e8ea', { bottom: 1 }); for (const s of [-1.4, 1.4]) p('metal', s, 0, 0, 0.08, 0.8, 0.9, '#888'); for (let i = 0; i < 6; i++) p('glow', -1.2 + i * 0.4, 0.88, 0.1, 0.07, 0.22, 0.07, ['#5fd0b8', '#ff8a5a', '#8fb8ff'][i % 3], { ao: 0.6 }); p('metal', 0.9, 0.88, -0.2, 0.5, 0.35, 0.3, '#3c4a3e'); L.solid(a.x + 3, a.z - 0.4, 3, 1, 0.9);
    const X = L.at.X[0]; L.lamp(X.x, 3, X.z, '#9fffb8', 18, 9); sign(L, 'TÚNEL DE SERVIÇO', X.x - 1, 3, 39.95, 3, 0.5, Math.PI, { bg: '#2f8f4a', lit: 1 }); const k = L.at[1][0]; L.lamp(k.x, 1.4, k.z, '#ffcf5a', 7, 5); L.g('glow').box(k.x, 0.9, k.z, 0.2, 0.02, 0.12, col('#ffcf5a')); L.g('metal').box(k.x, 0, k.z, 0.5, 0.9, 0.4, col('#888')); L.solid(k.x, k.z, 0.5, 0.4, 0.9);
  },
  steps: [
    { run: async (G, L) => {
      L.sd = G.door('D', true, { c: '#b9bfc2' }); const keep = G.foes; G.goal('Entre pelos túneis de serviço', { x: 31, z: 17 }); G.radio([['nina', 'Estou na portaria com a moto. Vou dar uma volta barulhenta. Você tem uns dez minutos.'], ['caio', 'Cuidado com os homens do Brandt.'], ['nina', 'Eles que tomem cuidado comigo.']]); await G.until(() => G.P.pos.x > 27); G.goal('Pegue o cartão de segurança', 1); UI.tip('Os guardas miram antes de atirar. Saia da linha vermelha, esquive ou chegue por trás.', 8); Au.play('siren', G.P.pos.x + 14, G.P.pos.z);
      await G.use({ at: 1, r: 2.1, label: 'Pegar o cartão de segurança', hold: 0.6 }); Au.play('ok'); UI.toast('Cartão de segurança');
    }, skip: (G, L) => { L.sd = G.door('D', true, { c: '#b9bfc2' }); } },
    { cp: 1, at: 1, run: async (G, L) => {
      G.goal('Abra a porta do laboratório', 'D'); const D = L.at.D[0]; await G.use({ at: { x: D.x, z: D.z - 1.4 }, r: 2.2, label: 'Passar o cartão' }); L.sd.open(); G.run.inv.molo = Math.max(2, G.run.inv.molo); UI.hud(); const l = L.lab; G.goal('Encontre Lia', { x: l.x, z: 35.6 }); G.actor('lia', 'lia', l.x + 1.2, l.z + 1.6, 0); await G.reach({ x: l.x, z: 36 }, 4.5); G.foes.forEach((f) => { if (dist2(f.pos.x, f.pos.z, l.x, 36) < 14) { f.gone = true; L.scene.remove(f.ch.mesh); } });
      G.P.place(l.x + 0.4, 35.3, Math.PI); await G.talk([['lia', 'Caio?'], ['caio', 'Você emagreceu.'], ['lia', 'Você também. Me escuta, não temos tempo.'], ['lia', 'Quando éramos crianças, a mãe nos inscreveu em um teste do Áurea. Era a primeira versão do VK. Em mim não pegou. Em você, ficou.'], ['caio', 'Então eu não tive sorte.'], ['lia', 'Você é a resposta que eles perderam há vinte e cinco anos.']]);
      const B = G.actor('brandt', 'brandt', l.x - 5, l.z - 0.6, 0.6); await G.talk([['brandt', 'Que reencontro bonito. O vidro é blindado, senhor Moreira. Poupe os punhos.'], ['caio', 'Brandt.'], ['brandt', 'Uma cura de graça salva o mundo uma vez, senhor Moreira. Uma cura com dono governa o que sobrar dele.'], ['lia', 'Ele acionou a autodestruição. Caio, a porta lateral!', async () => { Au.play('alarm'); G.shake = 1; Au.play('boom'); }]], { noFace: 1 }); G.dropActor('brandt');
      const c = await UI.choice('O instituto está desabando. Só há tempo para uma coisa.', ['Salvar os cientistas presos', 'O abrigo ganha aliados, mas parte da fórmula se perde.'], ['Salvar os dados completos', 'A fórmula fica pronta mais cedo, mas Nina perde a confiança em você.']); G.run.flags.cient = c === 0; L.glass.on = false; if (L.mesh_glass) L.mesh_glass.visible = false; Au.play('glass'); L.navBuild();
    }, skip: (G, L) => { L.sd.open(true); L.glass.on = false; L.mesh_glass.visible = false; L.navBuild(); } },
    { cp: 1, at: { x: 52, z: 36.5 }, run: async (G, L) => {
      const sc = G.run.flags.cient; if (!G.actors.lia) G.actor('lia', 'lia', 53, 37, 0); const ln = G.npcs.find((n) => n.name === 'lia'); ln.fixed = false; ln.cd = 0; G.follow = ln; L.lamps.forEach((l) => { l.c.set('#ff5a40'); l.spin = 5; }); L.hemi.color.set('#d08a78'); for (let i = 0; i < 3; i++) G.spawn(i ? 'recent' : 'shell', 66 + i * 3, 36, {}); let t = 110, ok = false; L.updaters.push((dt) => { if (ok || G.state !== 'play') return; t -= dt; UI.progress(`Desabamento em ${Math.ceil(t)} s`, t / 110); if (Math.random() < dt * 0.6) { G.shake = 0.8; Au.play('boom', G.P.pos.x + 9, G.P.pos.z); G.fx.burst(G.P.pos.x + rnd(-3, 3), 3.8, G.P.pos.z + rnd(-3, 3), 14, '#a8a49c', 2); } if (t <= 0) { ok = true; G.lose('O instituto desabou.'); } });
      const at = L.at[sc ? 3 : 4][0]; if (sc) { G.actor('cientista', 'cient', at.x - 1, at.z + 1, 1, 'plead'); G.actor(null, 'cient2', at.x + 1, at.z + 1.4, 0, 'plead'); G.goal('Solte os cientistas', 3); G.goalAt = () => at; await G.use({ at, r: 2.4, label: 'Soltar os cientistas', hold: 2 }); G.actors.cientista.stance = null; G.radio([['cientista', 'Obrigado! Nós sabemos refazer o que faltar!']]); for (const n of G.npcs) if (n !== ln) { n.ch.stance = null; n.leave = 3.4; } if (!G.run.rescued.includes('Os cientistas')) G.run.rescued.push('Os cientistas'); } else { G.goal('Copie os dados completos', 4); G.goalAt = () => at; await G.use({ at, r: 2.4, label: 'Copiar os dados', hold: 3 }); UI.toast('Fórmula completa'); G.radio([['nina', 'E os cientistas? Caio? Você deixou os cientistas?']]); }
      Au.play('ok'); G.goal('Fuja pelo túnel', 'X'); await G.reach('X', 2.6); ok = true; UI.progress(null); G.foes.forEach((f) => { f.gone = true; L.scene.remove(f.ch.mesh); }); const X = L.at.X[0]; G.actor('bento', 'bento', X.x + 0.2, X.z, -1.57, 'brace'); G.actor('nina', 'nina', X.x - 2.4, X.z + 0.3, 1.57); ln.fixed = true; ln.ch.set(X.x - 2.6, 0, X.z - 1.5, 1.4); ln.ch.speed = 0; G.P.place(X.x - 1.7, X.z - 0.6, 1.57);
      await G.talk([['bento', 'Vão! Eu seguro esta porta!'], ['nina', 'Bento, a sua perna...'], ['bento', 'Já foi, menina. Ele me pegou.', async () => { Au.play('bang'); G.shake = 0.8; }], ['bento', 'Não parem. Ouviram? Não parem por minha causa.'], ['caio', 'Eu volto para buscar você. Eu não deixo gente para trás. Não mais.']], { noFace: 1 }); UI.fade(true); await G.wait(1);
    } },
  ] };
const F6B = { outdoor: 1, seed: 21, ...NIGHT, rain: 1, torch: 1, floorMat: 'concrete', floorCol: '#75787a', fog: ['#0d161c', 0.036], chord: [49, 61.7, 73.4], victims: ['Jonas'], lampCol: '#bfe0ff', yaw: 1.57,
  map: ['########################################', '#S...#####..k..#######......k.....@#####', '#..l..........C......C...l.........#####', '#......k..........j................#####', '#.+..#####..l..#######..............####', '##########.....#######..k..l..k.....####', '#%....k..............x..............####', '#..l......O....l...........O....l...####', '#.....V...........k.................####', '##########..k..########......###########', '##########.....########..l...###########', '#.@.........O......k.............#######', '#...l..k........l........C....1.+#######', '#!.........................&...*.#######', '########################################'],
  build(L) { sign(L, 'PORTO: ARMAZÉM 4', 65.9, 3.2, 25, 3.4, 0.8, -Math.PI / 2, { bg: '#1d3f6b', old: 1 }); const a = L.at[1][0]; const p = L.part(a.x, a.z); p('metal', 0, 0, 0, 1, 1.4, 0.7, '#6f7d84'); p('glow', 0.2, 0.9, 0.36, 0.1, 0.1, 0.01, '#5fd0b8'); L.solid(a.x, a.z, 1.1, 0.8, 1.4); L.lamp(a.x, 2, a.z + 0.8, '#5fd0b8', 14, 8); for (const [x, z, c] of [[25, 3.2, '#a33a2c'], [53, 15, '#2f6f8a'], [11, 13, '#8a6b32']]) { L.g('metal').box(x, 0, z, 6, 2.5, 2.4, col(c), {}); L.solid(x, z, 6, 2.4, 2.5); } },
  steps: [
    { run: async (G, L) => { G.goal('Recupere a página perdida da fórmula', 1); G.radio([['cientista', 'O backup do Áurea ficou num cofre do porto, no armazém 4.'], ['lia', 'Sem essa página, a dose não fica estável. Cuidado, Caio.']]); await G.use({ at: 1, r: 2.3, label: 'Abrir o cofre', hold: 3 }); Au.play('ok'); UI.toast('Página perdida da fórmula'); } },
    { cp: 1, at: 1, run: async (G, L) => { G.noise(L.at[1][0].x, L.at[1][0].z, 18); L.at['@'].slice(0, 2).forEach((p, i) => G.spawn(i ? 'gray' : 'recent', p.x, p.z, { hunt: true })); G.goal('Volte para o ponto de partida', 'S'); await G.reach('S', 3); await G.radio([['lia', 'Você conseguiu. Agora temos tudo: cepa, fórmula... e você.']]); } },
  ] };

// ---------- Fase 7: a primeira dose ----------
const F7 = { ...WORK, ...NIGHT, rain: 1, torch: 1, manualFoes: 1, quiet: 1, noDrop: 0, skyline: 1, fog: ['#0b131b', 0.034], chord: [46.2, 58.3, 69.3], map: WORKMAP.map((r) => r.replace(/[V%*+!RC]/g, '.').replace('N', 'S')), yaw: 0,
  build(L) { workBuild(L); const p = L.part(46, 18.4); p('gloss', 0, 0.8, 0, 2.6, 0.08, 1, '#e4e8ea', { bottom: 1 }); for (const s of [-1.2, 1.2]) p('metal', s, 0, 0, 0.08, 0.8, 0.9, '#888'); for (let i = 0; i < 6; i++) p('glow', -1 + i * 0.3, 0.88, 0.1, 0.07, 0.22, 0.07, ['#5fd0b8', '#ff8a5a', '#8fb8ff'][i % 3], { ao: 0.6 }); L.solid(46, 18.4, 2.6, 1, 0.9); if (!L.obj('gerador', 51.4, 24.8, 0, { s: 1.2 })) p('metal', 5.4, 0, 6.4, 0.9, 0.7, 0.6, '#c8452d'); L.solid(51.4, 24.8, 0.9, 0.6, 0.7); L.gen = { x: 51.4, z: 24.8 }; L.genLamp = L.lamp(51.4, 1.1, 24.8, '#7dffa0', 7, 5, { halo: 0.5 }); },
  run: async (G, L) => {
    G.actor('lia', 'lia', 46, 17.4, 0, 'type'); G.actor('bento', { ...LOOKS.bento, skin: 'z3', infected: 1 }, 39, 19, 1.2, 'tied'); L.g; const ch = L.mesh('wood', (g) => g.box(0, 0, 0, 0.5, 0.5, 0.5, col('#7c5d3a'), {})); ch.position.set(39, 0, 19); G.actor('nina', 'nina', 44, 21, 0); const data = !G.run.flags.cient; const g3 = gates3(G); G.P.place(47, 21.5, Math.PI);
    await G.talk([['lia', 'Tenho a cepa, a fórmula e o seu sangue. Só dá para uma dose.'], ['nina', data ? 'Pelo menos os dados você salvou.' : 'Então tem que dar certo de primeira.'], ['lia', data ? 'Com os dados completos, termino rápido. Mas a centrífuga vai acordar o bairro.' : 'Vai levar mais tempo sem os dados originais. E a centrífuga vai acordar o bairro.'], ['caio', 'Deixe que acorde.']], { noFace: 1 });
    G.ally('nina'); G.goal('Defenda o laboratório'); G.item('ammo', 54, 21); G.item('ammo', 38, 26); G.item('med', 49, 26); G.item('molo', 53, 18); G.item('molo', 41, 18); let gen = true, gt = 34; G.addUse({ at: { x: L.gen.x, z: L.gen.z }, r: 2.1, label: 'Religar o gerador', hold: 1.8, when: () => !gen, fn: () => { gen = true; L.genLamp.c.set('#7dffa0'); L.workLamps.forEach((l) => { l.on = true; }); Au.play('power'); UI.goal('Defenda o laboratório'); G.goalAt = null; } }); L.updaters.push((dt) => { if (gen && G.state === 'play' && G.hordeOn && (gt -= dt) <= 0) { gt = 38; gen = false; L.genLamp.c.set('#ff4a30'); L.workLamps.forEach((l) => { l.on = false; }); Au.play('zap'); UI.goal('Religue o gerador'); G.goalAt = () => L.gen; } });
    G.horde({ n: 5, every: 3.4, types: ['recent', 'gray', 'gray'] }); await hold(G, data ? 110 : 140, 'Produzindo a dose', { rate: () => gen ? 1 : 0, at: [[35, () => { G.hordeOn.n = 6; G.spawn('shell', 25, 45, { hunt: true }); G.radio([['nina', 'Casca chegando pelo sul! Usa fogo!']]); G.item('molo', 47, 25); }], [72, () => { G.hordeOn.types = ['recent', 'gray', 'ear']; G.spawn('shell', 90, 20, { hunt: true }); G.item('ammo', 47, 22); G.item('med', 44, 26); }]] }); G.hordeOn = null; UI.fade(true); await G.wait(0.8); G.foes.forEach((f) => { f.gone = true; L.scene.remove(f.ch.mesh); }); L.workLamps.forEach((l) => { l.on = true; }); if (G.follow) { G.follow.fixed = true; G.follow.ch.set(41.4, 0, 20.6, -2.2); G.follow.ch.speed = 0; G.follow.ch.hold(null); G.follow = null; } const lia = G.actors.lia; lia.stance = null; lia.set(41, 0, 18, -1.2); G.P.place(40, 19.4, -1.9); G.P.ch.hold('syringe'); UI.fade(false);
    G.state = 'talk'; UI.mode('talk'); G.P.weapon = () => {}; G.shot({ from: [42.6, 1.7, 21.6], to: [42, 1.6, 21.2], look: [39.2, 1, 19], t: 9 }); await G.say('lia', 'É a única. Se eu errei em alguma coisa...'); await G.say('caio', 'Você não errou.'); G.P.ch.do('inject', 1.6); Au.play('heal'); await G.wait(1.6); G.P.ch.hold(null); G.shot({ from: [40.4, 1.25, 19.6], to: [40.1, 1.25, 19.4], look: [39, 1.15, 19], t: 9, fov: 32 }); await G.say('narr', 'Um minuto de silêncio.'); await G.wait(1.6); G.dropActor('bento'); G.actor('bento', 'bento', 39, 19, 1.2, 'sit'); Au.play('hope'); await G.wait(1);
    await G.talk([['bento', '...Quem deixou a minha oficina nessa bagunça?'], ['nina', 'Seu velho idiota. Seu velho idiota maravilhoso.'], ['lia', 'Funciona. Caio... a cura funciona.']], { noFace: 1 });
  } };

// ---------- Fase 8: usina ----------
const F8 = { outdoor: 1, seed: 33, ...NIGHT, torch: 1, floorMat: 'concrete', floorCol: '#7d7a74', skyline: 1, hemi: ['#6a7aa8', '#3a2a24', 0.7], sky: ['#141a33', '#5a3c44', [0.8, 0.02, 0.3]], disc: '#ff8a5a', fog: ['#1c1a26', 0.022], rim: '#8f86c4', lampCol: '#ffb765', chord: [51.9, 65.4, 77.8], yaw: 1.57, victims: ['Lúcio', 'Marlene'],
  map: [
    '####################################################',
    '#S....l....#####.......l........#####......l.....@##',
    '#..........#####................#####............###',
    '#...c...........C...k......C.........k...........###',
    '#.....................................Q..C.......###',
    '#.+..l.....#####..C....1...l....#####........2.l.###',
    '#..........#####................#####...k........###',
    '#####..#########....k......V....######......########',
    '#####..##############..##########.%##.......########',
    '#.........l.......C..............l..............####',
    '#@..............................Q............*..####',
    '#....k.......H.......x.....C...........C....l..#####',
    '#......l.........................k.............#####',
    '######...#####################.....####....#########',
    '######..l######.......l......#.....####....#########',
    '######...#####................l....####....#########',
    '#.........C...........4............####..C.#########',
    '#..l...........q..q.....q..q..................######',
    '#..............................C....l.........######',
    '#...k....#####................#.................3.##',
    '#..V.....#####...o........o...#......k......l.....##',
    '#.&......########..######..####...Q.............@.##',
    '#@..l....########..######..####........l..........##',
    '####################################################'],
  build(L) { for (const k of [1, 2, 3]) { const p = L.at[k][0], q = L.part(p.x, p.z); q('metal', 0, 0, 0, 2.6, 1.8, 1.6, '#5f6d62'); q('metal', 0, 1.8, 0, 2, 0.5, 1.2, '#4d584f'); for (const s of [-0.7, 0, 0.7]) L.cyl('gloss', p.x + s, 2.3, p.z, 0.14, 0.7, '#b08a5a', { r2: 0.08 }); q('hazard', 0, 0.5, 0.81, 2.4, 0.3, 0.02, '#ffffff', { ao: 1 }); L.solid(p.x, p.z, 2.7, 1.7, 2.4); p.lamp = L.lamp(p.x, 2, p.z + 1.4, '#ff4a30', 10, 7, { spin: 3 }); } const c = L.at[4][0], q = L.part(c.x, c.z); q('metal', 0, 0, 0, 2.4, 1, 0.8, '#5a646c'); q('gloss', 0, 1, 0, 2.3, 0.06, 0.7, '#22272b'); for (let i = 0; i < 7; i++) q('glow', -0.9 + i * 0.3, 1.06, 0.1, 0.09, 0.04, 0.09, i % 2 ? '#ff8a3a' : '#5fd0b8', { ao: 1 }); L.solid(c.x, c.z, 2.5, 0.9, 1.1); for (const x of [37, 45, 53]) { L.cyl('concrete', x, 0, 24.5, 0.01, 0.01, '#999'); } for (const [x, z] of [[26, 17], [70, 17], [30, 45]]) { L.cyl('concrete', x, 12, z, 3.2, 26, '#8f8a84', { r2: 2.3, seg: 20 }); L.g('glow').box(x, 38, z, 0.5, 0.3, 0.5, col('#ff3a22')); } sign(L, 'USINA PORTO REAL', 6, 4.4, 2.03, 6, 1, 0, { bg: '#c9a22e', fg: '#1b1a18' }); },
  steps: [
    { run: async (G, L, R) => {
      const n = countR(G); let on = 0; const left = new Set([1, 2, 3]); G.radio([['lia', 'A receita da cura tem que chegar a todos os abrigos, todos os laboratórios. Assim ninguém pode ser dono dela.'], ['bento', 'Religue os três transformadores e depois a sala de controle.']]); if (R.flags.cient) { G.actor('nina', 'nina', L.at.S[0].x + 1, L.at.S[0].z + 2, 1); G.ally('nina'); } else setTimeout(() => G.state === 'play' && G.radio([['nina', 'Vou por outra rua. Prefiro assim.']]), 16000);
      const act = (k) => { left.delete(k); on++; const p = L.at[k][0]; p.lamp.c.set('#7dffa0'); p.lamp.spin = 0; p.lamp.f = 1; Au.play('power', p.x, p.z); };
      setTimeout(() => { if (G.L !== L) return; if (n >= 3) UI.toast('Seus aliados abriram caminho', 'Transformador 1 já foi religado'); if (n >= 6) UI.toast('Vigias do abrigo eliminaram parte dos Coros'); if (n >= 9) UI.toast('Suprimentos deixados perto do transformador 3'); }, 4200); if (n >= 3) act(1); if (n >= 6) { G.foes.filter((f) => f.type === 'choir').slice(0, 2).forEach((f) => { f.gone = true; L.scene.remove(f.ch.mesh); }); } if (n >= 9) { const p = L.at[3][0]; G.item('med', p.x - 3, p.z); G.item('ammo', p.x - 4, p.z + 1); G.item('molo', p.x - 3, p.z + 2); }
      for (const k of [...left]) { const p = L.at[k][0]; G.addUse({ at: { x: p.x, z: p.z + 1.2 }, r: 2.4, label: `Religar o transformador ${k}`, hold: 3, once: true, fn: () => { act(k); G.noise(p.x, p.z, 26); } }); }
      await G.until(() => { UI.goal(`Religue os transformadores (${on} de 3)`); G.goalAt = () => { let b = null, d = 1e9; for (const k of left) { const a = L.at[k][0], q = dist2(a.x, a.z, G.P.pos.x, G.P.pos.z); if (q < d) { d = q; b = a; } } return b; }; return on >= 3; });
    } },
    { cp: 1, at: { x: 45, z: 37 }, run: async (G, L, R) => {
      for (const k of [1, 2, 3]) { const p = L.at[k][0]; p.lamp.c.set('#7dffa0'); p.lamp.spin = 0; } G.goal('Ligue a sala de controle', 4); G.goalAt = () => L.at[4][0]; const c = L.at[4][0]; await G.use({ at: { x: c.x, z: c.z + 1 }, r: 2.4, label: 'Mandar energia para a torre', hold: 2 }); Au.play('power'); G.state = 'talk'; UI.mode('talk'); G.shot({ from: [c.x, 9, c.z + 6], to: [c.x, 20, c.z + 2], look: [c.x + 30, 14, c.z - 60], look2: [c.x + 34, 22, c.z - 90], t: 7, fov: 55 }); L.updaters.push((dt) => { L.skylineMat.emissiveIntensity = damp(L.skylineMat.emissiveIntensity, 1.5, 0.9, dt); }); Mat.facade.emissiveMap = Mat.facadeMaps.many; Au.play('hope'); await G.say('narr', 'As luzes de Porto Real voltaram. Todas de uma vez.'); await G.say('bento', 'Lindo. Agora corra, porque não fomos só nós que vimos.', { radio: 1 }); G.cine = null; G.state = 'play'; UI.mode('play');
      Au.play('scream'); G.horde({ n: R.flags.cient ? 9 : 13, every: 1.6, types: ['recent', 'gray', 'recent'] }); if (R.flags.cient) G.radio([['nina', 'Eu levo metade deles comigo. Me agradece depois!']]); G.goal('Corra até a saída', 'S'); await G.reach('S', 3.2);
    } },
  ] };

// ---------- Fase 9: a torre ----------
const TOWER = { wallMat: 'concrete', wallCol: '#8f9092', wainsCol: '#5a3a34', floorMat: 'plate', floorCol: '#8a8e92', torch: 1, quiet: 1, hemi: ['#7f8fb0', '#3a2c28', 0.5], fog: ['#10131b', 0.028], rim: '#9aa6d0', lampCol: '#ffd9b0', lampI: 22, chord: [49, 58.3, 73.4], pillarMat: 'metal' };
const F9A = { ...TOWER, yaw: 1.57,
  map: ['########################', '#S....L.....G..L...*..##', '#..................L..##', '#.....................##', '###################...##', '#..L......G.....G.....##', '#.....C...........L...##', '#...+.................##', '#..####################', '#...L.........G.L...G.X#', '#.............k........#', '#..................L.&.#', '########################'],
  h: (x, z) => { const c = x / 2, r = z / 2, q = (a) => { const n = 3, f = a * n, i = Math.floor(f), u = f - i; return (i + smooth(clamp((u - 0.25) / 0.7)) ) / n; }; if (r < 4 && c < 19) return c < 3 ? 0 : 5 * q(clamp((c - 3) / 16, 0, 0.9999)); if (c >= 19 && r < 8) return 5; if (r < 8 && r >= 4) return c < 3 ? 10 : 5 + 5 * q(clamp((19 - c) / 16, 0, 0.9999)); if (c < 3) return 10; return 10 + 5 * q(clamp((c - 3) / 16, 0, 0.9999)); },
  wallTopY: 21, wallBase: -1, ceil: (x, z) => F9A.h(x, z) + 4.6,
  run: async (G, L) => {
    G.goal('Suba a torre', 'X'); G.radio([['helena', 'O estúdio está pronto. Só falta você manter essa antena de pé.'], ['brandt', 'Derrubem tudo. Se não for minha, não será de ninguém.']]); G.P.yaw = 1.57; await G.until(() => G.P.pos.z > 9 && G.P.pos.x < 24);
    const B = G.actor('brandt', 'brandt', 38, 12, -1.57); G.foes.forEach((f) => { if (f.type === 'guard' && f.pos.z < 9) f.gone = L.scene.remove(f.ch.mesh) || true; }); await G.talk([['brandt', 'Um deles me mordeu. Um deles me mordeu!'], ['brandt', 'Não importa. Eu tenho a versão que cura e fortalece. Eu paguei por ela.', async () => { G.actors.brandt.do('inject', 1.4); Au.play('heal'); }], ['caio', 'Brandt, isso não é estável. Não faça isso!'], ['', '', async () => { G.dropActor('brandt'); G.shake = 1.4; Au.play('roar'); Au.play('sting'); const f = G.actor('brandt', ZL.brandt[0], 38, 12, -1.57, null, { gait: 'brute' }); f.do('scream', 1.8); G.shot({ from: [34.5, 6.6, 13.2], to: [34.8, 6.4, 13], look: [38, 7.1, 12], t: 2, hand: 2 }); await G.wait(1.8); }]], { noFace: 1 }); G.dropActor('brandt');
    const b = G.spawn('brandt', 40, 12, { hunt: true, immune: true, noBar: true }); b.vm = 0.86; G.goal('Fuja de Brandt! Suba!', 'X'); Au.play('roar'); await G.use({ at: 'X', r: 2.4, label: 'Trancar a porta atrás de você' }); Au.play('bang');
  } };
const F9B = { ...TOWER, wallH: 6, ceil: 6, yaw: 0.8, camDist: 3.4,
  map: ['####################', '#S.....L......L....#', '#..................#', '#...1....p....2....#', '#........*.........#', '#..k............k..#', '#.L.....p..p.....L.#', '#..k......+.....k..#', '#..................#', '#...3....p....4....#', '#........&......X..#', '#.*....L.....L.....#', '####################'],
  build(L) { L.valves = [1, 2, 3, 4].map((k) => { const p = L.at[k][0]; L.cyl('metal', p.x, 0, p.z, 0.75, 4.4, '#8a5a3c', { seg: 16 }); L.cyl('metal', p.x, 4.4, p.z, 0.3, 1.6, '#77716a'); L.g('hazard').box(p.x, 1, p.z + 0.78, 0.6, 0.2, 0.05, [1, 1, 1], { ao: 1 }); L.cyl('plain', p.x, 1.45, p.z + 0.85, 0.24, 0.05, '#c8452d', { lie: 1, rx: Math.PI / 2 }); L.solid(p.x, p.z, 1.5, 1.5, 4); return { ...p, cd: 0, lamp: L.lamp(p.x, 2.4, p.z + 1.1, '#7dffa0', 8, 6, { halo: 0.8 }) }; }); },
  run: async (G, L) => {
    const b = G.spawn('brandt', 30, 20, { hunt: true, hp: 700 }); b.seen = true; Au.play('roar'); let end = false; b.onZero = () => { end = true; }; UI.tip('Atraia Brandt para perto de uma caldeira e abra a válvula de vapor.', 8);
    for (const v of L.valves) { v.use = G.addUse({ at: { x: v.x, z: v.z + 1 }, r: 2.1, label: 'Abrir a válvula de vapor', when: () => v.cd <= 0, fn: () => { v.cd = 20; v.t = 2.2; v.lamp.c.set('#ff4a30'); Au.play('fire', v.x, v.z); Au.play('boom', v.x, v.z); G.noise(v.x, v.z, 12); } }); }
    L.updaters.push((dt) => { for (const v of L.valves) { if (v.cd > 0 && (v.cd -= dt) <= 0) v.lamp.c.set('#7dffa0'); if (v.t > 0) { v.t -= dt; for (let i = 0; i < 4; i++) { const a = rnd(TAU); G.fx.burst(v.x + Math.cos(a) * 1.2, rnd(0.6, 2), v.z + Math.sin(a) * 1.2, 1, '#e8ecee', 5); } if (dist2(b.pos.x, b.pos.z, v.x, v.z) < 4.8 && b.stun <= 0 && !end) { b.stun = 4.5; b.hurt(130, { kind: 'steam', x: v.x, z: v.z }); Au.play('roar', b.pos.x, b.pos.z); G.shake = 0.8; } } } });
    await G.until(() => { UI.goal(b.stun > 0 ? 'Ele está exposto! Ataque!' : 'Use o vapor contra Brandt'); G.goalAt = b.stun > 0 ? () => ({ x: b.pos.x, z: b.pos.z, y: 2.6 }) : () => L.valves.filter((v) => v.cd <= 0).sort((p, q) => dist2(p.x, p.z, G.P.pos.x, G.P.pos.z) - dist2(q.x, q.z, G.P.pos.x, G.P.pos.z))[0]; return end || b.dead; });
    b.immune = true; b.stun = 0; b.gone = true; L.scene.remove(b.ch.mesh); Au.play('roar'); Au.play('glass'); G.shake = 1.2; UI.toast('Brandt escapou pela janela e está subindo'); G.goal('Suba até a antena', 'X'); await G.use({ at: 'X', r: 2.4, label: 'Subir até a antena' });
  } };
const F9C = { outdoor: 0, open: 1, quiet: 1, wallBase: -20, floorMat: 'plate', floorCol: '#7f8387', lowH: 0.9, lowMat: 'metal', lowCol: '#8a8f94', hemi: ['#c9a8a0', '#4a3c44', 0.95], sun: ['#ffb070', 2.3, [0.7, 0.26, 0.5]], sky: ['#3b4a78', '#f0946a', [0.7, 0.12, 0.5]], disc: '#ffd9a0', fog: ['#c08a78', 0.0055], rim: '#ffb890', skyline: 1, skylineLit: 0.9, skyDrop: 36, chord: [55, 69.3, 82.4], wind: 0.16, camDist: 3.6, exposure: 1, yaw: 0,
  map: ['                    ', '   WWWWWWWWWWWWWW   ', '  W..............W  ', ' W....S...........W ', ' W..1..........2..W ', ' W................W ', ' W..k..........k..W ', ' W................W ', ' W.......AA.......W ', ' W.......AA.......W ', ' W................W ', ' W..+..........*..W ', ' W................W ', ' W.........3......W ', ' W....&...........W ', '  W......*.......W  ', '   WWWWWWWWWWWWWW   ', '                    '],
  build(L) { const A = L.at.A, x = A[0].x + 1, z = A[0].z + 1; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.g('metal').add(new THREE.CylinderGeometry(0.1, 0.16, 26, 6), col('#c8452d'), MX(x + a * 0.95, 13, z + b * 0.95, b * -0.055, 0, a * 0.055)); for (let i = 0; i < 12; i++) { const s = 3.6 * (1 - i / 14), y = 1 + i * 2; for (const [w, d, X, Z] of [[s, 0.09, 0, s / 2], [s, 0.09, 0, -s / 2], [0.09, s, s / 2, 0], [0.09, s, -s / 2, 0]]) L.g('metal').box(x + X * 0.72, y, z + Z * 0.72, w * 0.75, 0.09, d * 0.75 || 0.09, col(i % 2 ? '#e8e4da' : '#c8452d'), { bottom: 1 }); } L.g('glow').box(x, 26, z, 0.4, 0.5, 0.4, col('#ff4a30')); L.lamp(x, 5, z, '#ff6a4a', 14, 12, { spin: 2 }); L.solid(x, z, 3.2, 3.2, 12); L.rel = [1, 2, 3].map((k) => { const p = L.at[k][0], q = L.part(p.x, p.z); q('metal', 0, 0, 0, 1.1, 1.4, 0.7, '#5f6d72'); q('gloss', 0, 1.4, 0, 0.1, 1.2, 0.1, '#ccc'); q('gloss', 0, 2.3, 0.2, 1, 0.7, 0.08, '#d9d9d2', { rx: -0.4 }); L.solid(p.x, p.z, 1.2, 0.8, 1.5); return { ...p, on: true, lamp: L.lamp(p.x, 1.8, p.z + 0.5, '#7dffa0', 8, 6, { halo: 1 }) }; }); },
  run: async (G, L) => {
    const b = G.spawn('brandt', 19, 27, { hunt: true, hp: 620 }); b.seen = true; let prog = 0, done = false, ph = 0, rt = 16; await G.talk([['helena', 'Estamos no ar, Caio. A primeira transmissão começou. Segure esse sinal!', null, 1], ['brandt', 'MINHA... É MINHA...']], { noFace: 1 }); Au.play('roar');
    for (const r of L.rel) G.addUse({ at: { x: r.x, z: r.z + 0.9 }, r: 2, label: 'Religar o transmissor', hold: 1.6, when: () => !r.on, fn: () => { r.on = true; r.lamp.c.set('#7dffa0'); Au.play('power'); } }); L.updaters.push((dt) => { if (G.state !== 'play') return; if (!done) { const n = L.rel.filter((r) => r.on).length; prog = Math.min(1, prog + dt * n / 3 / 105); UI.progress(n < 3 ? 'Sinal caindo: religue o transmissor' : 'Transmitindo a cura', prog); } if (!b.dead && ph < 3 && b.stun <= 0) { rt -= dt; if (rt <= 0 && !b.tg) { rt = 26; const c = L.rel.filter((r) => r.on); b.tg = pick(c); if (b.tg) UI.toast('Brandt vai atacar um transmissor!'); } } });
    b.brain = (f, dt, d, toP) => { const c = f.ch, P = G.P; const busy = c.act && (c.act.name === 'slam' || c.act.name === 'claw'); if (f.hitAt > 0) { f.hitAt -= dt; if (f.hitAt <= 0) { if (f.tg && dist2(f.tg.x, f.tg.z, f.pos.x, f.pos.z) < 2.9) { f.tg.on = false; f.tg.lamp.c.set('#ff4a30'); f.tg = null; Au.play('zap'); G.shake = 0.9; } else f.land(d, toP); } } if (busy) { c.speed = damp(c.speed, 0, 8, dt); return; } if (f.tg) { const q = dist2(f.tg.x, f.tg.z + 0.8, f.pos.x, f.pos.z); if (q > 1.9) f.go(dt, f.tg.x, f.tg.z + 1, f.def.v * 1.1); else { c.face(f.tg.x, f.tg.z); if (f.cd <= 0) f.strike(); } return; } if (f.dash > 0) { f.dash -= dt; c.speed = 8; f.pos.x += Math.sin(c.yaw) * 9.5 * dt; f.pos.z += Math.cos(c.yaw) * 9.5 * dt; if (d < 2 && f.dash > 0) { f.dash = 0; f.land(d, toP, 0.9); } return; } if (d < f.def.reach + 0.3) { c.speed = 0; c.yaw = dampAng(c.yaw, toP, 9, dt); if (f.cd <= 0) f.strike(); } else if (d > 7 && f.cd <= 0) { f.cd = 5; c.yaw = toP; f.dash = 0.75; Au.play('roar', f.pos.x, f.pos.z); } else f.go(dt, P.pos.x, P.pos.z, f.def.v * f.vm); };
    let zero = false; const heal = G.addUse({ at: b.pos, r: 2.9, label: 'Aplicar a dose da cura', hold: 1.2, act: 'type', when: () => ph === 1 && b.stun > 0.2, fn: () => { ph = 2; b.stun = 2.5; b.def = { ...b.def, armor: 1, v: 3.1, dmg: 15 }; Au.play('hope'); G.fx.burst(b.pos.x, 1.6, b.pos.z, 30, '#8ff0dc', 4); UI.toast('A dose enfraqueceu Brandt'); } }); L.updaters.push((dt) => { heal.x = b.pos.x; heal.z = b.pos.z; if (ph === 0 && b.hp < b.max * 0.5) { ph = 1; b.stun = 7; UI.tip('Ele está se regenerando. Aplique uma dose da cura enquanto está atordoado.'); } if (ph === 1 && b.stun <= 0) { b.hp = Math.min(b.max * 0.62, b.hp + dt * 14); if (b.hp > b.max * 0.6) ph = 0; } }); b.onZero = (f) => { if (ph < 2) { f.hp = 40; f.stun = 6; ph = 1; } else zero = true; };
    await G.until(() => { UI.goal(ph === 1 ? 'Aplique a dose em Brandt' : L.rel.some((r) => !r.on) ? 'Religue o transmissor' : 'Mantenha o sinal no ar e derrote Brandt'); const r = L.rel.find((q) => !q.on); G.goalAt = r && ph !== 1 ? () => r : () => ({ x: b.pos.x, z: b.pos.z, y: 2.7 }); return zero; });
    done = true; UI.progress(null); G.goal(null); L.scene.remove(b.ch.mesh); const bx = b.pos.x, bz = b.pos.z; b.gone = true; G.shake = 0.6; G.actor('brandt', { ...LOOKS.brandt, skin: 'z3' }, bx, bz, 0, 'plead'); const s = L.nearest(bx + 1.7, bz + 0.6); G.P.place(s.x, s.z, Math.atan2(bx - s.x, bz - s.z)); const br = G.actors.brandt; br.face(s.x, s.z);
    await G.talk([['brandt', 'Está... está voltando. Eu sinto. Por favor.'], ['brandt', 'Você tem mais uma. Eu vi. Eu pago. Eu pago qualquer coisa.'], ['caio', 'Você ainda não entendeu.'], ['lia', 'Caio, há uma menina no abrigo. Mordida hoje cedo. É a última dose até amanhã.', null, 1]], { noFace: 1 });
    const c = await UI.choice('Resta uma dose.', ['Dar a dose a Brandt', 'Ele sobrevive e responde por seus crimes.'], ['Guardar a dose', 'Levar a cura para a criança infectada do abrigo.']); G.run.flags.dose = c === 0; if (c === 0) await G.talk([['caio', 'Eu sou socorrista. Não escolho quem merece.', async () => { G.P.ch.do('inject', 1.5); }], ['brandt', 'Por quê?'], ['caio', 'Porque você vai viver para explicar tudo isso a eles.']], { noFace: 1 }); else await G.talk([['caio', 'Tem uma criança esperando por isto.'], ['brandt', 'Eu criei isso! Sem mim não existiria cura!'], ['caio', 'Sem você não precisaríamos dela.']], { noFace: 1 });
    await G.talk([['helena', 'Caio... transmissão completa. Repito: completa.', async () => { Au.play('hope'); G.shot({ from: [28, 3, 14], to: [30, 7, 6], look: [19, 5, 18], look2: [19, 12, 18], t: 9, fov: 58 }); }, 1]], { noCam: 1, noFace: 1 });
  } };
