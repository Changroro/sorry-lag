const CACHE = 'sorry-lag';
const FILES = ['./', 'index.html', 'game.js', 'sim.js', 'replay.js', 'scores.js', 'board.html', 'board.js', 'fonts/LilitaOne-Regular.ttf', 'fonts/Nunito.ttf'].map((f) => new URL(f, location).href);
// 'no-store' skips the browser's own HTTP cache, which could hand back an old file while the network works
const refresh = async () => (await caches.open(CACHE)).addAll(FILES.map((f) => new Request(f, { cache: 'no-store' })));

addEventListener('install', (e) => { skipWaiting(); e.waitUntil(refresh()); });
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
addEventListener('fetch', (e) => {
  if (!FILES.includes(e.request.url.split(/[?#]/)[0])) return;
  e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  if (e.request.mode === 'navigate') e.waitUntil(refresh().catch(() => {})); // all files together, so offline never mixes versions
});
