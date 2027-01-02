const CACHE = 'cuba-vi-v71';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('cuba-vi-') && n !== CACHE).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
// Primero la copia guardada (abre rápido y sin internet); se actualiza por detrás
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) {
      // Si el juego publicado cambió, avisa a la pantalla abierta
      const old = hit.headers.get('etag');
      e.waitUntil(net.then(async r => {
        const tag = r.headers.get('etag');
        if (e.request.mode !== 'navigate' || !r.ok || !old || !tag || old === tag) return;
        await new Promise(done => setTimeout(done, 5000));
        (await self.clients.matchAll({ type: 'window' })).forEach(w => w.postMessage('nueva-version'));
      }).catch(() => {}));
      return hit;
    }
    return net;
  }));
});
