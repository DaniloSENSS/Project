'use strict';
// Fases, textos e montagem dos galhos. A mesma fase sai sempre igual (semente fixa).
const FASES = [
  { nome: 'A mata', alt: 8000, gap: [78, 118], w: [74, 98], podre: 0.1, mola: 0.08, anda: 0.1, nuvem: 0, perigo: 'peneira', cada: [430, 620],
    verso: ['Na raiz da samaúma', 'o caçador fez tocaia:', 'tem peneira pendurada', 'esperando que ele caia.'], dica: 'As peneiras prendem saci. Passe longe ou gire o redemoinho para quebrar.' },
  { nome: 'O igarapé', alt: 9600, gap: [84, 128], w: [66, 92], podre: 0.08, mola: 0.05, anda: 0.4, nuvem: 0, perigo: 'peneira', cada: [800, 1100], iara: 1, boto: 1,
    verso: ['Sobe a água, desce o canto,', 'Iara chama do fundo.', 'Quem escuta sem cuidado', 'vai morar no outro mundo.'], dica: 'O canto da Iara puxa você para o lado dela. O boto ajuda: caia em cima dele.' },
  { nome: 'O fogo do Boitatá', alt: 11000, gap: [82, 126], w: [64, 88], podre: 0.24, mola: 0.1, anda: 0.12, nuvem: 0, perigo: 'brasa', cada: [520, 760], boitata: 1,
    verso: ['Cobra grande feita em brasa,', 'Boitatá subiu no galho.', 'Quem parar pra tomar fôlego', 'vira cinza no borralho.'], dica: 'O Boitatá vem subindo atrás de você. Não pare.' },
  { nome: 'A serra da Mula', alt: 11400, gap: [86, 132], w: [62, 84], podre: 0.1, mola: 0.08, anda: 0.16, nuvem: 0.3, perigo: 'peneira', cada: [900, 1300], mula: 1,
    verso: ['Lá na serra, sobre as nuvens,', 'bate um casco sem cabeça.', 'Se o clarão cruzar a noite,', 'saia antes que ela apareça.'], dica: 'Faixa piscando na tela? A Mula vai passar por ali. As nuvens somem e voltam.' },
  { nome: 'A toca da Cuca', alt: 6400, gap: [84, 130], w: [62, 84], podre: 0.16, mola: 0.08, anda: 0.24, nuvem: 0.12, perigo: 'peneira', cada: [430, 650], chefe: 1,
    verso: ['Toca da Cuca, afinal:', 'cheira a poção e a fumaça.', 'Três redemoinhos nela', 'e a garrafa se espedaça.'], dica: 'Só o redemoinho machuca a Cuca. Junte vagalumes, chegue perto e gire.' },
];
const INTRO = [
  { fig: 'roubo', verso: ['Numa noite sem cuidado,', 'a Cuca subiu a serra,', 'pôs a Lua na garrafa', 'e tampou, como quem enterra.', 'Quem vivia do luar', 'anda perdido na terra.'] },
  { fig: 'saci', verso: ['O Saci, de perna só,', 'mas pula que é um portento,', 'viu a mata toda escura,', 'ajeitou o gorro, atento,', 'e jurou trazer a Lua', 'montado no pé de vento.'] },
];
const FINAL = { fig: 'final', verso: ['Quebrou-se o vidro encantado,', 'a Lua voltou pro céu.', 'A Cuca correu pra toca,', 'a mata tirou o véu.', 'E o Saci, de perna só,', 'girou na ponta o chapéu.'] };
const FINAL15 = { fig: 'todos', verso: ['Quinze amigos libertados', 'pulam juntos no terreiro.', 'Nunca se viu numa noite', 'tanto gorro companheiro.'] };

function novaFase() { return { plats: [], flies: [], haz: [], jars: [], topo: 0, ultX: 180, ultTipo: 'galho', prox: 520, boto: 700 }; }

// Acrescenta galhos até a altura "ate". Todo galho do caminho está ao alcance de um pulo comum (cerca de 200).
function montar(L, cfg, r, ate, livre) {
  const R = (a, b) => a + r() * (b - a);
  while (L.topo < ate) {
    const y = L.topo + R(cfg.gap[0], cfg.gap[1]), w = Math.round(R(cfg.w[0], cfg.w[1]) / 6) * 6;
    let x = L.ultX + (r() < 0.5 ? -1 : 1) * R(50, 165); if (x < 50) x = R(60, 200); if (x > 310) x = R(160, 300);
    let q = r(), type = 'galho';
    if (L.ultTipo === 'galho' && y > 300) { if ((q -= cfg.podre) < 0) type = 'podre'; else if ((q -= cfg.mola) < 0) type = 'mola'; else if ((q -= cfg.nuvem) < 0) type = 'nuvem'; }
    const p = { x, y, w: type === 'mola' ? 54 : w, type, on: true, x0: x, fase: r() * TAU };
    if (type === 'galho' && y > 300 && r() < cfg.anda) { p.mv = R(30, 70); p.vel = R(0.8, 1.5); p.x0 = clamp(x, 50 + p.mv, 310 - p.mv); }
    L.plats.push(p);
    if (r() < 0.62) { const n = 3, dx = (x - L.ultX) / (n + 1); for (let i = 1; i <= n; i++) L.flies.push({ x: L.ultX + dx * i, y: L.topo + (y - L.topo) * i / (n + 1) + 52 }); }
    if (type === 'mola') for (let i = 0; i < 6; i++) L.flies.push({ x, y: y + 110 + i * 42 });
    // galho de apoio do outro lado, para ter escolha de caminho
    if (r() < 0.36) { const sx = x > 180 ? R(45, 110) : R(250, 315); L.plats.push({ x: sx, y: y + R(-20, 34), w: 60, type: r() < 0.3 ? 'podre' : 'galho', on: true, x0: sx, fase: 0 }); L.flies.push({ x: sx, y: y + 70 }); }
    if (y > L.prox && !(livre && livre(y))) {
      const t = cfg.perigo === 'mix' ? (r() < 0.5 ? 'peneira' : 'brasa') : cfg.perigo;
      if (t === 'peneira') L.haz.push({ t, x0: R(90, 270), y: y + 60, amp: R(50, 100), vel: R(1, 1.7), fase: r() * TAU, r: 21 });
      else L.haz.push({ t, x0: 180, y: y + 62, amp: 185, vel: R(0.55, 0.95) * (r() < 0.5 ? -1 : 1), fase: r() * TAU, r: 13 });
      L.prox = y + R(cfg.cada[0], cfg.cada[1]);
    }
    if (cfg.boto && y > L.boto) { L.haz.push({ t: 'boto', y: y - 20, per: 4.2, fase: r() * 4, dir: r() < 0.5 ? -1 : 1, r: 30, x: -99 }); L.boto = y + R(850, 1150); }
    L.topo = y; L.ultX = x; L.ultTipo = type;
  }
}
function criarFase(i) {
  const cfg = FASES[i], r = rng(1000 + i * 77), L = novaFase(), meio = cfg.alt / 2, perto = (y) => Math.abs(y - meio) < 160 || y > cfg.alt - 200;
  L.plats.push({ x: 180, y: 0, w: 340, type: 'galho', on: true, x0: 180, fase: 0 });
  montar(L, cfg, r, meio - 90, perto);
  // descanso no meio: o Curupira guarda este galho
  L.meio = L.topo + 95; L.plats.push({ x: 180, y: L.meio, w: 250, type: 'galho', on: true, x0: 180, fase: 0, curupira: true }); L.topo = L.meio; L.ultX = 180; L.ultTipo = 'galho';
  montar(L, cfg, r, cfg.alt - 90, perto);
  L.fim = L.topo + 100; L.plats.push({ x: 180, y: L.fim, w: 340, type: 'galho', on: true, x0: 180, fase: 0, fim: true });
  [0.24, 0.62, 0.86].forEach((f, n) => {
    const y = cfg.alt * f, base = L.plats.reduce((a, p) => (p.type === 'galho' && !p.mv && Math.abs(p.y - y) < Math.abs(a.y - y) ? p : a), L.plats[0]);
    L.jars.push({ n, x: base.x > 180 ? 34 : 326, y: base.y + 118 });
  });
  return L;
}
// Arena da Cuca
function criarArena(L) {
  const b = L.fim, add = (x, y, w, o = {}) => L.plats.push({ x, y: b + y, w, type: 'galho', on: true, x0: x, fase: 0, arena: true, ...o });
  add(70, 125, 84); add(290, 125, 84); add(180, 240, 90, { mv: 90, vel: 0.9 }); add(62, 345, 78); add(298, 345, 78);
}
