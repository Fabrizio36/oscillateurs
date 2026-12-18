// sw.js — service worker cache-first (A3 / D11 : l'app est 100 % utilisable hors ligne).
//
// Règle de version : tout changement d'asset (ajout/modification de fichier)
// → incrémenter CACHE (v2, v3, …) au prochain déploiement.

const CACHE = 'oscillateurs-v11';

// TOUT l'app à ce stade du projet (T1 → T11). Chaque tâche ultérieure ajoute
// ses nouveaux assets ici et incrémente CACHE.
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/app.js',
  './js/physics.js',
  './js/i18n.js',
  './js/render.js',
  './js/energy.js',
  './js/readout.js',
  './js/table.js',
  './js/controls.js',
  './js/exercises.js',
  './manifest.webmanifest',
  './sw.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Navigation : ./index.html depuis le cache, sinon réseau (repli cache si le réseau échoue).
  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(
        (hit) =>
          hit ||
          fetch(event.request).then((res) => {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE).then((c) => c.put('./index.html', copy)));
            return res;
          })
      )
    );
    return;
  }

  // Tout le reste : cache d'abord, sinon réseau (et mise en cache de la réponse).
  event.respondWith(
    caches.match(event.request).then(
      (hit) =>
        hit ||
        fetch(event.request).then((res) => {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE).then((c) => c.put(event.request, copy)));
          return res;
        })
    )
  );
});
