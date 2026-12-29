/* Répertoire Reggae : consultation hors connexion.
   - pages (accueil, fiches artistes) : réseau d'abord (toujours revérifié, pour voir les mises à jour tout de suite), copie gardée pour le hors-ligne
   - petits fichiers (icônes, images, polices, supabase-js) : copie locale, rafraîchie en arrière-plan
   - vidéos YouTube, musique et données en direct : jamais mis en cache (le site garde déjà sa liste) */
const V = 'rr-v2', SHELL = ['./', 'favicon.svg', 'favicon-48.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const small = u => /\.(png|svg|jpg|jpeg|webp|ico|css|woff2?|webmanifest)$/i.test(u.pathname);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin && u.pathname.startsWith('/repertoire-reggae/');
  if (r.mode === 'navigate' && same) {
    e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./'))));
    return;
  }
  const cdn = (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('supabase-js')) || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if ((same && small(u)) || cdn) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(m => {
      const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m);
      return m || net;
    })));
  }
});
