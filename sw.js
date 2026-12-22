/* Saves the offline check on the Kindle, then opens it from there. */
var CACHE = 'kindle-chess-offline-1';
var FILES = ['offline.html', 'engines/stockfish10-fast.js', 'engines/stockfish10-tables.bin'];
var base = self.registration.scope;
var urls = FILES.map(function (f) { return base + f; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(urls.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k.indexOf('kindle-chess-offline-') === 0 && k !== CACHE ? caches.delete(k) : null; }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = e.request.url.split('?')[0].split('#')[0];
  if (u === base + 'offline' || u === base + 'offline/') { u = base + 'offline.html'; }
  if (urls.indexOf(u) < 0) { return; }
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(u); }).then(function (r) { return r || fetch(e.request); }));
});
