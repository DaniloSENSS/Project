'use strict';
// Telas, loja, salvamento e controles.
const $ = (id) => document.getElementById(id);
const CHAVE = 'lua-na-garrafa-1';
const Save = {
  lumes: 0, aberta: 0, fim: false, sacis: [0, 0, 0, 0, 0], melhor: [0, 0, 0, 0, 0], up: { folego: 0, vida: 0, ima: 0, vento: 0 }, gorro: 0, gorros: [0], recorde: 0, som: true, viu: false,
  campos: ['lumes', 'aberta', 'fim', 'sacis', 'melhor', 'up', 'gorro', 'gorros', 'recorde', 'som', 'viu'],
  ler() {
    try {
      const d = JSON.parse(localStorage.getItem(CHAVE)); if (!d || typeof d !== 'object') return;
      const n = (v, max) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, max) : 0), l = (v, max) => [0, 1, 2, 3, 4].map((i) => n(Array.isArray(v) ? v[i] : 0, max));
      this.lumes = n(d.lumes, 1e7); this.aberta = n(d.aberta, 4); this.fim = !!d.fim; this.sacis = l(d.sacis, 7); this.melhor = l(d.melhor, 6); for (const k in this.up) this.up[k] = n(d.up && d.up[k], 3);
      this.gorros = [0, 1, 2, 3].filter((i) => !i || (Array.isArray(d.gorros) && d.gorros.includes(i))); this.gorro = n(d.gorro, 4); this.recorde = n(d.recorde, 1e7); this.som = d.som !== false; this.viu = !!d.viu;
    } catch { /* sem salvamento: começa do zero */ }
  },
  gravar() { try { localStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries(this.campos.map((k) => [k, this[k]])))); } catch { /* navegador sem armazenamento */ } },
  totalSacis() { return this.sacis.reduce((s, v) => s + (v & 1) + (v >> 1 & 1) + (v >> 2 & 1), 0); },
};
const GORROS = [{ nome: 'Vermelho', cor: RED, preco: 0 }, { nome: 'Anil', cor: '#2456c4', preco: 80 }, { nome: 'Jambo', cor: '#8a1f6b', preco: 160 }, { nome: 'Folha', cor: '#1f8a4c', preco: 240 }, { nome: 'Luar', cor: '#ffd23e', preco: -1 }];
const corGorro = () => (GORROS[Save.gorro] || GORROS[0]).cor;
const vibrar = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* sem vibração */ } };
const LOJA = [
  { k: 'folego', nome: 'Fôlego', txt: ['Começa com um redemoinho pronto', 'Guarda 3 redemoinhos', 'Guarda 4 redemoinhos'] },
  { k: 'vida', nome: 'Gorro de sobra', txt: ['4 vidas por fase', '5 vidas por fase', '6 vidas por fase'] },
  { k: 'ima', nome: 'Luz que chama', txt: ['Atrai vagalumes de perto', 'Atrai de mais longe', 'Atrai de muito longe'] },
  { k: 'vento', nome: 'Pé de vento', txt: ['Redemoinho mais longo', 'Ainda mais longo', 'O mais longo de todos'] },
];
const PRECO = [60, 140, 260];

const UI = {
  tela(id) { for (const s of document.querySelectorAll('.tela')) s.hidden = s.id !== id; $('pausar').hidden = true; $('aviso').className = ''; },
  jogo() { this.tela(null); $('pausar').hidden = false; },
  aviso(txt, s = 2, baixo) { const a = $('aviso'); a.textContent = txt; a.style.top = baixo ? '56%' : ''; a.className = 'on'; clearTimeout(this.at); this.at = setTimeout(() => { a.className = ''; }, s * 1000); },
  menu() {
    Jogo.estado = 'menu'; Som.play(5); this.tela('menu');
    $('jogar').textContent = Save.viu ? 'Continuar' : 'Jogar'; $('mFases').hidden = !Save.viu; $('mSemFim').hidden = !Save.fim; $('mFeira').hidden = !Save.viu; $('som').textContent = Save.som ? 'Som ligado' : 'Som desligado';
  },
  cordel(pags, fim) { // folheto com figura e verso
    let i = 0; const mostra = () => { const p = pags[i]; this.tela('cordel'); $('verso').replaceChildren(...p.verso.map((v) => { const s = document.createElement('span'); s.textContent = v; return s; })); $('cTit').textContent = p.tit || ''; $('cTit').hidden = !p.tit; $('cDica').textContent = p.dica || ''; $('cDica').hidden = !p.dica; ilustrar($('figura'), p.fig, p.ti || 0); };
    $('cVai').onclick = () => { Som.fxp('toque'); if (++i < pags.length) mostra(); else fim(); }; mostra();
  },
  abrirFase(f) {
    const c = FASES[f], pg = { fig: 'f' + f, ti: f, tit: c.nome, verso: c.verso, dica: c.dica }, pags = Save.viu ? [pg] : [...INTRO, pg];
    this.cordel(pags, () => { Save.viu = true; Save.gravar(); Jogo.iniciar(f); });
  },
  fases() {
    this.tela('fases'); $('fSacis').textContent = `${Save.totalSacis()} de 15 sacis libertados`;
    $('fLista').replaceChildren(...FASES.map((f, i) => {
      const b = document.createElement('button'), ok = i <= Save.aberta, n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; b.disabled = !ok; b.style.setProperty('--p', THEMES[i].paper);
      n.textContent = f.nome; const q = [1, 2, 4].filter((m) => Save.sacis[i] & m).length; s.textContent = ok ? `${q} de 3 sacis` : 'Fechada'; b.append(n, s); b.onclick = () => { Som.fxp('toque'); this.abrirFase(i); }; return b;
    }));
  },
  feira(volta) {
    if (volta) this.volta = volta; this.tela('feira'); $('fvL').textContent = `${Save.lumes} vagalumes`;
    $('fvLista').replaceChildren(...LOJA.map((o) => {
      const v = Save.up[o.k], d = document.createElement('div'), tx = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span'), b = document.createElement('button'); d.className = 'item';
      n.textContent = v ? `${o.nome} ${v}` : o.nome; s.textContent = v < 3 ? o.txt[v] : 'No máximo'; tx.append(n, s); b.type = 'button'; b.textContent = v < 3 ? PRECO[v] : 'Feito'; b.setAttribute('aria-label', v < 3 ? `Comprar ${o.nome} por ${PRECO[v]} vagalumes` : `${o.nome} no máximo`); b.disabled = v >= 3 || Save.lumes < PRECO[v];
      b.onclick = () => { Save.lumes -= PRECO[v]; Save.up[o.k]++; Save.gravar(); Som.fxp('vitoria'); this.feira(); }; d.append(tx, b); return d;
    }));
    const todos = Save.totalSacis() === 15;
    $('fvG').replaceChildren(...GORROS.map((g, i) => {
      const b = document.createElement('button'), tem = i === 4 ? todos : Save.gorros.includes(i), n = document.createElement('span'), cv = document.createElement('canvas'); cv.width = 120; cv.height = 130; const c = cv.getContext('2d'); c.scale(2, 2); drawSaci(c, 30, 62, { k: 0.78, cap: g.cor }); b.type = 'button'; b.className = Save.gorro === i ? 'uso' : '';
      n.textContent = tem ? g.nome : i === 4 ? '15 sacis' : g.preco; b.setAttribute('aria-label', `Gorro ${g.nome}` + (tem ? '' : i === 4 ? ', liberte os 15 sacis' : `, ${g.preco} vagalumes`)); b.disabled = !tem && (i === 4 || Save.lumes < g.preco); b.append(cv, n);
      b.onclick = () => { if (!tem) { Save.lumes -= g.preco; Save.gorros.push(i); } Save.gorro = i; Save.gravar(); Som.fxp('toque'); this.feira(); }; return b;
    }));
  },
  fimTela(tit, linhas, botoes) {
    this.tela('result'); $('rT').textContent = tit; $('rL').replaceChildren(...linhas.map((l) => { const p = document.createElement('p'); p.textContent = l; return p; }));
    $('rB').replaceChildren(...botoes.map(([t, fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = i ? 'sec' : ''; b.onclick = () => { Som.fxp('toque'); fn(); }; return b; }));
  },
  venceu() {
    const f = Jogo.fase, q = [1, 2, 4].filter((m) => Save.sacis[f] & m).length;
    if (f === 4) { const pg = [{ ...FINAL, ti: 3 }]; if (Save.totalSacis() === 15) pg.push({ ...FINAL15, ti: 0 }); return this.cordel(pg, () => this.fimTela('A Lua voltou', [`${Save.totalSacis()} de 15 sacis libertados`, 'A subida sem fim está aberta'], [['Subida sem fim', () => Jogo.iniciar(-1)], ['Feira', () => this.feira('menu')], ['Menu', () => this.menu()]])); }
    this.fimTela(FASES[f].nome + ': vencida', [`${Jogo.lumes} vagalumes`, `${q} de 3 sacis libertados`], [['Próxima fase', () => this.abrirFase(f + 1)], ['Feira', () => this.feira('prox')], ['Repetir fase', () => Jogo.iniciar(f)], ['Menu', () => this.menu()]]);
  },
  perdeu() {
    const f = Jogo.fase, m = Math.floor(Jogo.alt / 40);
    if (Jogo.semFim) { const novo = m > Save.recorde; if (novo) Save.recorde = m; Save.gravar(); return this.fimTela(novo ? 'Novo recorde' : 'Preso na garrafa', [`${m} metros`, `Recorde: ${Save.recorde} metros`], [['Subir de novo', () => Jogo.iniciar(-1)], ['Feira', () => this.feira('menu')], ['Menu', () => this.menu()]]); }
    const meio = Jogo.meio; this.fimTela('Preso na garrafa', [meio === 'fim' ? 'Você volta direto para a Cuca.' : meio ? 'O Curupira guardou metade do caminho.' : 'Quase. O vento ainda sopra.', `${Jogo.lumes} vagalumes`], [['Tentar de novo', () => Jogo.iniciar(f, meio)], ['Feira', () => this.feira('repete')], ['Menu', () => this.menu()]]);
  },
  pausar() { if (Jogo.estado !== 'jogo') return; Jogo.estado = 'pausa'; Som.sleep(); this.tela('pausa'); $('pSom').textContent = Save.som ? 'Som ligado' : 'Som desligado'; Save.gravar(); },
  trocarSom() { Save.som = !Save.som; Save.gravar(); Som.start(); Som.setOn(Save.som && Jogo.estado !== 'pausa'); Som.on = Save.som; $('som').textContent = $('pSom').textContent = Save.som ? 'Som ligado' : 'Som desligado'; },
};

// ---- gravuras do folheto e da capa ----
function ilustrar(cv, fig, ti) {
  const w = 300, h = 250, s = Math.min(3, (window.devicePixelRatio || 1) * 1.2); cv.width = w * s; cv.height = h * s; const c = cv.getContext('2d'); c.scale(s, s);
  const T = { roubo: 4, saci: 0, final: 3, todos: 0 }[fig] ?? ti, th = THEMES[T]; c.fillStyle = INK; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; cut(c, 150 + Math.cos(a) * 92, 118 + Math.sin(a) * 92, 150 + Math.cos(a) * 240, 118 + Math.sin(a) * 240, 9, th.paper); }
  const chao = () => { poly(c, [0, 214, 60, 206, 150, 212, 240, 204, 300, 212, 300, 250, 0, 250], INK); for (let i = 0; i < 16; i++) cut(c, 6 + i * 19, 224 + (i % 3) * 6, 20 + i * 19, 222 + (i % 3) * 6, 2.6, th.paper); };
  blob(c, 150, 118, 88, 88, th.paper, 5, 0.015, 40);
  const em = (x, y, k, f) => { c.save(); c.translate(x, y); c.scale(k, k); f(); c.restore(); };
  if (fig === 'roubo') { chao(); em(118, 130, 1.25, () => Fig.cuca(c, th)); em(226, 118, 1.9, () => Fig.garrafa(c, false, true)); }
  if (fig === 'saci') { drawSaci(c, 150, 196, { k: 2.2, t: 0.3, spin: 1, vy: 500, cap: corGorro() }); chao(); }
  if (fig === 'final') { em(150, 96, 0.9, () => Fig.lua(c, 62)); chao(); drawSaci(c, 150, 212, { k: 1.25, vy: 700, lean: 0.4, t: 0.2, cap: corGorro() }); }
  if (fig === 'todos') { chao(); const q = [RED, '#2456c4', '#8a1f6b', '#1f8a4c', '#ffd23e']; for (let i = 0; i < 15; i++) drawSaci(c, 34 + (i % 5) * 58, 112 + Math.floor(i / 5) * 54 - (i % 2) * 14, { k: 0.95, vy: i % 2 ? 600 : 0, t: i, lean: (i % 3 - 1) * 0.5, cap: q[i % 5] }); }
  if (fig === 'f0') { chao(); em(84, 110, 1.5, () => Fig.peneira(c, th)); cut(c, 84, 70, 86, 0, 5, INK); em(206, 146, 1.75, () => Fig.curupira(c, th)); }
  if (fig === 'f1') { em(104, 118, 1.35, () => Fig.iara(c, th)); em(214, 120, 0.95, () => { c.rotate(-0.4); Fig.boto(c, th); }); chao(); }
  if (fig === 'f2') { c.save(); c.scale(300 / 360, 300 / 360); drawBoitata(c, th, 180, 190, 300, 0.4); c.restore(); drawSaci(c, 150, 116, { k: 1.25, vy: 700, t: 0.2, cap: corGorro() }); }
  if (fig === 'f3') { em(145, 140, 1.4, () => { flame(c, 52, -34, 54, 72, 0.3, CREAM, 1); flame(c, 52, -36, 42, 56, 0.3, th.hot, 1); Fig.mula(c, th); }); chao(); }
  if (fig === 'f4') { em(150, 128, 1.5, () => Fig.cuca(c, th)); chao(); em(48, 190, 1.7, () => Fig.pocao(c, th)); em(252, 190, 1.7, () => Fig.pocao(c, th)); }
}
function capa(c, vh, t) { // cena do menu: Saci na ponta do galho, olhando a Lua presa
  const th = { paper: '#ffd23e', hot: RED }; c.fillStyle = th.paper; c.fillRect(0, 0, 360, vh); const cy = vh * 0.45, m = mix(th.paper, INK, 0.12);
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + t * 0.03; cut(c, 180 + Math.cos(a) * 112, cy + Math.sin(a) * 112, 180 + Math.cos(a) * (i % 2 ? 330 : 520), cy + Math.sin(a) * (i % 2 ? 330 : 520), i % 2 ? 12 : 18, RED); }
  Sprites.draw(c, 'capaL', 230, 330, 180, cy + 6, (k) => { k.scale(4.1, 4.1); Fig.garrafa(k, false, true); }, Math.sin(t * 1.3) * 0.05);
  const gy = vh * 0.77; poly(c, [0, gy - 6, 90, gy + 2, 190, gy - 4, 300, gy + 5, 330, gy + 1, 296, gy + 15, 180, gy + 17, 90, gy + 30, 0, gy + 40], INK);
  poly(c, [0, 0, 26, 0, 20, vh * 0.3, 30, vh * 0.6, 24, vh, 0, vh], INK); poly(c, [360, 0, 338, 0, 344, vh * 0.35, 336, vh * 0.7, 342, vh, 360, vh], INK);
  for (let i = 0; i < 9; i++) { cut(c, 9 + (i % 2) * 6, i * vh / 9, 11 + (i % 2) * 5, i * vh / 9 + 70, 4, m); cut(c, 350, i * vh / 9 + 20, 351, i * vh / 9 + 80, 4, m); cut(c, 40 + i * 28, gy + 5, 58 + i * 28, gy + 7, 2.6, th.paper); }
  for (let i = 0; i < 7; i++) leaf(c, 50 + i * 38, gy + 14, 0.8 + Math.sin(i * 2 + t) * 0.25 + (i % 3) * 0.4, 28 + (i % 3) * 10, INK, th.paper);
  const j = Math.abs(Math.sin(t * 2.6)); drawSaci(c, 96, gy - j * 40, { k: 1.55, vy: Math.cos((t * 2.6) % Math.PI) * 600, squash: j < 0.12 ? 0.7 : 0, lean: 0.35, t, cap: corGorro(), blink: t % 3 > 2.85 });
  for (let i = 0; i < 8; i++) drawFlyPt(c, 60 + (i * 83 + Math.sin(t * 0.8 + i) * 22) % 260, vh * 0.3 + (i * 131) % (vh * 0.42) + Math.cos(t + i * 2) * 14, t + i, false);
}

// ---- partida ----
{
  const cv = $('tela'), c = cv.getContext('2d'), palco = $('palco'); let S = 2, ant = 0;
  Save.ler(); if (Save.gorro === 4 && Save.totalSacis() < 15) Save.gorro = 0; Som.on = Save.som;
  const medir = () => {
    const H = innerHeight, W = Math.min(innerWidth, H / 1.6); palco.style.width = W + 'px'; const d = Math.min(window.devicePixelRatio || 1, 2.5); cv.width = Math.round(W * d); cv.height = Math.round(H * d); S = cv.width / 360; Jogo.vh = cv.height / S; Sprites.reset(S);
    const e = getComputedStyle(palco), f = 360 / W; Jogo.topo = (parseFloat(e.paddingTop) || 0) * f; Jogo.base = (parseFloat(e.paddingBottom) || 0) * f; document.documentElement.style.setProperty('--u', W / 360 + 'px');
  };
  addEventListener('resize', medir); medir();
  const quadro = (ms) => { const dt = Math.min(0.034, (ms - ant) / 1000 || 0.016); ant = ms; Jogo.quadro(dt); c.setTransform(S, 0, 0, S, 0, 0); if (Jogo.estado === 'menu') capa(c, Jogo.vh, Jogo.tr); else Jogo.desenhar(c); requestAnimationFrame(quadro); };

  // toque: arrastar guia, toque curto gira. Um segundo dedo também gira.
  const dedos = new Map(); let guia = null;
  cv.addEventListener('pointerdown', (e) => { Som.start(); if (Jogo.estado !== 'jogo') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* ponteiro já solto */ } if (dedos.size) Jogo.girar(); else guia = e.pointerId; dedos.set(e.pointerId, { x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), longe: false }); });
  cv.addEventListener('pointermove', (e) => { const d = dedos.get(e.pointerId); if (!d) return; if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 12) d.longe = true; if (e.pointerId === guia) Jogo.mover((e.clientX - d.x) * 360 / cv.clientWidth); d.x = e.clientX; });
  const solta = (e) => { const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (e.pointerId === guia) { guia = null; if (e.type === 'pointerup' && !d.longe && performance.now() - d.t < 260) Jogo.girar(); } };
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta); document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerup', () => Som.start());
  const clique = (id, fn) => { $(id).onclick = () => { Som.start(); Som.fxp('toque'); fn(); }; };
  clique('jogar', () => (Save.fim ? UI.fases() : UI.abrirFase(Save.aberta))); clique('mFases', () => UI.fases()); clique('mSemFim', () => Jogo.iniciar(-1)); clique('mFeira', () => UI.feira('menu')); clique('som', () => UI.trocarSom()); clique('pSom', () => UI.trocarSom());
  clique('fVolta', () => UI.menu()); clique('fvVolta', () => { const f = Jogo.fase; if (UI.volta === 'prox') UI.abrirFase(f + 1); else if (UI.volta === 'repete') Jogo.iniciar(f, Jogo.meio); else UI.menu(); });
  clique('pausar', () => UI.pausar()); clique('pVai', () => { dedos.clear(); guia = null; Jogo.estado = 'jogo'; Som.start(); UI.jogo(); }); clique('pRe', () => { if (Save.som) Som.start(); Jogo.iniciar(Jogo.semFim ? -1 : Jogo.fase); }); clique('pMenu', () => { if (Save.som) Som.start(); UI.menu(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { UI.pausar(); Som.sleep(); Save.gravar(); } else if (Jogo.estado !== 'pausa') Som.start(); });

  // jogo só para celular: no computador aparece um aviso (?touch libera para teste)
  const celular = matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search); clique('pcVai', () => UI.menu());
  UI.menu(); if (!celular) UI.tela('pc');
  requestAnimationFrame(quadro);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
}
