// Service worker: guarda o jogo para funcionar offline depois da primeira visita
const CACHE = 'lua-na-garrafa-v1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'vendor/alfa-slab-one-latin-400-normal.woff2', 'vendor/zilla-slab-latin-500-normal.woff2', 'vendor/zilla-slab-latin-700-normal.woff2',
  'js/art.js', 'js/audio.js', 'js/levels.js', 'js/game.js', 'js/ui.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
// o endereço é dividido com os outros jogos: só apaga os caches antigos deste
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('lua-na-garrafa-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // rede primeiro (pega atualizações), cache se estiver offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
