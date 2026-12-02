'use strict';
// ===== Raridades =====
const RARITY = [
  { n: 'Comum', c: '#b9b9b9', mul: 1.0 },
  { n: 'Incomum', c: '#5fd05f', mul: 1.15 },
  { n: 'Raro', c: '#4aa8ff', mul: 1.32 },
  { n: 'Épico', c: '#c06bff', mul: 1.55 },
  { n: 'Lendário', c: '#ffb52e', mul: 1.85 },
];

const COLORS = {
  any: ['#3b6ea8', '#b23a3a', '#2e8b57', '#d4a017', '#6a4c93', '#222222', '#e8e8e8', '#e07b39', '#1aa3a3', '#c2185b', '#556b2f', '#8d6e63'],
  dark: ['#1f1f1f', '#3a2a1e', '#2b2f3a', '#4a1f1f'],
  olive: ['#55603a', '#6b6b3a', '#4b5a33', '#3d4a2c'],
  helmet: ['#f1c40f', '#e67e22', '#eeeeee', '#3a7bd5'],
  moto: ['#111111', '#c0392b', '#ecf0f1', '#2c3e50', '#16a085'],
  denim: ['#2a3550', '#3b4f7a', '#1c2438', '#5d6d8a'],
  khaki: ['#8b7d5b', '#6e6250', '#a08f6a', '#4d4639'],
  white: ['#f2f2f2', '#e6f0f0'],
  fire: ['#c9a15a', '#b23a1a'],
  suit: ['#1b1b1b', '#1f2a44', '#4a4a4a', '#5b1a1a'],
  steel: ['#8a8f98', '#6c717a', '#a3a9b2'],
};

// ===== Itens =====
// minCh: capítulo mínimo em que aparece como loot
const ITEMS = {
  // --- Armas brancas ---
  punhos: { name: 'Punhos', type: 'weapon', icon: '✊', kind: 'melee', dmg: 9, rate: 2.6, range: 36, arc: 1.4, knock: 120, stam: 5, noise: 40, look: 'none', desc: 'Melhor que nada. Bem pouco melhor.', noLoot: true },
  taco: { name: 'Taco de Beisebol', type: 'weapon', icon: '🏏', kind: 'melee', dmg: 18, rate: 1.9, range: 54, arc: 1.8, knock: 280, stam: 9, noise: 60, look: 'bat', minCh: 0, desc: 'Clássico. Ótimo para afastar zumbis.' },
  cano: { name: 'Cano de Ferro', type: 'weapon', icon: '🔧', kind: 'melee', dmg: 23, rate: 1.5, range: 52, arc: 1.6, knock: 260, stam: 11, noise: 70, look: 'pipe', minCh: 0, desc: 'Pesado e confiável.' },
  facao: { name: 'Facão', type: 'weapon', icon: '🔪', kind: 'melee', dmg: 26, rate: 2.3, range: 46, arc: 1.5, knock: 90, stam: 8, noise: 40, look: 'blade', minCh: 0, desc: 'Rápido e afiado. Chance crítica +8%.', crit: 8 },
  machado: { name: 'Machado de Incêndio', type: 'weapon', icon: '🪓', kind: 'melee', dmg: 44, rate: 1.1, range: 58, arc: 1.7, knock: 320, stam: 15, noise: 70, look: 'axe', minCh: 1, desc: 'Abre portas e crânios.' },
  katana: { name: 'Katana', type: 'weapon', icon: '🗡️', kind: 'melee', dmg: 38, rate: 2.1, range: 64, arc: 2.0, knock: 140, stam: 10, noise: 30, look: 'katana', minCh: 2, desc: 'Lâmina lendária de um colecionador. Crítico +12%.', crit: 12 },
  marreta: { name: 'Marreta', type: 'weapon', icon: '🔨', kind: 'melee', dmg: 70, rate: 0.75, range: 60, arc: 2.0, knock: 480, stam: 22, noise: 90, look: 'hammer', minCh: 2, desc: 'Lenta, devastadora. Atordoa inimigos.', stun: 0.6 },
  // --- Armas de fogo ---
  pistola: { name: 'Pistola 9mm', type: 'weapon', icon: '🔫', kind: 'ranged', dmg: 20, rate: 4, ammo: 'm9', mag: 12, reload: 1.2, spread: 0.05, pellets: 1, speed: 950, pierce: 0, auto: false, noise: 480, sfx: 'shoot', look: 'pistol', minCh: 0, knock: 60, desc: 'Confiável. Usa munição de pistola.' },
  revolver: { name: 'Revólver .38', type: 'weapon', icon: '🔫', kind: 'ranged', dmg: 48, rate: 1.7, ammo: 'm9', mag: 6, reload: 1.9, spread: 0.02, pellets: 1, speed: 1100, pierce: 1, auto: false, noise: 520, sfx: 'rifle', look: 'revolver', minCh: 1, knock: 160, desc: 'Lento, mas cada tiro conta. Atravessa 1 inimigo.' },
  smg: { name: 'Submetralhadora', type: 'weapon', icon: '🔫', kind: 'ranged', dmg: 13, rate: 11, ammo: 'm9', mag: 30, reload: 1.8, spread: 0.13, pellets: 1, speed: 900, pierce: 0, auto: true, noise: 560, sfx: 'shoot', look: 'smg', minCh: 2, knock: 40, desc: 'Rajada contínua. Gasta munição rápido.' },
  espingarda: { name: 'Espingarda', type: 'weapon', icon: '🔫', kind: 'ranged', dmg: 15, rate: 1.2, ammo: 'cart', mag: 6, reload: 2.2, spread: 0.36, pellets: 7, speed: 760, pierce: 0, auto: false, noise: 650, sfx: 'shotgun', look: 'shotgun', minCh: 1, knock: 140, desc: 'Devastadora de perto. Usa cartuchos.' },
  rifle: { name: 'Rifle de Caça', type: 'weapon', icon: '🔫', kind: 'ranged', dmg: 95, rate: 0.9, ammo: 'rif', mag: 5, reload: 2.1, spread: 0.0, pellets: 1, speed: 1500, pierce: 4, auto: false, noise: 700, sfx: 'rifle', look: 'rifle', minCh: 2, knock: 220, desc: 'Atravessa até 4 inimigos.' },
  besta: { name: 'Besta', type: 'weapon', icon: '🏹', kind: 'ranged', dmg: 72, rate: 1, ammo: 'flecha', mag: 1, reload: 0.9, spread: 0.0, pellets: 1, speed: 820, pierce: 2, auto: false, noise: 80, sfx: 'bow', look: 'crossbow', minCh: 1, knock: 120, arrow: true, desc: 'Silenciosa! Não atrai a horda.' },
  // --- Munição ---
  m9: { name: 'Munição de Pistola', type: 'ammo', icon: '🟡', stack: 150, q: [8, 18], desc: 'Para pistola, revólver e submetralhadora.' },
  cart: { name: 'Cartuchos', type: 'ammo', icon: '🔴', stack: 48, q: [4, 9], desc: 'Para espingarda.' },
  rif: { name: 'Munição de Rifle', type: 'ammo', icon: '🟤', stack: 40, q: [3, 6], desc: 'Para o rifle de caça.' },
  flecha: { name: 'Flechas', type: 'ammo', icon: '➵', stack: 30, q: [3, 7], desc: 'Para a besta.' },
  // --- Consumíveis ---
  bandagem: { name: 'Bandagem', type: 'consumable', icon: '🩹', stack: 10, heal: 25, desc: 'Recupera 25 de vida.' },
  enlatado: { name: 'Comida Enlatada', type: 'consumable', icon: '🥫', stack: 10, heal: 15, stamina: 40, desc: 'Recupera 15 de vida e 40 de energia.' },
  kit: { name: 'Kit Médico', type: 'consumable', icon: '💉', stack: 5, heal: 70, cure: true, desc: 'Recupera 70 de vida e cura veneno.' },
  energetico: { name: 'Energético', type: 'consumable', icon: '⚡', stack: 5, buff: 'energia', dur: 25, desc: 'Energia infinita e +15% velocidade por 25s.' },
  antidoto: { name: 'Antídoto', type: 'consumable', icon: '🧪', stack: 5, cure: true, buff: 'imune', dur: 30, minCh: 1, desc: 'Cura veneno e dá imunidade por 30s.' },
  analgesico: { name: 'Analgésico', type: 'consumable', icon: '💊', stack: 5, buff: 'resist', dur: 30, heal: 10, desc: '+12 de armadura por 30s.' },
  // --- Arremessáveis ---
  granada: { name: 'Granada', type: 'throwable', icon: '💣', stack: 6, dmg: 140, radius: 100, desc: 'Explode após 1,2s. Cuidado com o raio!' },
  molotov: { name: 'Coquetel Molotov', type: 'throwable', icon: '🍾', stack: 6, dmg: 32, radius: 85, fire: true, desc: 'Cria uma área de fogo por 5s.' },
  // --- Roupas: Cabeça ---
  bone: { name: 'Boné', type: 'clothing', slot: 'head', style: 'cap', icon: '🧢', armor: 1, colors: COLORS.any, minCh: 0, desc: 'Estilo acima de tudo.' },
  gorro: { name: 'Gorro', type: 'clothing', slot: 'head', style: 'beanie', icon: '🧶', armor: 1, bonus: { stam: 10 }, colors: COLORS.any, minCh: 0, desc: 'Quentinho. +10 energia máx.' },
  bandana: { name: 'Bandana', type: 'clothing', slot: 'head', style: 'bandana', icon: '🎗️', armor: 0, bonus: { crit: 5, speed: 3 }, colors: COLORS.any, minCh: 0, desc: 'Visual de sobrevivente. +5% crítico, +3% velocidade.' },
  capObra: { name: 'Capacete de Obra', type: 'clothing', slot: 'head', style: 'hardhat', icon: '⛑️', armor: 4, colors: COLORS.helmet, minCh: 0, desc: 'Protege a cabeça de queda... e de mordidas.' },
  cowboy: { name: 'Chapéu de Cowboy', type: 'clothing', slot: 'head', style: 'cowboy', icon: '🤠', armor: 2, bonus: { crit: 10 }, colors: ['#7a4a22', '#2b1a10', '#c9a46a', '#eeeeee'], minCh: 1, desc: '+10% chance crítica.' },
  capMoto: { name: 'Capacete de Moto', type: 'clothing', slot: 'head', style: 'moto', icon: '🪖', armor: 7, bonus: { speed: -2 }, colors: COLORS.moto, minCh: 1, desc: 'Muita proteção. Visão meio abafada.' },
  mascara: { name: 'Máscara de Gás', type: 'clothing', slot: 'head', style: 'gasmask', icon: '😷', armor: 3, bonus: { poisonImmune: 1 }, colors: ['#4a4f55', '#2f3338', '#556b2f'], minCh: 1, desc: 'Imunidade total ao ácido e veneno.' },
  capMil: { name: 'Capacete Militar', type: 'clothing', slot: 'head', style: 'military', icon: '🪖', armor: 9, colors: COLORS.olive, minCh: 2, desc: 'Padrão do exército.' },
  // --- Roupas: Torso ---
  camiseta: { name: 'Camiseta', type: 'clothing', slot: 'body', style: 'tshirt', icon: '👕', armor: 0, colors: COLORS.any, minCh: 0, desc: 'Básica e confortável.' },
  regata: { name: 'Regata', type: 'clothing', slot: 'body', style: 'tank', icon: '🎽', armor: 0, bonus: { speed: 3 }, colors: COLORS.any, minCh: 0, desc: '+3% velocidade.' },
  moletom: { name: 'Moletom com Capuz', type: 'clothing', slot: 'body', style: 'hoodie', icon: '🧥', armor: 2, bonus: { stam: 10 }, colors: COLORS.any, minCh: 0, desc: '+10 energia máx.' },
  jaqueta: { name: 'Jaqueta de Couro', type: 'clothing', slot: 'body', style: 'jacket', icon: '🧥', armor: 5, colors: ['#1f1f1f', '#4a2c1a', '#5b1a1a', '#2b2f3a'], minCh: 0, desc: 'Resistente a arranhões.' },
  jaleco: { name: 'Jaleco Médico', type: 'clothing', slot: 'body', style: 'labcoat', icon: '🥼', armor: 2, bonus: { heal: 35 }, colors: COLORS.white, minCh: 1, desc: 'Itens de cura curam +35%.' },
  bombeiro: { name: 'Uniforme de Bombeiro', type: 'clothing', slot: 'body', style: 'firefighter', icon: '🧑‍🚒', armor: 7, bonus: { fireImmune: 1 }, colors: COLORS.fire, minCh: 1, desc: 'Imune a fogo.' },
  colete: { name: 'Colete à Prova de Balas', type: 'clothing', slot: 'body', style: 'vest', icon: '🦺', armor: 11, bonus: { speed: -5 }, colors: ['#1f2a44', '#3d4a2c', '#1b1b1b'], minCh: 1, desc: 'Muita proteção, um pouco pesado.' },
  terno: { name: 'Terno Elegante', type: 'clothing', slot: 'body', style: 'suit', icon: '🤵', armor: 3, bonus: { crit: 12 }, colors: COLORS.suit, minCh: 2, desc: 'O fim do mundo com classe. +12% crítico.' },
  armadura: { name: 'Armadura Improvisada', type: 'clothing', slot: 'body', style: 'armor', icon: '🛡️', armor: 17, bonus: { speed: -9 }, colors: COLORS.steel, minCh: 3, minRar: 2, desc: 'Placas de metal soldadas. Tanque ambulante.' },
  // --- Roupas: Pernas ---
  jeans: { name: 'Calça Jeans', type: 'clothing', slot: 'legs', style: 'pants', icon: '👖', armor: 1, colors: COLORS.denim, minCh: 0, desc: 'Durável.' },
  bermuda: { name: 'Bermuda', type: 'clothing', slot: 'legs', style: 'shorts', icon: '🩳', armor: 0, bonus: { speed: 6 }, colors: COLORS.any, minCh: 0, desc: '+6% velocidade.' },
  cargo: { name: 'Calça Cargo', type: 'clothing', slot: 'legs', style: 'pants', icon: '👖', armor: 2, bonus: { slots: 2 }, colors: COLORS.khaki, minCh: 0, desc: 'Bolsos extras: +2 espaços.' },
  calcaCouro: { name: 'Calça de Couro', type: 'clothing', slot: 'legs', style: 'pants', icon: '👖', armor: 4, colors: COLORS.dark, minCh: 1, desc: 'Resistente.' },
  calcaMil: { name: 'Calça Militar', type: 'clothing', slot: 'legs', style: 'pants', icon: '👖', armor: 5, bonus: { slots: 2 }, colors: COLORS.olive, minCh: 2, desc: 'Reforçada. +2 espaços.' },
  // --- Mochilas ---
  mochilaEsc: { name: 'Mochila Escolar', type: 'clothing', slot: 'back', style: 'pack', icon: '🎒', armor: 0, bonus: { slots: 4 }, colors: COLORS.any, minCh: 0, desc: '+4 espaços no inventário.' },
  mochilaTri: { name: 'Mochila de Trilha', type: 'clothing', slot: 'back', style: 'packbig', icon: '🎒', armor: 1, bonus: { slots: 8 }, colors: ['#e07b39', '#2e8b57', '#3b6ea8', '#b23a3a'], minCh: 1, desc: '+8 espaços no inventário.' },
  mochilaMil: { name: 'Mochila Militar', type: 'clothing', slot: 'back', style: 'packbig', icon: '🎒', armor: 2, bonus: { slots: 12 }, colors: COLORS.olive, minCh: 2, desc: '+12 espaços no inventário.' },
  // --- Notas ---
  nota: { name: 'Página de Diário', type: 'note', icon: '📜', desc: 'Alguém escreveu isso antes de morrer. Use para ler.' },
};
const SLOT_NAMES = { head: 'Cabeça', body: 'Torso', legs: 'Pernas', back: 'Mochila', w1: 'Arma 1', w2: 'Arma 2' };

// ===== Inimigos =====
const ENEMIES = {
  comum: { name: 'Zumbi', hp: 45, spd: 58, dmg: 10, r: 12, xp: 10, reach: 30, atkCd: 1.1, windup: 0.38, scale: 1, sight: 240 },
  corredor: { name: 'Corredor', hp: 28, spd: 140, dmg: 7, r: 11, xp: 14, reach: 28, atkCd: 0.8, windup: 0.25, scale: 0.95, sight: 300 },
  brutamontes: { name: 'Brutamontes', hp: 240, spd: 44, dmg: 26, r: 20, xp: 45, reach: 40, atkCd: 1.6, windup: 0.6, scale: 1.55, sight: 260, knockRes: 0.85, charge: true },
  cuspidor: { name: 'Cuspidor', hp: 38, spd: 52, dmg: 8, r: 12, xp: 18, reach: 30, atkCd: 1.2, windup: 0.4, scale: 1.05, sight: 320, spitter: true },
  explosivo: { name: 'Explosivo', hp: 32, spd: 100, dmg: 45, r: 13, xp: 20, reach: 34, atkCd: 1, windup: 0.6, scale: 1.1, sight: 280, exploder: true },
  lider: { name: 'Líder da Horda', hp: 480, spd: 66, dmg: 22, r: 17, xp: 140, reach: 40, atkCd: 1.0, windup: 0.45, scale: 1.35, sight: 340, knockRes: 0.7, leader: true },
  supremo: { name: 'Zumbi Supremo', hp: 2600, spd: 58, dmg: 34, r: 34, xp: 1200, reach: 66, atkCd: 1.3, windup: 0.55, scale: 2.6, sight: 2000, knockRes: 0.97, boss: true },
};

// ===== Recipientes de loot =====
const CONTAINERS = {
  lixeira: { name: 'Lixeira', n: [1, 2], w: { ammo: 3, consumable: 4, throwable: 1, clothing: 2, weapon: 0.8, note: 0.6 } },
  carro: { name: 'Carro Abandonado', n: [1, 3], w: { ammo: 4, weapon: 2, clothing: 2, consumable: 2, throwable: 1.5, note: 0.5 } },
  armario: { name: 'Armário', n: [1, 3], w: { clothing: 5, consumable: 2, ammo: 2, weapon: 1.2, note: 1 } },
  geladeira: { name: 'Geladeira', n: [1, 2], w: { consumable: 6, throwable: 1.5 } },
  maleta: { name: 'Maleta Médica', n: [2, 3], w: { consumable: 9, clothing: 1 } },
  gaveta: { name: 'Gaveteiro', n: [1, 2], w: { consumable: 3, ammo: 3, note: 2, clothing: 1 } },
  caixa: { name: 'Caixa de Suprimentos', n: [2, 3], w: { ammo: 4, weapon: 2, throwable: 2, consumable: 2, clothing: 2 } },
  militar: { name: 'Caixa Militar', n: [2, 4], w: { ammo: 5, weapon: 3, throwable: 3, clothing: 3 }, rar: 18 },
};

// ===== Capítulos =====
const CHAPTERS = [
  { name: 'Capítulo 1 — Rua dos Ipês', sub: 'O bairro onde tudo começou', theme: 'bairro', enemies: [['comum', 8], ['corredor', 2]], count: 30, dark: 0.55, containers: ['lixeira', 'carro', 'armario', 'geladeira'], obj: 'Derrote o Líder da Horda e pegue a chave do portão' },
  { name: 'Capítulo 2 — Hospital São Lázaro', sub: 'Onde a infecção foi tratada... e falhou', theme: 'hospital', enemies: [['comum', 6], ['corredor', 3], ['cuspidor', 3]], count: 36, dark: 0.72, containers: ['maleta', 'armario', 'gaveta', 'lixeira'], obj: 'Encontre o Líder da Horda e pegue o cartão de acesso' },
  { name: 'Capítulo 3 — Centro em Chamas', sub: 'A cidade que nunca dorme, agora nunca morre', theme: 'cidade', enemies: [['comum', 6], ['corredor', 4], ['cuspidor', 2], ['brutamontes', 2], ['explosivo', 2]], count: 42, dark: 0.6, containers: ['carro', 'caixa', 'lixeira', 'armario'], obj: 'Derrote o Líder e pegue a chave do metrô' },
  { name: 'Capítulo 4 — Laboratório Ômega', sub: 'O berço do Zumbi Supremo', theme: 'lab', enemies: [['comum', 5], ['corredor', 4], ['cuspidor', 3], ['brutamontes', 2], ['explosivo', 3]], count: 46, dark: 0.78, containers: ['militar', 'maleta', 'armario', 'caixa'], obj: 'Pegue o cartão do Líder e desça até o Ninho' },
  { name: 'Final — O Ninho do Supremo', sub: 'Marina está logo ali', theme: 'arena', boss: true, dark: 0.5, enemies: [], count: 0, containers: [], obj: 'Derrote o Zumbi Supremo!' },
];
const KEY_NAMES = ['Chave do Portão', 'Cartão de Acesso', 'Chave do Metrô', 'Cartão do Ninho'];

// ===== História =====
const STORY = {
  intro: [
    { who: 'narrador', t: 'Dia 47 depois do Surto. A cidade de Vale Cinzento caiu em menos de uma semana.' },
    { who: 'narrador', t: 'Joaquim e Marina sobreviveram juntos, escondidos numa casa no fim da Rua dos Ipês.' },
    { who: 'marina', t: 'Joaquim, os remédios acabaram. Vou até a farmácia da esquina, volto antes de escurecer.' },
    { who: 'joaquim', t: 'Leva o rádio. Qualquer coisa, me chama. Qualquer coisa mesmo, Marina.' },
    { who: 'narrador', t: 'Horas depois, o rádio chiou.' },
    { who: 'radio', t: '"Joaquim! Tem alguma coisa aqui... um zumbi ENORME... os outros obedecem ele... ele tá me levando—" *chiado*' },
    { who: 'joaquim', t: 'MARINA! Aguenta firme. Eu vou te encontrar. Nem que eu tenha que atravessar a cidade inteira.' },
    { who: 'narrador', t: 'Os sobreviventes o chamam de Zumbi Supremo. Ele comanda a horda... e levou Marina.' },
    { who: 'narrador', t: 'Dica: revire lixeiras, carros e armários (E). Roupas encontradas mudam o visual e dão bônus. Salve no menu de pausa (Esc).' },
  ],
  ch1: [
    { who: 'joaquim', t: 'Achei o lenço da Marina perto do portão... o rastro leva pro Hospital São Lázaro.' },
    { who: 'radio', t: '"...alguém na escuta? Aqui é o Dr. Válter. Se você está atrás da criatura grande, ela passou pelo hospital."' },
    { who: 'joaquim', t: 'Doutor, ele levou minha namorada. Como eu paro esse monstro?' },
    { who: 'radio', t: '"Não pare. Mate. Mas cuidado com os Cuspidores no hospital: o ácido deles envenena. Antídotos e máscaras ajudam."' },
  ],
  ch2: [
    { who: 'radio', t: '"Joaquim, eu preciso te contar a verdade. O Supremo foi o Paciente Zero. Ele era meu paciente no Laboratório Ômega."' },
    { who: 'joaquim', t: 'Você CRIOU essa coisa?!' },
    { who: 'radio', t: '"Eu tentei curá-lo. O vírus o fez evoluir. Ele quer a Marina porque ela é imune. Ela pode ser... a cura."' },
    { who: 'joaquim', t: 'Então ela é mais importante do que nunca. Onde fica o laboratório?' },
    { who: 'radio', t: '"Do outro lado do centro. Brutamontes e Explosivos tomaram as ruas. Mantenha distância deles."' },
  ],
  ch3: [
    { who: 'supremo', t: '"...JOAQUIM... EU OUÇO SEUS PASSOS... A FÊMEA IMUNE SERÁ A MÃE DE UMA NOVA RAÇA..."' },
    { who: 'joaquim', t: '(Ele fala dentro da minha cabeça...?)' },
    { who: 'marina', t: '"Joaquim... se estiver ouvindo... eu tô bem. Ele não me machucou. Ainda. Por favor... corre."' },
    { who: 'joaquim', t: 'Tô chegando, Marina. Laboratório Ômega, aqui vou eu.' },
  ],
  arena: [
    { who: 'marina', t: 'JOAQUIM! Você veio!' },
    { who: 'joaquim', t: 'Eu prometi, não prometi? Fica longe da grade!' },
    { who: 'supremo', t: '"PEQUENO HUMANO. VOCÊ ATRAVESSOU MINHA CIDADE. AGORA VAI ALIMENTAR MEUS FILHOS."' },
    { who: 'joaquim', t: 'Você vai devolver a Marina. Por bem... ou por mal.' },
    { who: 'narrador', t: 'Dica: quando ele investir contra uma parede, fica atordoado e recebe dano dobrado. Role (Espaço) para desviar!' },
  ],
  victory: [
    { who: 'supremo', t: '"IMPOSSÍVEL... A HORDA... SEM MIM... ELES... VÃO... PARAR..."' },
    { who: 'narrador', t: 'O Zumbi Supremo cai. Por toda a cidade, os zumbis param, confusos, como se tivessem perdido o rumo.' },
    { who: 'narrador', t: 'Vá até a jaula e liberte a Marina (E).' },
  ],
  ending: [
    { who: 'marina', t: 'Joaquim... você tá horrível. E é a coisa mais linda que eu já vi.' },
    { who: 'joaquim', t: 'Acabou. Ele se foi. Vamos pra casa.' },
    { who: 'radio', t: '"Joaquim, Marina... aqui é o Válter. Com o sangue dela, consigo fazer a vacina. Vocês salvaram muito mais que vocês mesmos."' },
    { who: 'marina', t: 'Então vamos lá, herói. Ainda tem um mundo inteiro pra consertar.' },
    { who: 'narrador', t: 'Naquela manhã, pela primeira vez em 47 dias, o sol nasceu sobre Vale Cinzento. E pareceu um começo.' },
  ],
};

const NOTES = [
  'Dia 3. Os vizinhos do 12 pararam de gritar. Não sei se isso é bom ou ruim.',
  'Se você ler isto: zumbis seguem o barulho. Armas de fogo atraem a rua inteira. Use a faca quando der.',
  'O hospital recebeu um paciente do Laboratório Ômega. Os médicos o chamavam de "Zero". Ele não sangrava.',
  'Aqueles que cospem verde... não respire perto. A máscara do almoxarifado salvou minha vida.',
  'Vi um gigante quebrando um ônibus no meio. Os outros zumbis abriam caminho pra ele, como soldados.',
  'Dr. Válter, se estiver vivo: a sujeita imune existe. Ela mora na Rua dos Ipês. NÃO deixe o Zero encontrá-la.',
  'Os explosivos piscam antes de estourar. Se piscar, corre.',
  'Escondi uma caixa de munição no carro azul. Ou era o vermelho? Minha cabeça já não funciona direito...',
  'Sinto fome. Muita fome. Minha pele está fria. Se eu virar um deles, alguém, por favor, me pare.',
];

const TIPS = [
  'Armas de fogo fazem barulho e atraem zumbis de longe. A besta é silenciosa.',
  'Rolar (Espaço) deixa você invulnerável por um instante.',
  'Zumbis piscam em branco antes de atacar. É a sua deixa para recuar.',
  'Roupas dão armadura e bônus. Combine peças para criar seu visual!',
  'Mochilas aumentam o espaço do inventário.',
  'Você pode vestir a Marina com roupas que encontrar. Ela vai usá-las no final!',
  'Pressione H para usar o melhor item de cura rapidamente.',
  'Itens dourados são Lendários. Fique de olho no brilho!',
  'Explosivos piscam e explodem: deixe-os perto de outros zumbis.',
  'O Líder da Horda carrega a chave da saída de cada capítulo.',
  'O jogo salva automaticamente no início de cada capítulo.',
  'Pontos de atributo ganhos ao subir de nível são distribuídos no inventário (I).',
  'Molotovs criam áreas de fogo. O Uniforme de Bombeiro deixa você imune.',
  'Ao atacar, a mira trava sozinha no inimigo. Clique perto de quem você quer acertar primeiro.',
];

const DEATH_QUOTES = [
  'Marina ainda espera por você...',
  'Até os heróis tropeçam. Levante-se, Joaquim.',
  'A horda venceu esta batalha. Não a guerra.',
  'Respire fundo. Recarregue. Tente de novo.',
  '"Nem que eu tenha que atravessar a cidade inteira." — Joaquim',
];

// Visual base dos personagens
const BASE_LOOK = {
  joaquim: { skin: '#e2b48c', hair: 'short', hairColor: '#3a2618', beard: true, defBody: { style: 'tshirt', color: '#3b6ea8' }, defLegs: { style: 'pants', color: '#2a3550' } },
  marina: { skin: '#c68c62', hair: 'long', hairColor: '#5a2414', female: true, defBody: { style: 'tank', color: '#c0392b' }, defLegs: { style: 'pants', color: '#2b2b33' } },
  valter: { skin: '#e8c3a0', hair: 'bald', hairColor: '#999', beard: true, defBody: { style: 'labcoat', color: '#f2f2f2' }, defLegs: { style: 'pants', color: '#444' }, head: { style: 'none' } },
};
