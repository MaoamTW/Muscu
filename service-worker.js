/**
 * service-worker.js — Cache l'intégralité de l'app shell pour permettre
 * un fonctionnement complet hors ligne après la première visite.
 *
 * Stratégie : cache d'abord, réseau sinon. Le cache est rempli en une fois à
 * l'installation, pour ne jamais mélanger deux versions de l'app.
 * IMPORTANT : incrémenter CACHE_NAME à chaque mise en ligne, sinon les
 * téléphones gardent l'ancienne version.
 */

const CACHE_NAME = "forge-cache-v46";
const DRAWINGS_CACHE = "forge-dessins-v1";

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
  "./js/components/haptics.js",
  "./js/components/tapFeedback.js",
  "./js/components/barChart.js",
  "./js/engine/programGenerator.js",
  "./js/engine/progressionEngine.js",
  "./js/engine/statsEngine.js",
  "./js/engine/substitutionEngine.js",
  "./js/engine/durationAdapter.js",
  "./js/engine/warmupGenerator.js",
  "./js/engine/activeSession.js",
  "./js/engine/nextDay.js",
  "./js/engine/weekPlan.js",
  "./js/engine/progressEngine.js",
  "./js/data/muscles.js",
  "./js/components/ui.js",
  "./js/components/stretch.js",
  "./js/components/screenFix.js",
  "./js/components/swipe.js",
  "./js/components/drawing.js",
  "./js/data/drawings.js",
  "./js/data/exerciseTips.js",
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
  "./js/pages/ready.js",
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
  "./images/programme.webp",
  "./images/profil.webp",
  "./images/muscles.webp",
  "./images/objectif.webp",
  "./images/zones/full-body.webp",
  "./images/zones/haut-du-corps.webp",
  "./images/zones/bas-du-corps.webp",
  "./images/zones/push.webp",
  "./images/zones/pull.webp",
  "./images/zones/legs.webp",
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

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_DRAWINGS" || !Array.isArray(event.data.ids)) return;
  const ids = [...new Set(event.data.ids.filter((id) => /^[a-z0-9-]+$/.test(id)))];
  event.waitUntil((async () => {
    const cache = await caches.open(DRAWINGS_CACHE);
    for (let index = 0; index < ids.length; index += 4) {
      await Promise.all(ids.slice(index, index + 4).map(async (id) => {
        const request = new Request(`./images/exercices/${id}.webp`);
        if (await cache.match(request)) return;
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(request, response);
        } catch { /* Le dessin sera retenté à la prochaine visite. */ }
      }));
    }
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const drawingRequest = /\/images\/exercices\/[a-z0-9-]+\.webp$/.test(new URL(event.request.url).pathname);
      if (drawingRequest) {
        const drawingCache = await caches.open(DRAWINGS_CACHE);
        const savedDrawing = await drawingCache.match(event.request);
        if (savedDrawing) return savedDrawing;
        try {
          const response = await fetch(event.request);
          if (response.ok) await drawingCache.put(event.request, response.clone());
          return response;
        } catch { return Response.error(); }
      }
      try { return await fetch(event.request); }
      catch { return event.request.mode === "navigate" ? cache.match("./index.html") : Response.error(); }
    })()
  );
});
