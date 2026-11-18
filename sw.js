/* ROUTY service worker — network-first for app shell, cache-first fallback for offline */
const CACHE = 'routy-v2';
const CORE = [
  './',
  './index.html',
  './style.css?v=28',
  './manifest.json',
  './js/main.js?v=28'
];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=> c.addAll(CORE)).catch(()=>{}));
  self.skipWaiting();
});

self.addEventListener('activate', e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=> Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=> self.clients.claim())
  );
});

self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return;

  // App shell / versioned assets: always try network first so new deploys appear immediately.
  if(req.mode === 'navigate' || /\.(js|css|html|json)(\?|$)/.test(url.pathname + url.search)){
    e.respondWith(
      fetch(req).then(resp=>{
        const copy = resp.clone();
        caches.open(CACHE).then(c=> c.put(req, copy)).catch(()=>{});
        return resp;
      }).catch(()=> caches.match(req).then(r=> r || caches.match('./index.html')))
    );
    return;
  }

  // Everything else: cache first, then network.
  e.respondWith(
    caches.match(req).then(r=> r || fetch(req).then(resp=>{
      const copy = resp.clone();
      caches.open(CACHE).then(c=> c.put(req, copy)).catch(()=>{});
      return resp;
    }))
  );
});
