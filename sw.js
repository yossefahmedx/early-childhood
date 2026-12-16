const CACHE = 'ecd-v23';
/* الكاش المسبق للـHTML/CSS/JS بس — ملفات الصوت الكبيرة بتتخزن عند الطلب (runtime cache) */
const ASSETS = [
  './', 'index.html', 'style.css', 'app.js', 'features.js', 'listen.js', 'channel.jpg', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon.svg', 'apple-touch-icon.png', 'maskable-512.png',
  'favicon-32.png', 'favicon-16.png', 'data/subjects.js',
  'data/play.js', 'data/behavior.js', 'data/personality.js', 'data/ethics.js',
  'data/socio.js', 'data/materials.js', 'data/diseases.js', 'data/counseling.js', 'data/explain.js', 'data/explain-behavior.js', 'data/explain-counseling.js', 'data/explain-diseases.js', 'data/explain-ethics.js', 'data/explain-materials.js', 'data/explain-personality.js', 'data/explain-play.js', 'data/explain-socio.js'
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(ASSETS.map((u) =>
      fetch(new Request(u, { cache: 'reload' })).then((r) => (r && r.ok ? c.put(u, r) : null)).catch(() => null)
    ))).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
