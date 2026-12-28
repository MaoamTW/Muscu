/**
 * router.js — Routeur SPA minimaliste basé sur le hash.
 * -----------------------------------------------------------------------
 * Pas de dépendance externe : on écoute les changements de `location.hash`
 * et on délègue le rendu à la page correspondante. Fonctionne à l'identique
 * en ligne et hors ligne, et reste compatible avec un simple hébergement
 * de fichiers statiques (GitHub Pages, etc.).
 *
 * Format des routes : "#/nom" ou "#/nom/parametre" (ex: "#/history/abc123").
 */

const routes = new Map();
let notFoundHandler = null;
let onNavigate = null;
let renderVersion = 0;
let viewClass = () => "view"; // classes de mise en page de l'élément #view
let prepared = null; // page déjà rendue par un glissement { hash, view, done }

/** Enregistre une page pour un nom de route donné. */
export function registerRoute(name, handler) {
  routes.set(name, handler);
}

/** Définit le gestionnaire appelé si aucune route ne correspond. */
export function setNotFoundHandler(handler) {
  notFoundHandler = handler;
}

/** Définit un callback appelé à chaque navigation (route, param) — utile pour le header/tabbar. */
export function setOnNavigate(callback) {
  onNavigate = callback;
}

/** Donne la fonction qui choisit les classes de #view selon la page. */
export function setViewClass(callback) {
  viewClass = callback;
}

/** Élément #view neuf, prêt à recevoir une page. */
function createView(name, param) {
  const view = document.getElementById("view").cloneNode(false);
  view.className = viewClass(name, param);
  return view;
}

/** Rend une page sans l'afficher (glissement en cours). */
export async function preparePage(hash) {
  const { name, param } = parseHash(hash);
  const view = createView(name, param);
  view.classList.add("is-still"); // pas de fondu : elle arrive en glissant
  await (routes.get(name) || notFoundHandler)(view, param);
  return view;
}

/** Navigue vers une page déjà rendue ; done est appelé une fois l'échange fait. */
export function showPrepared(hash, view, done) {
  prepared = { hash, view, done };
  window.location.hash = hash;
}

export function parseHash(hash = window.location.hash) {
  const raw = hash.replace(/^#\/?/, "");
  const [name, param] = raw.split("/");
  return { name: name || "", param: param ? decodeURIComponent(param) : null };
}

/** Lance le rendu de la route actuelle. */
export async function renderCurrentRoute() {
  const version = ++renderVersion;
  const { name, param } = parseHash();
  const handler = routes.get(name) || notFoundHandler;

  if (typeof onNavigate === "function") {
    onNavigate(name, param);
  }

  const ready = prepared;
  prepared = null;
  if (ready) {
    if (ready.hash === window.location.hash) {
      document.getElementById("view").replaceWith(ready.view);
      window.scrollTo(0, 0);
    }
    ready.done();
    if (ready.hash === window.location.hash) return;
  }

  if (!handler) return;
  const view = document.getElementById("view");
  try {
    // Chaque page est préparée dans un nouvel élément #view, puis échangée : un
    // rendu devenu périmé (navigation rapide) ne peut pas écraser la page courante.
    const next = createView(name, param);
    await handler(next, param);
    if (version !== renderVersion) return;
    document.getElementById("view").replaceWith(next);
    window.scrollTo(0, 0);
  } catch (error) {
    if (version !== renderVersion) return;
    console.error(error);
    view.innerHTML = `<div class="empty-state"><h3>Cette page n'a pas pu s'afficher</h3><button class="btn btn-primary" id="retry-render">Réessayer</button></div>`;
    view.querySelector("#retry-render").addEventListener("click", renderCurrentRoute);
  }
}

/** Change de route par programmation (équivalent à cliquer un lien). */
export function navigateTo(name, param) {
  window.location.hash = param ? `#/${name}/${encodeURIComponent(param)}` : `#/${name}`;
}

/** Démarre le routeur : écoute les changements de hash + rendu initial. */
export function startRouter() {
  window.addEventListener("hashchange", renderCurrentRoute);
}
