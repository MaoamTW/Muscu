/**
 * service-worker.js — Cache l'intégralité de l'app shell pour permettre
 * un fonctionnement complet hors ligne après la première visite.
 *
 * Stratégie : cache d'abord, réseau sinon. Le cache est rempli en une fois à
 * l'installation, pour ne jamais mélanger deux versions de l'app.
 * IMPORTANT : incrémenter CACHE_NAME à chaque mise en ligne, sinon les
 * téléphones gardent l'ancienne version.
 */

const CACHE_NAME = "forge-cache-v26";

const APP_SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.json",

  "./css/tokens.css",
  "./css/base.css",
  "./css/icons.css",
  "./css/components.css",
  "./css/pages.css",

  "./js/app.js",
  "./js/db.js",
  "./js/units.js",
  "./js/router.js",
  "./js/seed.js",
  "./js/state.js",
  "./js/data/objectives.js",
  "./js/data/programTemplates.js",
  "./js/data/exerciseWeightRatios.js",
  "./js/data/equipment.js",
  "./js/components/toast.js",
  "./js/components/sound.js",
  "./js/components/barChart.js",
  "./js/engine/programGenerator.js",
  "./js/engine/progressionEngine.js",
  "./js/engine/statsEngine.js",
  "./js/engine/substitutionEngine.js",
  "./js/engine/durationAdapter.js",
  "./js/engine/warmupGenerator.js",
  "./js/engine/activeSession.js",
  "./js/engine/nextDay.js",
  "./js/components/ui.js",
  "./js/pages/warmup.js",
  "./js/pages/body.js",
  "./js/components/bodyFigure.js",
  "./js/data/bodyZones.js",
  "./js/data/bodyExercises.js",
  "./js/data/families.js",
  "./js/components/restTimer.js",
  "./js/components/wakeLock.js",
  "./js/pages/sessionActive.js",
  "./js/pages/onboarding.js",
  "./js/pages/home.js",
  "./js/pages/program.js",
  "./js/pages/session.js",
  "./js/pages/history.js",
  "./js/pages/historyDetail.js",
  "./js/pages/exercises.js",
  "./js/pages/stats.js",
  "./js/pages/records.js",
  "./js/pages/profile.js",

  "./data/exercices-predefinis.json",
  "./data/regles-programmes.json",

  "./images/salle.webp",
  "./images/disque.webp",
  "./images/corps/male-face.webp",
  "./images/corps/male-dos.webp",
  "./images/corps/female-face.webp",
  "./images/corps/female-dos.webp",

  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/favicon-16.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_FILES.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("forge-cache-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      try { return await fetch(event.request); }
      catch { return event.request.mode === "navigate" ? cache.match("./index.html") : Response.error(); }
    })()
  );
});
