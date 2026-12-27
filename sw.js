// 登陸頁:有網路先拿新的,沒網路用存著的。遊戲(game.html):一律用登陸頁下載並核對過的那份,沒有才上網拿
const SHELL = 'tks-shell', GAME = 'tks-game';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(b => b.addAll(['./', 'cover.jpg?v=2', 'manifest.webmanifest']))); }); // 第一次開就先存好,之後沒網路也打得開
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.search.includes('fresh=')) return; // 登陸頁自己在下載新版
  if (u.pathname.endsWith('/game.html')) return void e.respondWith(caches.open(GAME).then(b => b.match('game.html')).then(r => r || fetch(e.request)));
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(SHELL).then(b => b.put(e.request, c))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
