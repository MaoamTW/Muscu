/**
 * swipe.js — Glisser d'une page à l'autre, en suivant le doigt.
 * -----------------------------------------------------------------------
 * Page avec un bouton retour : glisser vers la droite en sort. Onglets du bas :
 * glisser à gauche ou à droite passe au voisin. La page d'à côté est préparée
 * dès que le geste commence, puis suit le doigt. Un appui sur un onglet ou un
 * bouton retour joue le même glissement.
 */
import { preparePage, showPrepared } from "../router.js";
import { vibrate } from "./haptics.js";

const TABS = ["home", "program", "body", "stats", "profile"];
const LOCK_PX = 10; // avant ça, on ne sait pas encore si le doigt défile ou glisse
const LEAVE_RATIO = 0.25; // au-delà d'un quart d'écran, on change de page
const FLICK_SPEED = 0.35; // px par ms : un geste vif suffit, même court
const FLICK_MIN_PX = 30;
const SHORT_MS = 300;
const RESISTANCE = 0.22; // rien de ce côté : la page résiste
const TAB_MS = 440; // d'un onglet à l'autre
const BACK_MS = 390; // sortir d'une page
const MIN_MS = 210;
const DEPTH = 0.14; // la page qui part rétrécit, celle qui arrive grandit
const FADE = 0.55;
const GAP_PX = 28; // espace entre les deux pages
export const EDGE_PX = 40; // bord gauche, réservé au retour quand la page a son propre glissement

let buildHeader = () => null;
let gesture = null;
let busy = false;
let slide = { from: -1, to: -1, depth: false }; // mouvement en cours
let queued = null; // appui fait pendant un mouvement : joué juste après

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const app = () => document.querySelector(".app");
/** Montagne affichée derrière la page courante (cachée si la page a sa propre photo). */
const backdrop = () => document.querySelector("body > .app-backdrop");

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
  layer.style.transform = `translateX(${side * 110}%)`;
  const header = buildHeader(hash);
  if (!view.classList.contains("is-hero")) layer.append(copyBackdrop(header));
  if (header) layer.append(header);
  layer.append(view);
  document.body.append(layer);
  return { layer, view, side };
}

/** Chaque page glisse avec son propre fond : rien ne reste derrière, rien ne change à l'arrivée. */
function copyBackdrop(header) {
  const copy = backdrop().cloneNode(true);
  copy.removeAttribute("style"); // l'original est peut-être en train de glisser
  copy.classList.toggle("is-root", Boolean(header?.classList.contains("is-root")));
  return copy;
}

/** Rang de l'onglet d'une adresse, ou -1. */
const tabIndex = (hash) => TABS.findIndex((tab) => hash === `#/${tab}`);

/** Prépare le mouvement. betweenTabs : les pages prennent de la profondeur et la barre du bas suit. */
function startSliding(hash) {
  const root = document.documentElement.style;
  root.setProperty("--scrolled", `${window.scrollY}px`); // garde les photos fixes à leur place
  app().style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2}px`;
  backdrop().style.transformOrigin = `50% ${window.innerHeight / 2}px`;
  document.body.classList.add("is-swiping");
  slide = { from: TABS.indexOf(document.querySelector(".tab.is-active")?.dataset.tab), to: -1 };
  aim(hash);
}

/** Change de destination : seul un passage d'onglet à onglet anime la barre du bas. */
function aim(hash) {
  const fromRoot = !document.querySelector("#app-header:not([hidden]) .back, #view .back");
  const to = hash && !document.getElementById("tabbar").hidden ? tabIndex(hash) : -1;
  slide.to = to !== slide.from ? to : -1;
  slide.depth = fromRoot && slide.to !== -1;
}

/** Place les deux pages : dx en pixels, positif vers la droite. */
function place(dx, open) {
  const width = app().offsetWidth;
  const progress = Math.min(1, Math.abs(dx) / width);
  const depth = slide.depth ? DEPTH : 0;
  const gap = slide.depth ? GAP_PX : 0;
  for (const { style } of [app(), backdrop()]) {
    style.transform = `translateX(${dx * (1 + gap / width)}px) scale(${1 - depth * progress})`;
    style.opacity = slide.depth ? String(1 - FADE * progress) : "";
  }
  if (open) {
    const coming = open.layer.style;
    coming.transform = `translateX(${open.side * (width + gap) + dx * (1 + gap / width)}px) scale(${1 - depth * (1 - progress)})`;
    coming.opacity = slide.depth ? String(1 - FADE * (1 - progress)) : "";
  }
  paintTabs(open ? progress : 0);
  slide.dx = dx;
}

/** Barre du bas : la pastille glisse et l'or passe d'un onglet à l'autre, au rythme de la page. */
function paintTabs(progress) {
  if (slide.to === -1 || slide.from === -1) return;
  const tabs = [...document.querySelectorAll(".tab")];
  document.getElementById("tabbar").style.setProperty("--tab", slide.from + (slide.to - slide.from) * progress);
  const css = getComputedStyle(document.documentElement);
  const gold = rgb(css.getPropertyValue("--wood"));
  const grey = rgb(css.getPropertyValue("--text-2"));
  const blend = (part) => `rgb(${gold.map((value, i) => Math.round(grey[i] + (value - grey[i]) * part))})`;
  tabs.forEach((tab, i) => {
    tab.style.color = i === slide.from ? blend(1 - progress) : i === slide.to ? blend(progress) : "";
    tab.classList.toggle("is-active", i === (progress > 0.5 ? slide.to : slide.from));
  });
}

const rgb = (hex) => hex.trim().match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16));

/** Anime de la position actuelle jusqu'à dx : départ franc, arrivée très douce. */
function settle(dx, open, fullMs) {
  const start = slide.dx ?? 0;
  const curve = start ? easeOut : ease;
  const share = Math.abs(dx - start) / app().offsetWidth;
  const duration = calm() ? 0 : Math.max(MIN_MS, fullMs * Math.sqrt(share));
  return new Promise((resolve) => {
    let begin = null;
    const frame = (now) => {
      begin ??= now;
      const t = duration ? Math.min(1, (now - begin) / duration) : 1;
      place(start + (dx - start) * curve(t), open);
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** Après un doigt, la page est déjà lancée : pas de nouveau départ arrêté. */
const easeOut = (t) => 1 - (1 - t) ** 3;

function reset(open) {
  open?.layer.remove();
  for (const { style } of [app(), backdrop()]) style.transform = style.opacity = style.transformOrigin = "";
  document.querySelectorAll(".tab").forEach((tab) => (tab.style.color = ""));
  document.body.classList.remove("is-swiping");
  busy = false;
  const link = queued;
  queued = null;
  if (link?.isConnected) requestAnimationFrame(() => link.click());
}

/** Va jusqu'au bout : la page préparée devient la page courante. */
async function leave(hash, open) {
  const arrived = slide.depth ? document.querySelectorAll(".tab")[slide.to] : null;
  await settle(-open.side * app().offsetWidth, open, slide.depth ? TAB_MS : BACK_MS);
  showPrepared(hash, open.view, () => reset(open));
  if (!arrived || calm()) return;
  arrived.classList.add("is-arriving"); // l'icône fait un petit bond
  setTimeout(() => arrived.classList.remove("is-arriving"), 500);
}

/** Glissement complet, sans doigt (appui sur un onglet ou un retour). */
async function slideTo(hash, side) {
  busy = true;
  try {
    const open = await openLayer(hash, side);
    startSliding(hash);
    place(0, open);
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
  if (target.closest("input, textarea, select, .tabbar, .session-bar, .can-scroll-x")) return;
  const { clientX, clientY } = event.touches[0];
  if (target.closest("#body-map") && clientX > EDGE_PX) return; // là, glisser tourne le personnage
  gesture = { x: clientX, y: clientY, startX: clientX, startedAt: event.timeStamp, dx: 0, locked: false, samples: [] };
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
    startSliding(null);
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
    paintTabs(0);
    aim(current.hash);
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
  let speed = first && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
  // Geste bref : sa vitesse moyenne depuis le premier contact compte aussi, au cas où le téléphone aurait saccadé un instant.
  const lasted = last ? last.t - current.startedAt : 0;
  if (lasted > 0 && lasted < SHORT_MS) {
    const average = (last.x - current.startX) / lasted;
    if (Math.abs(average) > Math.abs(speed)) speed = average;
  }
  const far = Math.abs(current.dx) > app().offsetWidth * LEAVE_RATIO;
  const flick = Math.abs(current.dx) > FLICK_MIN_PX && Math.abs(speed) > FLICK_SPEED;
  const sameWay = Math.sign(speed) === Math.sign(current.dx);
  const goes = event.type !== "touchcancel" && current.open && (flick ? sameWay : far);

  if (goes) {
    vibrate("slide");
    return leave(current.hash, current.open);
  }
  await settle(0, current.open, BACK_MS);
  reset(current.open);
}

/* ---------- Les appuis ---------- */

function onClick(event) {
  const link = event.target.closest(".tab, .back");
  if (!link || event.metaKey || event.ctrlKey || calm()) return;
  const hash = link.getAttribute("href");
  if (busy) {
    queued = link;
    return event.preventDefault();
  }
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
  backdrop().querySelector("img").decoding = "sync"; // visible dès qu'elle s'affiche, jamais un instant vide
  document.addEventListener("touchstart", onStart, { passive: true });
  document.addEventListener("touchmove", onMove, { passive: false });
  document.addEventListener("touchend", onEnd);
  document.addEventListener("touchcancel", onEnd);
  document.addEventListener("click", onClick);
}
