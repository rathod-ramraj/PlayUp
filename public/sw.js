'use strict';

var CACHE = 'playup-v10';
var HLS_CACHE = 'playup-hls-segments-v1';
var PRECACHE = ['/', '/matches', '/public/manifest.json', '/public/icon-192.png', '/public/icon-512.png', '/public/icon-192-maskable.png', '/public/icon-512-maskable.png', '/public/apple-touch-icon.png', '/public/favicon.png', '/public/favicon.ico', '/public/robots.txt', '/public/sitemap.xml'];

function isHlsMediaUrl(url) {
  try {
    var p = url.pathname.toLowerCase();
    return (
      /\.(m3u8|ts|m4s|mp4|aac|cmfv|cmfa)(\?|$)/i.test(p) ||
      /\/(playlist|manifest|chunk|segment|frag)/i.test(p)
    );
  } catch (_) {
    return false;
  }
}

/** Network-first: fresher live data; clone into Cache API for rewind/reconnect speed. */
function networkFirstHls(request) {
  return fetch(request)
    .then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(HLS_CACHE).then(function (cache) {
          cache.put(request, copy);
        });
      }
      return res;
    })
    .catch(function () {
      return caches.match(request);
    });
}

/** Shell assets: cache match then network (offline-friendly for app shell). */
function shellFetch(request) {
  return caches.match(request).then(function (cached) {
    var network = fetch(request).then(function (res) {
      if (res.ok) {
        caches.open(CACHE).then(function (c) {
          c.put(request, res.clone());
        });
      }
      return res;
    }).catch(function () {
      return cached;
    });
    return cached || network;
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(function (c) {
        return c.addAll(PRECACHE);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) {
            return k !== CACHE && k !== HLS_CACHE;
          })
          .map(function (k) {
            return caches.delete(k);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

/** Network-first for HTML navigations so deployments show up immediately. */
function networkFirstShell(request) {
  return fetch(request)
    .then(function (res) {
      if (res.ok) {
        caches.open(CACHE).then(function (c) {
          c.put(request, res.clone());
        });
      }
      return res;
    })
    .catch(function () {
      return caches.match(request);
    });
}

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  /* HLS across origins: warm connection + optional cache (CORS/CDN dependent). */
  if (isHlsMediaUrl(url)) {
    e.respondWith(fetch(e.request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  var isNav =
    e.request.mode === 'navigate' ||
    (e.request.headers.get('accept') || '').includes('text/html') ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html');
  e.respondWith(isNav ? networkFirstShell(e.request) : shellFetch(e.request));
});
