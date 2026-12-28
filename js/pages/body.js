/** Onglet Corps : choix du modèle, carte musculaire et exercices. */
import { getProfile, updateProfile } from "../state.js";
import { navigateTo } from "../router.js";
import { ZONES } from "../data/bodyZones.js";
import { BODY_EXERCISES } from "../data/bodyExercises.js";
import { FAMILIES } from "../data/families.js";
import { EQUIPMENT_LABELS } from "../data/equipment.js";
import { estimateDayDuration } from "../engine/durationAdapter.js";
import { renderBodyCloseUp, renderBodyMap, zoneFamily } from "../components/bodyFigure.js";
import { renderDrawingButton, renderDrawingFrame } from "../components/drawing.js";
import { plural } from "../components/ui.js";
import { showToast } from "../components/toast.js";
import { escapeHtml, formatMinutes } from "../units.js";
import { hasActiveSession, startSession } from "./sessionActive.js";

const DEFAULT_SELECTION = 4;
const FULL_SESSION = { minutes: null };
let view = "face";
let mode = "";
let currentModel = "male";

export const zoneTitle = (id) => ZONES[id]?.label;

export async function render(container, zoneId) {
  const profile = await getProfile();
  const model = profile.bodyModel === "female" ? "female" : "male";
  currentModel = model;
  if (zoneId && ZONES[zoneId]) renderZone(container, profile, model, zoneId);
  else if (zoneId === "male" || zoneId === "female") renderMap(container, zoneId);
  else renderChooser(container, profile.bodyModel);
}

export const bodyBackRoute = () => `body/${currentModel}`;

function renderChooser(container, selected) {
  container.innerHTML = `
    <div class="body-chooser body-stage">
      <img class="body-backdrop" src="images/salle.webp" alt="" />
      <h1>Corps</h1><p>Qui veux-tu voir ?</p>
      <div class="model-cards">
        ${[["male", "Homme"], ["female", "Femme"]].map(([model, label]) => `
          <button class="model-card ${selected === model ? "is-last" : ""}" data-model="${model}" aria-pressed="${selected === model}">
            <img src="images/corps/${model}-face.webp" alt="" />
            <strong>${label}</strong>${selected === model ? '<small>Ton dernier choix</small>' : ""}
          </button>`).join("")}
      </div>
    </div>`;
  container.querySelectorAll("[data-model]").forEach((button) => button.addEventListener("click", async () => {
    await updateProfile({ bodyModel: button.dataset.model });
    navigateTo("body", button.dataset.model);
  }));
}

function renderMap(container, model) {
  container.innerHTML = `
    <div class="body-map-scene body-stage">
      <img class="body-backdrop" src="images/salle.webp" alt="" />
      <a class="back body-back" href="#/body"><span class="icon icon-chevron"></span>Homme ou femme</a>
      <div class="body-map-head"><h1>Corps</h1><p>Touche le muscle que tu veux travailler.</p></div>
      <div class="body-map-wrap" id="body-map">${renderBodyMap(model, view)}</div>
      <div class="turn-controls">
        <button class="turn-button" type="button" id="turn-body"><span class="icon icon-rotate"></span>Tourner</button>
        <div class="segments" role="group" aria-label="Côté">
          <button data-view="face" aria-pressed="${view === "face"}">Face</button>
          <button data-view="dos" aria-pressed="${view === "dos"}">Dos</button>
        </div>
      </div>
    </div>
    <div class="family-grid">${Object.entries(FAMILIES).map(([family, { label }]) => [family, label, Object.entries(ZONES).filter(([id]) => zoneFamily(id) === family)]).filter(([, , zones]) => zones.length).map(([family, label, zones]) => `
      <section class="block fam fam-${family}"><h2 class="fam-title">${label}</h2><div class="chips">${zones.map(([id, zone]) => `<a class="chip" href="#/body/${id}">${zone.label}</a>`).join("")}</div></section>`).join("")}</div>`;

  const map = container.querySelector("#body-map");
  const redraw = () => {
    map.classList.add("is-turning");
    window.setTimeout(() => {
      map.innerHTML = renderBodyMap(model, view);
      map.classList.remove("is-turning");
      container.querySelectorAll("[data-view]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 110);
  };
  container.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => { view = button.dataset.view; redraw(); }));
  container.querySelector("#turn-body").addEventListener("click", () => { view = view === "face" ? "dos" : "face"; redraw(); });
  let startX = 0;
  let startY = 0;
  let suppressZoneClick = false;
  map.addEventListener("touchstart", (event) => { startX = event.touches[0].clientX; startY = event.touches[0].clientY; }, { passive: true });
  map.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - startX;
    const vertical = event.changedTouches[0].clientY - startY;
    if (Math.abs(delta) < 45 || Math.abs(delta) < Math.abs(vertical)) return;
    suppressZoneClick = true;
    window.setTimeout(() => { suppressZoneClick = false; }, 300);
    view = delta < 0 ? "dos" : "face";
    redraw();
  }, { passive: true });
  map.addEventListener("click", (event) => {
    if (!suppressZoneClick || !event.target.closest("a.zone")) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

function valueLabel(ex) {
  if (ex.holdSeconds) return `${ex.sets} × ${ex.holdSeconds} s`;
  return `${ex.sets} × ${ex.reps.match(/^[\d-]+/)?.[0].replace("-", "\u2011") ?? ex.reps}`;
}

const perSide = (ex) => ex.reps?.match(/par .+$/)?.[0] ?? "";

function renderZone(container, profile, model, zoneId) {
  const label = ZONES[zoneId].label;
  const back = document.querySelector("#app-header .back");
  if (back) back.href = `#/body/${model}`;
  let selected = new Set();
  mode = "";
  const examples = BODY_EXERCISES[zoneId];
  container.innerHTML = `
    <div class="closeup-frame"><img class="body-backdrop" src="images/salle.webp" alt="" />${renderBodyCloseUp(model, zoneId)}</div>
    <section class="zone-choice"><h2>Comment veux-tu t'entraîner ?</h2>
      <div class="mode-cards">
        ${[["gear", "Avec matériel"], ["body", "Poids du corps"]].map(([key, title]) => {
          const first = examples[key][0];
          return `<div class="mode-card"><button type="button" class="mode-pick" data-mode="${key}" aria-pressed="false"><strong>${title}</strong><span>${plural(examples[key].length, "exercice")}</span><span class="mode-paper">${renderDrawingFrame(first.name, 0.5)}</span></button></div>`;
        }).join("")}
      </div>
    </section>
    <p class="muted section" id="mode-hint" hidden></p>
    <ul class="choices fam-${zoneFamily(zoneId)}" id="exercise-choice" hidden></ul>
    <div class="sticky-action is-above-tabs" id="start-wrap" hidden><button class="btn btn-primary" id="start-zone"></button></div>`;

  const list = container.querySelector("#exercise-choice");
  const start = container.querySelector("#start-zone");
  const hint = container.querySelector("#mode-hint");
  const exercises = () => examples[mode];
  const refreshStart = () => {
    if (hasActiveSession()) { start.textContent = "Reprendre la séance en cours"; start.disabled = false; return; }
    const chosen = exercises().filter((_, index) => selected.has(index));
    start.disabled = chosen.length === 0;
    start.textContent = chosen.length ? `Commencer : ${plural(chosen.length, "exercice")}, ${formatMinutes(estimateDayDuration({ exercises: chosen }) / 60)}` : "Choisis au moins un exercice";
  };
  const showMode = () => {
    selected = new Set(exercises().slice(0, DEFAULT_SELECTION).map((_, index) => index));
    hint.hidden = false;
    hint.textContent = mode === "gear" ? "Pas d'haltères ? Deux bouteilles d'eau ou un sac à dos rempli dépannent bien." : "Aucun matériel de sport : juste toi, le sol, un mur ou une chaise.";
    list.hidden = false;
    container.querySelector("#start-wrap").hidden = false;
    list.innerHTML = exercises().map((ex, index) => `
      <li class="choice-item ${selected.has(index) ? "is-chosen" : ""}">
        <button class="row choice-row" role="checkbox" aria-checked="${selected.has(index)}" data-exercise="${index}">
          <span class="check-mark"><span class="icon icon-check"></span></span><span class="row-main"><span class="row-title">${escapeHtml(ex.name)}</span>${mode === "gear" ? `<span class="row-sub">${EQUIPMENT_LABELS[ex.equipment]}</span>` : ""}</span>
          <span class="row-value">${escapeHtml(valueLabel(ex))}${perSide(ex) ? `<small>${escapeHtml(perSide(ex))}</small>` : ""}</span>
        </button>${renderDrawingButton(ex.name)}<p class="muted small">${escapeHtml(ex.tip)}</p>
      </li>`).join("");
    refreshStart();
    hint.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  };
  container.querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => {
    mode = button.dataset.mode;
    container.querySelectorAll("[data-mode]").forEach((item) => { item.closest(".mode-card").classList.toggle("is-active", item === button); item.setAttribute("aria-pressed", String(item === button)); });
    showMode();
  }));
  list.addEventListener("click", (event) => {
    const row = event.target.closest("[data-exercise]");
    if (!row) return;
    const index = Number(row.dataset.exercise);
    if (!selected.delete(index)) selected.add(index);
    row.setAttribute("aria-checked", String(selected.has(index)));
    row.closest(".choice-item").classList.toggle("is-chosen", selected.has(index));
    refreshStart();
  });
  start.addEventListener("click", async () => {
    if (hasActiveSession()) return navigateTo("session");
    start.disabled = true;
    const day = { name: mode === "gear" ? label : `${label}, poids du corps`, exercises: exercises().filter((_, index) => selected.has(index)).map(({ tip, equipment, ...exercise }) => ({ ...exercise, note: tip })) };
    try { await startSession(profile, { objectiveId: `zone-${zoneId}`, objectiveLabel: label }, day, FULL_SESSION); navigateTo("session"); }
    catch (error) { console.error(error); refreshStart(); showToast("Impossible de démarrer la séance. Réessaie."); }
  });
}
