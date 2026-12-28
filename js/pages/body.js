/** Onglet Corps : choix du modèle, carte musculaire et exercices. */
import { vibrate } from "../components/haptics.js";
import { getProfile, updateProfile } from "../state.js";
import { navigateTo } from "../router.js";
import { ZONES } from "../data/bodyZones.js";
import { BODY_EXERCISES } from "../data/bodyExercises.js";
import { renderBodyCloseUp, renderBodyMap, zoneFamily } from "../components/bodyFigure.js";
import { renderDrawingFrame } from "../components/drawing.js";
import { setPlan } from "./ready.js";
import { EDGE_PX } from "../components/swipe.js";

let view = "face";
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
      </div>`;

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
    if (startX <= EDGE_PX) return; // bord gauche : glisser fait revenir en arrière
    if (Math.abs(delta) < 45 || Math.abs(delta) < Math.abs(vertical)) return;
    suppressZoneClick = true;
    window.setTimeout(() => { suppressZoneClick = false; }, 300);
    view = delta < 0 ? "dos" : "face";
    vibrate("slide");
    redraw();
  }, { passive: true });
  map.addEventListener("click", (event) => {
    if (!suppressZoneClick || !event.target.closest("a.zone")) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

function renderZone(container, profile, model, zoneId) {
  const label = ZONES[zoneId].label;
  const back = document.querySelector("#app-header .back");
  if (back) back.href = `#/body/${model}`;
  const examples = BODY_EXERCISES[zoneId];
  container.innerHTML = `
    <div class="closeup-frame">${renderBodyCloseUp(model, zoneId)}</div>
    <section class="zone-choice"><h2>Comment veux-tu t'entraîner ?</h2>
      <div class="mode-cards">
        ${[["gear", "Avec matériel"], ["body", "Poids du corps"]].map(([key, title]) => {
          const first = examples[key][0];
          return `<button type="button" class="mode-card" data-mode="${key}"><strong>${title}</strong><span class="mode-paper">${renderDrawingFrame(first.name, 0.5)}</span></button>`;
        }).join("")}
      </div>
    </section>`;
  container.querySelectorAll("[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      setPlan({ profile, zoneId, mode: button.dataset.mode });
      navigateTo("ready");
    })
  );
}
