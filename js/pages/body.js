/**
 * body.js — Onglet Corps : toucher un muscle, choisir avec ou sans matériel,
 * puis lancer la séance. "#/body" = le corps, "#/body/biceps" = un muscle.
 */
import { getProfile, updateProfile } from "../state.js";
import { navigateTo } from "../router.js";
import { ZONES } from "../data/bodyZones.js";
import { BODY_EXERCISES } from "../data/bodyExercises.js";
import { FAMILIES } from "../data/families.js";
import { EQUIPMENT_LABELS } from "../data/equipment.js";
import { estimateDayDuration } from "../engine/durationAdapter.js";
import { renderBodyCloseUp, renderBodyMap, zoneFamily } from "../components/bodyFigure.js";
import { plural, renderExerciseLinks } from "../components/ui.js";
import { showToast } from "../components/toast.js";
import { escapeHtml, formatMinutes } from "../units.js";
import { hasActiveSession, startSession } from "./sessionActive.js";

const DEFAULT_SELECTION = 4;
const FULL_SESSION = { minutes: null };

let view = "face"; // gardé en mémoire : on retrouve la même vue en revenant d'un muscle
let mode = "gear"; // "gear" (avec matériel) | "body" (poids du corps)

export const zoneTitle = (id) => ZONES[id]?.label;

export async function render(container, zoneId) {
  const profile = await getProfile();
  const model = profile.bodyModel === "female" ? "female" : "male";
  if (zoneId && ZONES[zoneId]) renderZone(container, profile, model, zoneId);
  else renderMap(container, model);
}

/** Bouton à deux positions. */
function toggle(name, label, options, current) {
  return `
    <div class="segments" role="group" aria-label="${label}">
      ${options
        .map(([value, text]) => `<button data-${name}="${value}" class="${value === current ? "is-active" : ""}" aria-pressed="${value === current}">${text}</button>`)
        .join("")}
    </div>
  `;
}

function renderMap(container, model) {
  container.innerHTML = `
    <div class="body-stage">
      <img class="body-backdrop" src="images/salle.webp" alt="" />
      <h1>Corps</h1>
      <p>Touche le muscle que tu veux travailler.</p>
      <div class="body-controls">
        ${toggle("model", "Personne", [["male", "Homme"], ["female", "Femme"]], model)}
        ${toggle("view", "Côté", [["face", "Face"], ["dos", "Dos"]], view)}
      </div>
      <div id="body-map">${renderBodyMap(model, view)}</div>
    </div>
    <div class="family-grid">
      ${Object.entries(FAMILIES)
        .map(([family, { label }]) => [family, label, Object.entries(ZONES).filter(([id]) => zoneFamily(id) === family)])
        .filter(([, , zones]) => zones.length)
        .map(
          ([family, label, zones]) => `
        <section class="block fam fam-${family}">
          <h2 class="fam-title">${label}</h2>
          <div class="chips">${zones.map(([id, zone]) => `<a class="chip" href="#/body/${id}">${zone.label}</a>`).join("")}</div>
        </section>`
        )
        .join("")}
    </div>
  `;

  const redraw = () => {
    container.querySelector("#body-map").innerHTML = renderBodyMap(model, view);
    container.querySelectorAll("[data-model], [data-view]").forEach((btn) => {
      const active = btn.dataset.model === model || btn.dataset.view === view;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };
  container.querySelectorAll("[data-model]").forEach((btn) =>
    btn.addEventListener("click", () => {
      model = btn.dataset.model;
      redraw();
      updateProfile({ bodyModel: model });
    })
  );
  container.querySelectorAll("[data-view]").forEach((btn) =>
    btn.addEventListener("click", () => {
      view = btn.dataset.view;
      redraw();
    })
  );
}

function valueLabel(ex) {
  if (ex.holdSeconds) return `${ex.sets} × ${ex.holdSeconds} s`;
  return `${ex.sets} × ${ex.reps.match(/^[\d-]+/)?.[0].replace("-", "\u2011") ?? ex.reps}`;
}

/** "12 par jambe" -> "par jambe" (précision affichée sous le nom). */
const perSide = (ex) => ex.reps?.match(/par .+$/)?.[0] ?? "";

function renderZone(container, profile, model, zoneId) {
  const { label } = ZONES[zoneId];
  let selected = new Set();

  container.innerHTML = `
    <div class="closeup-frame">
      <img class="body-backdrop" src="images/salle.webp" alt="" />
      ${renderBodyCloseUp(model, zoneId)}
    </div>
    ${toggle("mode", "Matériel", [["gear", "Avec matériel"], ["body", "Poids du corps"]], mode)}
    <p class="muted section" id="mode-hint"></p>
    <ul class="choices fam-${zoneFamily(zoneId)}" id="exercise-choice"></ul>
    <div class="sticky-action is-above-tabs"><button class="btn btn-primary" id="start-zone"></button></div>
  `;

  const list = container.querySelector("#exercise-choice");
  const start = container.querySelector("#start-zone");
  const exercises = () => BODY_EXERCISES[zoneId][mode];

  const refreshStart = () => {
    if (hasActiveSession()) {
      start.textContent = "Reprendre la séance en cours";
      start.disabled = false;
      return;
    }
    const chosen = exercises().filter((_, i) => selected.has(i));
    start.disabled = chosen.length === 0;
    start.textContent = chosen.length
      ? `Commencer : ${plural(chosen.length, "exercice")}, ${formatMinutes(estimateDayDuration({ exercises: chosen }) / 60)}`
      : "Choisis au moins un exercice";
  };

  const showMode = () => {
    selected = new Set(exercises().slice(0, DEFAULT_SELECTION).map((_, i) => i));
    container.querySelector("#mode-hint").textContent =
      mode === "gear"
        ? "Pas d'haltères ? Deux bouteilles d'eau ou un sac à dos rempli dépannent bien."
        : "Aucun matériel de sport : juste toi, le sol, un mur ou une chaise.";
    list.innerHTML = exercises()
      .map(
        (ex, i) => `
        <li class="choice-item ${selected.has(i) ? "is-chosen" : ""}">
          <button class="row choice-row" role="checkbox" aria-checked="${selected.has(i)}" data-exercise="${i}">
            <span class="check-mark"><span class="icon icon-check"></span></span>
            <span class="row-main">
              <span class="row-title">${escapeHtml(ex.name)}</span>
              ${mode === "gear" ? `<span class="row-sub">${EQUIPMENT_LABELS[ex.equipment]}</span>` : ""}
            </span>
            <span class="row-value">${escapeHtml(valueLabel(ex))}${perSide(ex) ? `<small>${escapeHtml(perSide(ex))}</small>` : ""}</span>
          </button>
          ${renderExerciseLinks(ex.name, label)}
          <p class="muted small">${escapeHtml(ex.tip)}</p>
        </li>`
      )
      .join("");
    refreshStart();
  };

  container.querySelectorAll("[data-mode]").forEach((btn) =>
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      container.querySelectorAll("[data-mode]").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      showMode();
    })
  );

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
    start.disabled = true; // protège du double appui
    const day = {
      name: mode === "gear" ? label : `${label}, poids du corps`,
      exercises: exercises()
        .filter((_, i) => selected.has(i))
        .map(({ tip, equipment, ...ex }) => ({ ...ex, note: tip })),
    };
    try {
      await startSession(profile, { objectiveId: `zone-${zoneId}`, objectiveLabel: label }, day, FULL_SESSION);
      navigateTo("session");
    } catch (err) {
      console.error(err);
      refreshStart();
      showToast("Impossible de démarrer la séance. Réessaie.");
    }
  });

  showMode();
}
