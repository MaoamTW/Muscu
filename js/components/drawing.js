/** Dessins d'exercices : image animée et repères fixes. */
import { DRAWINGS } from "../data/drawings.js";
import { BODY_EXERCISES } from "../data/bodyExercises.js";
import { EXERCISE_TIPS } from "../data/exerciseTips.js";
import { escapeHtml } from "../units.js";

const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let activeDialog = null;
let activeFrame = 0;
let timer = null;
let raf = null;
let priorFocus = null;

/** Bouton qui ouvre le dessin. compact : icône seule. label : texte du bouton. */
export function renderDrawingButton(name, compact = false, label = "Voir la vidéo") {
  if (!DRAWINGS[name]) return "";
  return `<button type="button" class="show-how${compact ? " is-compact" : ""}" data-drawing="${escapeHtml(name)}" aria-label="Voir la vidéo : ${escapeHtml(name)}"><span class="icon icon-play"></span>${compact ? "" : escapeHtml(label)}</button>`;
}

export function renderDrawingFrame(name, position = 0) {
  const drawing = DRAWINGS[name];
  if (!drawing) return "";
  const frame = Math.max(0, Math.min(drawing.n - 1, Math.round(position * (drawing.n - 1))));
  return `<div class="drawing-frame" style="aspect-ratio:${drawing.w}/${drawing.h};--ratio:${(drawing.w / drawing.h).toFixed(3)}"><img src="images/exercices/${drawing.id}.webp" alt="${escapeHtml(name)}" loading="lazy" style="width:${drawing.n * 100}%;transform:translateX(-${frame * 100 / drawing.n}%)" /></div>`;
}

/** Petit dessin en boucle pour l'aperçu. */
/** Dessin qui bouge en boucle (animation CSS). */
export function renderDrawingMotion(name) {
  const drawing = DRAWINGS[name];
  if (!drawing) return "";
  const last = ((drawing.n - 1) * 100) / drawing.n;
  return `
    <span class="drawing-frame" style="aspect-ratio:${drawing.w}/${drawing.h};--ratio:${(drawing.w / drawing.h).toFixed(3)}">
      <img class="is-playing ${drawing.loop ? "is-loop" : ""}" src="images/exercices/${drawing.id}.webp" alt="" style="width:${drawing.n * 100}%;--frames:${drawing.n};--last:-${last}%" />
    </span>`;
}

/** Petite vidéo : un appui l'ouvre en grand. */
export function renderDrawingLoop(name) {
  if (!DRAWINGS[name]) return "";
  return `<button type="button" class="drawing-thumb" data-drawing="${escapeHtml(name)}" aria-label="Voir la vidéo : ${escapeHtml(name)}">${renderDrawingMotion(name)}</button>`;
}

function findTip(name) {
  for (const zone of Object.values(BODY_EXERCISES)) {
    for (const exercises of Object.values(zone)) {
      const found = exercises.find((exercise) => exercise.name === name);
      if (found?.tip) return found.tip;
    }
  }
  return EXERCISE_TIPS[name] || "Garde un mouvement contrôlé et arrête si tu ressens une douleur.";
}

/** Flèche qui suit le trajet du mouvement (rien pour une boucle ou un très petit geste). */
function arrowMarkup({ path, loop, w, h }) {
  const points = path.map(([x, y]) => [x * w, y * h]);
  const first = points[0];
  const last = points[points.length - 1];
  if (loop || Math.hypot(last[0] - first[0], last[1] - first[1]) < 0.06 * w) return "";

  // Direction de la pointe : dernier point assez éloigné de l'arrivée.
  const from = points.findLast(([x, y]) => Math.hypot(last[0] - x, last[1] - y) > 0.04 * w) ?? first;
  const angle = (Math.atan2(last[1] - from[1], last[0] - from[0]) * 180) / Math.PI;
  const line = `M${points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join("L")}`;
  const size = Math.round(w * 0.05);
  const head = `<path d="M${-size} ${-size}L0 0L${-size} ${size}" transform="translate(${last[0]} ${last[1]}) rotate(${angle})" />`;
  return `<svg class="drawing-arrow" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g class="is-halo"><path d="${line}" />${head}</g><g><path d="${line}" />${head}</g></svg>`;
}

function stopPlayback() {
  if (timer !== null) clearTimeout(timer);
  if (raf !== null) cancelAnimationFrame(raf);
  timer = null;
  raf = null;
}

function closeDrawing() {
  if (!activeDialog) return;
  stopPlayback();
  activeDialog.close();
  activeDialog.remove();
  activeDialog = null;
  if (priorFocus?.isConnected) priorFocus.focus();
}

function setFrame(index) {
  activeFrame = index;
  const drawing = DRAWINGS[activeDialog?.dataset.name];
  const image = activeDialog?.querySelector(".drawing-animation img");
  if (drawing && image) image.style.transform = `translateX(-${index * 100 / drawing.n}%)`;
}

function play() {
  if (!activeDialog) return;
  stopPlayback();
  const name = activeDialog.dataset.name;
  const drawing = DRAWINGS[name];
  const button = activeDialog.querySelector("[data-play]");
  button.textContent = "Pause";
  const hold = name.startsWith("Étirement") || Object.values(BODY_EXERCISES).some((zone) => Object.values(zone).some((list) => list.some((exercise) => exercise.name === name && exercise.holdSeconds)));
  let direction = 1;
  let previous = 0;
  const step = (time) => {
    if (!activeDialog || button.textContent !== "Pause") return;
    if (time - previous >= (drawing.loop ? 80 : 90)) {
      previous = time;
      let next = activeFrame + direction;
      if (drawing.loop) next = (activeFrame + 1) % drawing.n;
      else if (next >= drawing.n || next < 0) {
        const delay = hold && activeFrame === drawing.n - 1 ? 2500 : 450;
        direction *= -1;
        timer = setTimeout(() => {
          timer = null;
          if (activeDialog && button.textContent === "Pause") raf = requestAnimationFrame(step);
        }, delay);
        return;
      }
      setFrame(next);
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

export function openDrawing(name) {
  const drawing = DRAWINGS[name];
  if (!drawing) return;
  closeDrawing();
  priorFocus = document.activeElement;
  activeFrame = 0;
  const positions = drawing.loop ? [0, 1 / 3, 2 / 3] : [0, 0.5, 1];
  const captions = drawing.loop ? ["Étape 1", "Étape 2", "Étape 3"] : ["1. Départ", "2. Mouvement", "3. Arrivée"];
  const dialog = document.createElement("dialog");
  dialog.className = "drawing-sheet";
  dialog.dataset.name = name;
  dialog.innerHTML = `
    <button class="drawing-close" type="button" aria-label="Fermer">×</button>
    <h2 tabindex="-1">${escapeHtml(name)}</h2>
    <div class="drawing-animation">${renderDrawingFrame(name)}</div>
    <p class="drawing-error" hidden>Dessin pas encore téléchargé. Réessaie avec du réseau.</p>
    <button class="btn btn-secondary drawing-play" type="button" data-play>Lecture</button>
    <h3>Étape par étape</h3>
    <div class="drawing-steps ${drawing.w > drawing.h * 1.1 ? "is-wide" : ""}">${positions.map((position, index) => `<figure><div class="drawing-step">${renderDrawingFrame(name, position)}${index === 1 ? arrowMarkup(drawing) : ""}</div><figcaption>${captions[index]}</figcaption></figure>`).join("")}</div>
    <section class="drawing-tip"><h3>À retenir</h3><p>${escapeHtml(findTip(name))}</p></section>`;
  document.body.append(dialog);
  activeDialog = dialog;
  dialog.showModal();
  dialog.querySelector(".drawing-close").addEventListener("click", closeDrawing);
  dialog.querySelector("[data-play]").addEventListener("click", (event) => {
    if (event.currentTarget.textContent === "Pause") { stopPlayback(); event.currentTarget.textContent = "Lecture"; }
    else play();
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDrawing(); });
  dialog.addEventListener("close", () => { if (activeDialog === dialog) closeDrawing(); });
  const image = dialog.querySelector(".drawing-animation img");
  image.addEventListener("error", () => { dialog.querySelector(".drawing-error").hidden = false; });
  if (!reduceMotion()) play();
  dialog.querySelector("h2").focus();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-drawing]");
  if (button) openDrawing(button.dataset.drawing);
});
document.addEventListener("visibilitychange", () => {
  const button = activeDialog?.querySelector("[data-play]");
  if (document.hidden && button?.textContent === "Pause") button.click();
});
window.addEventListener("hashchange", closeDrawing);
