// Service worker: guarda o jogo para funcionar offline depois da primeira visita
const CACHE = 'ultimo-sinal-v14';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/three-0.160.0.min.js',
  'vendor/barlow-latin-400-normal.woff2', 'vendor/barlow-latin-500-normal.woff2', 'vendor/barlow-latin-600-normal.woff2', 'vendor/barlow-condensed-latin-700-normal.woff2', 'vendor/barlow-condensed-latin-800-normal.woff2',
  'js/util.js', 'js/audio.js', 'js/materials.js', 'js/models.js', 'js/people.js', 'js/real.js', 'js/objetos.js', 'js/carros.js', 'js/world.js', 'js/hdr.js', 'js/game.js', 'js/ui.js', 'js/levels.js', 'js/story.js', 'js/main.js',
  'tex/caio_cor.webp', 'tex/socorrista_cor.webp', 'tex/socorrista_relevo.jpg', 'modelos/socorrista.bin',
  ...['parede', 'concreto', 'asfalto', 'piso', 'tijolo', 'madeira', 'pedra', 'metal', 'chapa', 'roupa', 'couro', 'pele', 'cabelo', 'cachos', 'sarja', 'malha', 'dobras'].flatMap((n) => [`tex/${n}_cor.webp`, `tex/${n}_relevo.jpg`, `tex/${n}_brilho.jpg`]),
  ...['moan1', 'moan2', 'moan3', 'growl1', 'growl2', 'ataque', 'morte', 'mordida', 'clique', 'rugido', 'coro', 'ossos', 'agonia', 'corre'].map((n) => `som/${n}.mp3`)];
// os personagens e objetos (uns 19 MB) descem depois, sem segurar a abertura do jogo
const GENTE = ['lia', 'helena', 'bento', 'nina', 'brandt', 'davi', 'enfermo', 'guarda', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'cient', 'cient2', 'crianca', 'celia', 'marcos', 'anselmo', 'osmar', 'marlene', 'nu', 'bombeiro', 'noiva'].flatMap((n) => [`modelos/${n}.bin`, `tex/${n}_cor.webp`, `tex/${n}_relevo.jpg`])
  .concat(['carro', 'barril', 'barreira', 'caixa1', 'caixa2', 'mesa', 'tv', 'cadeira', 'estante', 'papelao', 'banco', 'saco', 'lixeira', 'pneu', 'gerador', 'kit', 'municao', 'pecas', 'pistola', 'fuzil', 'rodas', 'mala', 'quadro'].flatMap((n) => [`modelos/obj_${n}.bin`, `tex/obj_${n}_cor.webp`, `tex/obj_${n}_relevo.jpg`]));
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('message', (e) => { if (e.data === 'gente') e.waitUntil(caches.open(CACHE).then(async (c) => { for (const f of GENTE) if (!(await c.match(f))) await c.add(f).catch(() => {}); })); });
// o endereço é dividido com o jogo do Joaquim: só apaga os caches antigos deste jogo
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ultimo-sinal-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // rede primeiro (pega atualizações), cache se estiver offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
