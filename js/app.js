/**
 * app.js — Point d'entrée : routes, en-tête, onglets, service worker.
 * -----------------------------------------------------------------------
 * 5 onglets (Aujourd'hui, Programme, Corps, Progrès, Profil). Les pages secondaires
 * ont un bouton retour ; la séance, l'échauffement et le premier choix
 * d'objectif s'affichent en plein écran, sans onglets.
 */
import { registerRoute, setNotFoundHandler, setOnNavigate, startRouter, renderCurrentRoute, navigateTo, parseHash, setViewClass } from "./router.js";
import { getProfile } from "./state.js";
import { seedDefaultExercisesIfNeeded } from "./seed.js";
import { escapeHtml } from "./units.js";
import { initTapFeedback } from "./components/tapFeedback.js";
import { initStretch } from "./components/stretch.js";
import { fixScreen, initScreenFix } from "./components/screenFix.js";
import { initSwipe } from "./components/swipe.js";

import * as onboardingPage from "./pages/onboarding.js";
import * as bodyPage from "./pages/body.js";
import * as homePage from "./pages/home.js";
import * as programPage from "./pages/program.js";
import * as sessionPage from "./pages/session.js";
import * as readyPage from "./pages/ready.js";
import * as warmupPage from "./pages/warmup.js";
import * as historyPage from "./pages/history.js";
import * as historyDetailPage from "./pages/historyDetail.js";
import * as exercisesPage from "./pages/exercises.js";
import * as statsPage from "./pages/stats.js";
import * as recordsPage from "./pages/records.js";
import * as profilePage from "./pages/profile.js";
import { getActiveSessionInfo, restoreActiveSession } from "./pages/sessionActive.js";
import { DRAWINGS } from "./data/drawings.js";
import "./components/drawing.js";

const BACK_TO = {
  program: { route: "program", label: "Programme" },
  history: { route: "history", label: "Séances" },
  home: { route: "home", label: "Aujourd'hui" },
  body: { route: "body", label: "Corps" },
};

// tab : onglet allumé. header "none" : la page dessine elle-même son haut d'écran.
const ROUTES = {
  home: { page: homePage, tab: "home", header: "none", hero: true },
  program: { page: programPage, tab: "program", header: "none", hero: true },
  exercises: { page: exercisesPage, tab: "program", title: "Exercices", back: BACK_TO.program },
  body: { page: bodyPage, tab: "body", header: "none", hero: true },
  "body-zone": { page: bodyPage, tab: "body", back: BACK_TO.body },
  "body-model": { page: bodyPage, tab: "body", header: "none", hero: true },
  stats: { page: statsPage, tab: "stats", title: "Progrès", rootTitle: true },
  records: { page: recordsPage, tab: "stats", title: "Progrès", rootTitle: true },
  history: { page: historyPage, tab: "stats", title: "Progrès", rootTitle: true },
  "history-detail": { page: historyDetailPage, tab: "stats", title: "Séance", back: BACK_TO.history },
  profile: { page: profilePage, tab: "profile", header: "none", hero: true },
  onboarding: { page: onboardingPage, full: true, header: "none", hero: true },
  session: { page: sessionPage, full: true, header: "none" },
  ready: { page: readyPage, full: true, header: "none" },
  warmup: { page: warmupPage, full: true, title: "Échauffement", back: BACK_TO.home },
};

const isMonth = (param) => /^\d{4}-\d{1,2}$/.test(param);

function resolve(name, param) {
  if (name === "history" && param && !isMonth(param)) return "history-detail";
  if (name === "body" && bodyPage.zoneTitle(param)) return "body-zone";
  if (name === "body" && (param === "male" || param === "female")) return "body-model";
  return ROUTES[name] ? name : "home";
}

/** Description complète d'une page, avec son retour. */
function describe(name, param) {
  const key = resolve(name, param);
  if (key !== "body-zone") return { key, ...ROUTES[key] };
  return { key, ...ROUTES[key], title: bodyPage.zoneTitle(param), back: { route: bodyPage.bodyBackRoute(), label: "Corps" } };
}

function viewClass(name, param) {
  const { full, hero } = describe(name, param);
  return ["view", full && "is-full", hero && "is-hero"].filter(Boolean).join(" ");
}

function fillHeader(header, route) {
  header.hidden = route.header === "none";
  header.className = `topbar${route.rootTitle ? " is-root" : ""}`;
  header.innerHTML = `
    ${route.back ? `<a class="back" href="#/${route.back.route}"><span class="icon icon-chevron"></span>${route.back.label}</a>` : ""}
    <h1>${route.title ?? ""}</h1>
  `;
}

/** En-tête de la page qui arrive en glissant (null si elle dessine le sien). */
function previewHeader(hash) {
  const { name, param } = parseHash(hash);
  const route = describe(name, param);
  if (route.header === "none") return null;
  const header = document.createElement("header");
  fillHeader(header, route);
  return header;
}

function renderChrome(name, param) {
  const route = describe(name, param);
  const { key } = route;
  document.body.classList.toggle("full", Boolean(route.full));
  // Écrans sans photo à eux : la montagne est affichée derrière, fixe.
  document.body.classList.toggle("has-backdrop", !route.hero);
  document.body.classList.toggle("has-root-title", Boolean(route.rootTitle));
  fillHeader(document.getElementById("app-header"), route);

  document.getElementById("tabbar").hidden = Boolean(route.full);
  document.querySelectorAll(".tab").forEach((tab) => {
    const active = tab.dataset.tab === route.tab;
    tab.classList.toggle("is-active", active);
    if (active) tab.parentElement.style.setProperty("--tab", [...tab.parentElement.querySelectorAll(".tab")].indexOf(tab));
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });

  // Inutile pendant la séance, et sur Aujourd'hui et Programme qui la proposent déjà en grand.
  const info = route.full || key === "home" || key === "program" ? null : getActiveSessionInfo();
  const bar = document.getElementById("session-bar");
  bar.hidden = !info;
  document.body.classList.toggle("has-session", Boolean(info));
  if (info) {
    bar.innerHTML = `
      <span class="icon icon-dumbbell"></span>
      <span class="session-bar-text"><strong>${escapeHtml(info.dayName)}</strong><span>Séance en cours, ${info.done} sur ${info.total} exercices</span></span>
      <span class="session-bar-go"><span class="icon icon-play"></span>Reprendre</span>
    `;
  }
}

async function bootstrap() {
  await seedDefaultExercisesIfNeeded();
  restoreActiveSession(); // reprend une séance interrompue, s'il y en a une

  for (const [name, route] of Object.entries(ROUTES)) {
    if (!["history", "history-detail", "body-zone", "body-model"].includes(name)) registerRoute(name, route.page.render);
  }
  registerRoute("history", (view, param) => ROUTES[resolve("history", param)].page.render(view, param));
  registerRoute("body", (view, param) => bodyPage.render(view, param));
  registerRoute("calendar", () => navigateTo("history")); // ancienne adresse
  setNotFoundHandler(homePage.render);

  setOnNavigate((name, param) => {
    if (name !== "home") homePage.cleanup();
    warmupPage.stopWarmup();
    renderChrome(name, param);
    requestAnimationFrame(fixScreen); // la page affichée change la hauteur vue par l'iPhone
  });

  if (window.location.hash.length <= 1) {
    const hasObjective = Boolean((await getProfile()).objective);
    history.replaceState(null, "", hasObjective ? "#/home" : "#/onboarding");
  }
  setViewClass(viewClass);
  initScreenFix();
  startRouter();
  initStretch();
  initTapFeedback();
  initSwipe({ header: previewHeader });

  // Grandes images prêtes d'avance : le premier glissement vers Programme ne saccade pas.
  const warmUp = () => ["images/muscles.webp", "images/programme.webp", "images/profil.webp"].forEach((src) => {
    const image = new Image();
    image.src = src;
    image.decode().catch(() => {});
  });
  (window.requestIdleCallback ?? ((run) => setTimeout(run, 1200)))(warmUp);
  await renderCurrentRoute();

  if ("serviceWorker" in navigator) {
    const registerWorker = () =>
      navigator.serviceWorker.register("service-worker.js").catch((err) => {
        console.warn("Service worker non enregistré :", err);
      });

    // Les dessins des exercices se téléchargent en arrière-plan, pour marcher aussi hors ligne.
    const saveDrawings = () =>
      navigator.serviceWorker.ready.then(({ active }) =>
        active?.postMessage({ type: "CACHE_DRAWINGS", ids: Object.values(DRAWINGS).map(({ id }) => id) })
      );
    saveDrawings();
    navigator.serviceWorker.addEventListener("controllerchange", saveDrawings); // nouvelle version installée
    // La page est souvent déjà chargée à ce stade : "load" ne se déclencherait plus.
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });
  }
}

bootstrap();
