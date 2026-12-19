/* ============================================================
   Bharat Darshan â€” service worker
   Offline app shell + state data + third-party assets.
   Caches: bd-static-v46 (app), bd-runtime-v1 (cross-origin).
   Dependency-free.
   ============================================================ */
'use strict';

var STATIC_CACHE = 'bd-static-v46';
var RUNTIME_CACHE = 'bd-runtime-v1';
var SCOPE = new URL('./', self.location.href);
var INDEX_URL = new URL('./index.html', SCOPE).href;
var TIMEOUT_MS = 6000;

var APP_SHELL = [
  './index.html', './explore.html', './coverage.html', './plan.html',
  './credits.html', './css/style.css', './js/app.js',
  './js/i18n.js', './js/world-map.js', './js/pwa.js', './favicon.svg', './icon.svg', './manifest.webmanifest',
  './data/map/india-states.js', './data/map/india-districts.js',
  './data/index.json', './data/manifest.json', './data/coverage.json',
  './data/changelog.json', './data/desc-i18n.json', './data/desc-i18n.json?v=20',
  './data/search-index.json', './data/search-index.json?v=23'
];

/* Lookup set for shell URLs (normalised against the SW scope). */
var SHELL_URLS = Object.create(null);
APP_SHELL.forEach(function (path) { SHELL_URLS[new URL(path, SCOPE).href] = true; });

/* These data files are part of the shell; every other data/<slug>.json
   is a state dataset and uses stale-while-revalidate. */
var SHELL_DATA = { 'index.json': true, 'manifest.json': true, 'coverage.json': true, 'changelog.json': true, 'desc-i18n.json': true, 'search-index.json': true };

/* Cross-origin GETs that are safe to store in the runtime cache. */
var CROSS_ORIGINS = [
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'commons.wikimedia.org',
  'unpkg.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'basemaps.cartocdn.com',
  'cdn.jsdelivr.net'
];

/* ---------------------------------------------------------- helpers */

function fetchWithTimeout(request) {
  return new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { reject(new Error('offline / timeout')); }, TIMEOUT_MS);
    fetch(request).then(function (res) {
      clearTimeout(timer);
      resolve(res);
    }, function (err) {
      clearTimeout(timer);
      reject(err);
    });
  });
}

/* Empty, harmless responses so a missing CDN asset never breaks the page. */
function offlineFallback(request) {
  var dest = String(request.destination || '').toLowerCase();
  if (dest === 'image') {
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
      { headers: { 'Content-Type': 'image/svg+xml' } });
  }
  if (dest === 'style') {
    return new Response('/* offline */', { headers: { 'Content-Type': 'text/css' } });
  }
  if (dest === 'script') {
    return new Response('/* offline */', { headers: { 'Content-Type': 'application/javascript' } });
  }
  if (dest === 'font') {
    return new Response('', { headers: { 'Content-Type': 'font/woff2' } });
  }
  return new Response('', { status: 204 });
}

/* ---------------------------------------------------------- strategies */

async function cacheFirst(request, cacheName) {
  var cache = await caches.open(cacheName);
  var hit = await cache.match(request);
  if (hit) return hit;
  try {
    var res = await fetchWithTimeout(request);
    if (res && (res.ok || res.type === 'opaque')) await cache.put(request, res.clone());
    return res;
  } catch (e) {
    return offlineFallback(request);
  }
}

/* Network first for pages; fall back to the cached page, then to index.html. */
async function navigationFirst(request) {
  var cache = await caches.open(STATIC_CACHE);
  try {
    var res = await fetchWithTimeout(request);
    if (res && res.ok) await cache.put(request, res.clone());
    return res;
  } catch (e) {
    var hit = await cache.match(request);
    if (hit) return hit;
    var home = await cache.match(INDEX_URL);
    if (home) return home;
    return new Response('<!doctype html><h1>Offline</h1>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

/* State JSON: serve cached copy instantly, refresh it in the background. */
async function staleWhileRevalidate(request, event) {
  var cache = await caches.open(STATIC_CACHE);
  var hit = await cache.match(request);
  var network = fetchWithTimeout(request).then(async function (res) {
    if (res && res.ok) await cache.put(request, res.clone());
    return res;
  }).catch(function () { return null; });

  if (hit) {
    event.waitUntil(network);
    return hit;
  }
  var fresh = await network;
  if (fresh) return fresh;
  /* Never visited this state while offline â€” keep the page renderable. */
  return new Response(JSON.stringify({ places: [] }),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

async function crossOriginCacheFirst(request) {
  var cache = await caches.open(RUNTIME_CACHE);
  var hit = await cache.match(request);
  if (hit) return hit;
  try {
    var res = await fetchWithTimeout(request);
    if (res && (res.ok || res.type === 'opaque')) await cache.put(request, res.clone());
    return res;
  } catch (e) {
    return offlineFallback(request);
  }
}

/* ---------------------------------------------------------- lifecycle */

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(function (cache) {
        return Promise.all(APP_SHELL.map(function (path) {
          /* One missing optional file must not fail the whole install. */
          return cache.add(new URL(path, SCOPE).href).catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) {
          return key.indexOf('bd-') === 0 && key !== STATIC_CACHE && key !== RUNTIME_CACHE;
        }).map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------------------------------------------------------- routing */

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(navigationFirst(req));
    return;
  }

  if (url.origin !== self.location.origin) {
    if (CROSS_ORIGINS.indexOf(url.hostname) !== -1) {
      event.respondWith(crossOriginCacheFirst(req));
    }
    return;
  }

  if (url.pathname.indexOf(SCOPE.pathname) !== 0) return;
  var rel = url.pathname.slice(SCOPE.pathname.length);
  if (rel === 'sw.js') return;

  /* App shell + metadata bhi background me refresh â€” Cloudflare par naya deploy
     aate hi CSS/JS/data agle load se updated dikhte hain (SW version badalne ki zarurat nahi). */
  if (SHELL_URLS[req.url] || SHELL_URLS[new URL(rel, SCOPE).href]) {
    event.respondWith(staleWhileRevalidate(req, event));
    return;
  }

  var match = /^data\/(?:cards\/)?([a-z0-9-]+)\.json$/.exec(rel);
  if (match) {
    event.respondWith(staleWhileRevalidate(req, event));
    return;
  }

  event.respondWith(cacheFirst(req, STATIC_CACHE));
});









