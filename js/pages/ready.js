/**
 * ready.js — Aperçu de la séance : les exercices dans l'ordre, puis un seul bouton.
 * La séance à préparer est donnée par la page d'avant (setPlan).
 */
import { navigateTo } from "../router.js";
import { ZONES } from "../data/bodyZones.js";
import { BODY_EXERCISES } from "../data/bodyExercises.js";
import { adaptDayToDuration } from "../engine/durationAdapter.js";
import { renderDrawingLoop } from "../components/drawing.js";
import { plural } from "../components/ui.js";
import { showToast } from "../components/toast.js";
import { describeGoal, escapeHtml, formatMinutes } from "../units.js";
import { hasActiveSession, startSession } from "./sessionActive.js";

const ZONE_EXERCISES = 4; // les 4 premiers exercices d'un muscle forment la séance type
const FULL_SESSION = { minutes: null };
const MODES = [["gear", "Avec matériel"], ["body", "Poids du corps"]];

let plan = null;

/** Séance du programme : { profile, program, day, durationOption }. Muscle : { profile, zoneId, mode }. */
export function setPlan(next) {
  plan = next;
}

/** Programme, jour, durée et page de retour, que la séance vienne d'un muscle ou du programme. */
function resolvePlan() {
  if (!plan.zoneId) return { ...plan, back: "home", backLabel: "Aujourd'hui" };
  const { label } = ZONES[plan.zoneId];
  return {
    program: { objectiveId: `zone-${plan.zoneId}`, objectiveLabel: label },
    day: {
      name: plan.mode === "gear" ? label : `${label}, poids du corps`,
      exercises: BODY_EXERCISES[plan.zoneId][plan.mode]
        .slice(0, ZONE_EXERCISES)
        .map(({ tip, equipment, ...exercise }) => ({ ...exercise, note: tip })),
    },
    durationOption: FULL_SESSION,
    back: `body/${plan.zoneId}`,
    backLabel: label,
  };
}

export async function render(container) {
  if (!plan) {
    navigateTo("home");
    return;
  }
  draw(container);
}

function draw(container) {
  const { program, day, durationOption, back, backLabel } = resolvePlan();
  const { exercises, estimatedSeconds } = adaptDayToDuration(day, durationOption.minutes);
  const active = hasActiveSession();

  container.innerHTML = `
    <div class="ready">
      <a class="back" href="#/${back}"><span class="icon icon-chevron"></span>${escapeHtml(backLabel)}</a>
      <h1>${escapeHtml(plan.zoneId ? ZONES[plan.zoneId].label : day.name)}</h1>
      <p class="muted">${plural(exercises.length, "exercice")}, environ ${formatMinutes(estimatedSeconds / 60)}</p>
      ${plan.zoneId ? `
        <div class="segments" role="group" aria-label="Matériel">
          ${MODES.map(([mode, text]) => `<button data-mode="${mode}" class="${mode === plan.mode ? "is-active" : ""}" aria-pressed="${mode === plan.mode}">${text}</button>`).join("")}
        </div>` : ""}
      <ol class="ready-list">
        ${exercises.map((ex, index) => `
          <li>
            <span class="ready-number">${index + 1}</span>
            <span class="ready-copy"><strong>${escapeHtml(ex.name)}</strong><span>${escapeHtml(describeGoal(ex).summary)}</span></span>
            ${renderDrawingLoop(ex.name)}
          </li>`).join("")}
      </ol>
      <div class="sticky-action">
        <button class="btn btn-primary btn-goal" id="launch-session"><span class="icon icon-play"></span>${active ? "Reprendre la séance en cours" : "Commencer la séance"}</button>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      plan.mode = button.dataset.mode;
      draw(container);
    })
  );

  container.querySelector("#launch-session").addEventListener("click", async (event) => {
    if (hasActiveSession()) return navigateTo("session");
    const button = event.currentTarget;
    button.disabled = true; // protège du double appui
    try {
      await startSession(plan.profile, program, day, durationOption);
      navigateTo("session");
    } catch (error) {
      console.error(error);
      button.disabled = false;
      showToast("Impossible de démarrer la séance. Réessaie.");
    }
  });
}
