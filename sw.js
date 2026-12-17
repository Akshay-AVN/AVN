// AVN EcoPlates — lets the installed app open fast and still show the last version with a weak signal.
// Your own files (the dashboard) always try the network first, so uploads to GitHub show up straight away.
// Libraries from CDNs have fixed versions, so they're kept after the first download.
// Supabase (your data) is never cached here — it always goes straight to the database.
const CACHE = 'avn-app-f944b98ac1';
const CDN = ['unpkg.com', 'cdn.jsdelivr.net', 'cdn.tailwindcss.com'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('avn-app-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
  }
});

// Worker app messages (punch in / out, sheets taken, bundle finished) sent to the owner's phone.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'AVN EcoPlates', {
    body: d.body || '', icon: 'icon-192.png', badge: 'favicon-32.png', tag: d.tag || undefined,
    data: { url: d.url || './?tab=workers' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './?tab=workers', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => c.url.startsWith(self.registration.scope) && !c.url.includes('worker.html'));
    if (win) return win.focus().then((w) => (w && w.navigate ? w.navigate(url) : w));
    return self.clients.openWindow(url);
  }));
});
