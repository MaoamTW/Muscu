/**
 * swipe.js — Glisser d'une page à l'autre, en suivant le doigt.
 * -----------------------------------------------------------------------
 * Page avec un bouton retour : glisser vers la droite en sort. Onglets du bas :
 * glisser à gauche ou à droite passe au voisin. La page d'à côté est préparée
 * dès que le geste commence, puis suit le doigt. Un appui sur un onglet ou un
 * bouton retour joue le même glissement.
 */
import { preparePage, showPrepared } from "../router.js";

const TABS = ["home", "program", "body", "stats", "profile"];
const LOCK_PX = 10; // avant ça, on ne sait pas encore si le doigt défile ou glisse
const LEAVE_RATIO = 0.25; // au-delà d'un quart d'écran, on change de page
const FLICK_SPEED = 0.45; // px par ms : un geste vif suffit, même court
const FLICK_MIN_PX = 30;
const RESISTANCE = 0.22; // rien de ce côté : la page résiste
const SLIDE_MS = 280;
export const EDGE_PX = 40; // bord gauche, réservé au retour quand la page a son propre glissement

let buildHeader = () => null;
let gesture = null;
let busy = false;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const app = () => document.querySelector(".app");

/** Destination d'un glissement. side : -1 = page de gauche (doigt vers la droite), 1 = page de droite. */
function targetFor(side) {
  const back = document.querySelector("#app-header:not([hidden]) .back, #view .back");
  if (back) return side === -1 ? back.getAttribute("href") : null;
  if (document.getElementById("tabbar").hidden) return null;
  const index = TABS.indexOf(document.querySelector(".tab.is-active")?.dataset.tab);
  const next = index === -1 ? null : TABS[index + side];
  return next ? `#/${next}` : null;
}

/* ---------- Les deux pages côte à côte ---------- */

/** Prépare la page voisine, hors de l'écran. */
async function openLayer(hash, side) {
  const view = await preparePage(hash);
  const layer = document.createElement("div");
  layer.className = "page-layer";
  layer.style.transform = `translateX(${side * 100}%)`;
  const header = buildHeader(hash);
  if (header) layer.append(header);
  layer.append(view);
  document.body.append(layer);
  return { layer, view, side };
}

function startSliding() {
  document.documentElement.style.setProperty("--scrolled", `${window.scrollY}px`); // garde les photos fixes à leur place
  document.body.classList.add("is-swiping");
}

/** Place les deux pages : dx en pixels, positif vers la droite. */
function place(dx, open) {
  app().style.transform = `translateX(${dx}px)`;
  if (open) open.layer.style.transform = `translateX(calc(${open.side * 100}% + ${dx}px))`;
}

/** Termine le mouvement jusqu'à dx. */
function settle(dx, open) {
  const moving = [app(), open?.layer].filter(Boolean);
  const duration = calm() ? 0 : SLIDE_MS;
  moving.forEach((el) => (el.style.transition = `transform ${duration}ms cubic-bezier(.22, .8, .3, 1)`));
  app().getBoundingClientRect(); // part bien de la position actuelle
  place(dx, open);
  return new Promise((resolve) => setTimeout(resolve, duration));
}

function reset(open) {
  open?.layer.remove();
  app().style.transition = "";
  app().style.transform = "";
  document.body.classList.remove("is-swiping");
  busy = false;
}

/** Va jusqu'au bout : la page préparée devient la page courante. */
async function leave(hash, open) {
  const tab = document.querySelector(`.tab[href="${hash}"]`);
  if (tab) document.querySelectorAll(".tab").forEach((el) => el.classList.toggle("is-active", el === tab)); // s'allume tout de suite
  await settle(-open.side * app().offsetWidth, open);
  showPrepared(hash, open.view, () => reset(open));
}

/** Glissement complet, sans doigt (appui sur un onglet ou un retour). */
async function slideTo(hash, side) {
  busy = true;
  try {
    const open = await openLayer(hash, side);
    startSliding();
    await leave(hash, open);
  } catch (error) {
    console.error(error);
    reset();
    window.location.hash = hash;
  }
}

/* ---------- Le doigt ---------- */

function onStart(event) {
  gesture = null;
  if (busy || event.touches.length !== 1 || document.querySelector("dialog[open]")) return;
  const { target } = event;
  if (target.closest("input, textarea, select, .tabbar, .session-bar")) return;
  const { clientX, clientY } = event.touches[0];
  if (target.closest("#body-map") && clientX > EDGE_PX) return; // là, glisser tourne le personnage
  gesture = { x: clientX, y: clientY, dx: 0, locked: false, samples: [] };
}

function onMove(event) {
  if (!gesture) return;
  const { clientX, clientY } = event.touches[0];
  const dx = clientX - gesture.x;
  const dy = clientY - gesture.y;

  if (!gesture.locked) {
    if (Math.abs(dy) > LOCK_PX && Math.abs(dy) >= Math.abs(dx)) return void (gesture = null); // défilement normal
    if (Math.abs(dx) < LOCK_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    if (!targetFor(-1) && !targetFor(1)) return void (gesture = null);
    gesture.locked = true;
    gesture.x = clientX; // repart de zéro : pas de saut au moment où la page accroche
    busy = true;
    startSliding();
    return event.preventDefault();
  }

  event.preventDefault();
  gesture.samples = [...gesture.samples.filter((s) => event.timeStamp - s.t < 100), { x: clientX, t: event.timeStamp }];
  follow(gesture, dx);
}

function follow(current, dx) {
  const side = dx > 0 ? -1 : 1;
  if (dx && current.side !== side) {
    // Le doigt est passé de l'autre côté : on change de page voisine.
    current.open?.layer.remove();
    current.open = null;
    current.side = side;
    current.hash = targetFor(side);
    current.ready = current.hash
      ? openLayer(current.hash, side)
          .then((open) => {
            if (current.side !== side || current.over) return open.layer.remove();
            current.open = open;
            place(current.dx, open);
          })
          .catch((error) => console.error(error))
      : null;
  }
  current.dx = current.hash ? dx : dx * RESISTANCE;
  place(current.dx, current.open);
}

async function onEnd(event) {
  const current = gesture;
  gesture = null;
  if (!current?.locked) return;
  await current.ready;
  current.over = true;

  const first = current.samples[0];
  const last = current.samples.at(-1);
  const speed = first && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
  const far = Math.abs(current.dx) > app().offsetWidth * LEAVE_RATIO;
  const flick = Math.abs(current.dx) > FLICK_MIN_PX && Math.abs(speed) > FLICK_SPEED;
  const sameWay = Math.sign(speed) === Math.sign(current.dx);
  const goes = event.type !== "touchcancel" && current.open && (flick ? sameWay : far);

  if (goes) return leave(current.hash, current.open);
  await settle(0, current.open);
  reset(current.open);
}

/* ---------- Les appuis ---------- */

function onClick(event) {
  const link = event.target.closest(".tab, .back");
  if (!link || event.metaKey || event.ctrlKey || calm()) return;
  const hash = link.getAttribute("href");
  if (busy) return event.preventDefault();
  if (hash === window.location.hash) return;
  let side = -1; // un retour vient de la gauche
  if (link.matches(".tab")) {
    const from = TABS.indexOf(document.querySelector(".tab.is-active")?.dataset.tab);
    side = TABS.indexOf(link.dataset.tab) > from ? 1 : -1;
  }
  event.preventDefault();
  slideTo(hash, side);
}

export function initSwipe({ header }) {
  buildHeader = header;
  document.addEventListener("touchstart", onStart, { passive: true });
  document.addEventListener("touchmove", onMove, { passive: false });
  document.addEventListener("touchend", onEnd);
  document.addEventListener("touchcancel", onEnd);
  document.addEventListener("click", onClick);
}
