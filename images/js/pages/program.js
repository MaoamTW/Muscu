/**
 * program.js — Onglet Programme : l'objectif, la semaine, le détail d'une séance
 * et un bouton pour reprendre là où on en est.
 */
import { dbGetAll } from "../db.js";
import { getProfile } from "../state.js";
import { navigateTo } from "../router.js";
import { ensureProgramForObjective } from "../engine/programGenerator.js";
import { recommendedDayIndex } from "../engine/nextDay.js";
import { estimateDayDuration } from "../engine/durationAdapter.js";
import { buildWeek } from "../engine/weekPlan.js";
import { EXERCISE_MUSCLES } from "../data/muscles.js";
import { openDrawing, renderMuscles } from "../components/drawing.js";
import { renderEmpty, plural } from "../components/ui.js";
import { showToast } from "../components/toast.js";
import { describeGoal, escapeHtml, formatMinutes } from "../units.js";
import { getActiveSessionInfo, startSession } from "./sessionActive.js";

const FULL_SESSION = { minutes: null };

/** Remplace les raccourcis des modèles ("/ semaine", "A → B") par une phrase lisible. */
const readable = (text) => String(text ?? "").replace(/ \/ semaine/g, " par semaine").replace(/ → /g, ", ").replace(/ — /g, ", ");

const STATUS = {
  done: { label: "Faite", mark: `<span class="icon icon-check"></span>` },
  current: { label: "En cours", mark: "" },
  todo: { label: "À faire", mark: "" },
};

/* ---------- Illustration du jour ---------- */

const LEGS = ["quadriceps", "ischios", "fessiers", "mollets"];
const PUSH = ["pectoraux", "epaules", "triceps"];
const PULL = ["dos", "trapezes", "lombaires", "biceps"];

/** Anatomie qui correspond aux muscles réellement travaillés par la séance. */
function dayFigure(day) {
  const zones = day.exercises.flatMap((ex) => EXERCISE_MUSCLES[ex.name] ?? []);
  const share = (list) => zones.filter((zone) => list.includes(zone)).length / (zones.length || 1);
  if (share(LEGS) > 0.6) return "bas-du-corps";
  if (share(LEGS) > 0.15) return "full-body";
  if (share(PUSH) > 0.9) return "push";
  if (share(PULL) > 0.8) return "pull";
  return zones.length ? "haut-du-corps" : "full-body";
}

/** "Séance A" quand le programme alterne plusieurs séances, "Séance 1, 2, 3" quand c'est toujours la même. */
const slotName = (program, slot, rank) => `Séance ${program.days.length > 1 ? String.fromCharCode(65 + slot.dayIndex) : rank + 1}`;

/* ---------- Page ---------- */

export async function render(container) {
  const profile = await getProfile();
  if (!profile.objective) {
    container.innerHTML = `<div class="program">${renderHead()}${renderEmpty({ title: "Aucun objectif", text: "Choisis ton objectif pour créer ton programme.", href: "#/onboarding", action: "Choisir un objectif" })}</div>`;
    return;
  }
  const program = await ensureProgramForObjective(profile.objective);
  const sessions = await dbGetAll("sessions");
  const active = getActiveSessionInfo();
  const week = buildWeek(program, sessions, active);
  let selected = week.next === -1 ? week.slots.length - 1 : week.next;

  container.innerHTML = `
    <div class="program">
      ${renderHead()}
      ${renderObjective(program)}
      <section aria-labelledby="week-title">
        <div class="week-head">
          <h2 id="week-title">Ta semaine d'entraînement</h2>
          <p><span class="icon icon-calendar"></span>Semaine ${week.week}<span class="week-count">${week.done} sur ${week.goal}</span></p>
        </div>
        <div class="week-cards" role="group" aria-label="Séances de la semaine">${week.slots.map((slot, rank) => renderSlot(program, slot, rank)).join("")}</div>
      </section>
      <section class="day-detail" id="day-detail" aria-live="polite"></section>
      ${program.note ? `<p class="program-note">${escapeHtml(readable(program.note))}</p>` : ""}
      <a class="row program-all" href="#/exercises"><span class="row-main"><span class="row-title">Tous les exercices</span></span><span class="icon icon-chevron"></span></a>
      <div class="program-action">${renderResume(program, sessions, active)}</div>
    </div>
  `;

  const detail = container.querySelector("#day-detail");
  const select = (rank) => {
    selected = rank;
    container.querySelectorAll("[data-slot]").forEach((card) => card.setAttribute("aria-pressed", String(Number(card.dataset.slot) === rank)));
    detail.innerHTML = renderDetail(program, week, rank, active);
  };
  select(selected);
  requestAnimationFrame(() => {
    const cards = container.querySelector(".week-cards");
    cards.classList.toggle("can-scroll-x", cards.scrollWidth > cards.clientWidth + 1); // là, glisser fait défiler la semaine
    const card = cards.children[selected];
    cards.scrollLeft = card.offsetLeft - (cards.clientWidth - card.offsetWidth) / 2;
  });

  container.querySelectorAll("[data-slot]").forEach((card) => card.addEventListener("click", () => select(Number(card.dataset.slot))));

  const start = async (button, day) => {
    button.disabled = true; // protège du double appui
    try {
      await startSession(profile, program, day, FULL_SESSION);
      navigateTo("session");
    } catch (error) {
      console.error(error);
      button.disabled = false;
      showToast("Impossible de démarrer la séance. Réessaie.");
    }
  };

  detail.addEventListener("click", (event) => {
    const day = program.days[week.slots[selected].dayIndex];
    const row = event.target.closest("[data-exercise]");
    if (row) {
      const ex = day.exercises[Number(row.dataset.exercise)];
      return openDrawing(ex.name, { goal: [exerciseLine(ex), restLabel(ex)].filter(Boolean).join(", "), from: row.querySelector(".muscles-art") });
    }
    const button = event.target.closest("[data-start]");
    if (button) start(button, day);
  });

  container.querySelector("#resume-program").addEventListener("click", (event) => {
    if (getActiveSessionInfo()) return navigateTo("session"); // reprend exactement où on s'est arrêté
    start(event.currentTarget, program.days[recommendedDayIndex(program, sessions)]);
  });
}

function renderHead() {
  return `
    <div class="program-photo" aria-hidden="true"><img src="images/programme.webp" alt="" /></div>
    <header class="program-head"><h1>Programme</h1><p>Ton plan d'entraînement personnalisé</p></header>
  `;
}

function renderObjective(program) {
  // "4 séances / semaine (musculation + cardio)" : la parenthèse répète le résumé.
  const frequency = readable(program.frequencyLabel).replace(/\s*\(.*\)/, "");
  return `
    <section class="objective-card">
      <span class="objective-icon"><span class="icon icon-goal-${program.objectiveId}"></span></span>
      <div class="objective-title"><h2>${escapeHtml(program.objectiveLabel)}</h2><p>${escapeHtml(frequency)}</p></div>
      <a class="objective-change" href="#/onboarding"><span class="icon icon-pencil"></span><span>Changer d'objectif</span></a>
      <p class="objective-text">${escapeHtml(program.description)}</p>
    </section>
  `;
}

function renderSlot(program, slot, rank) {
  const day = program.days[slot.dayIndex];
  const status = STATUS[slot.status];
  return `
    <button type="button" class="week-card is-${slot.status}" data-slot="${rank}" aria-pressed="false">
      <span class="week-status" role="img" aria-label="${status.label}">${status.mark}</span>
      <img src="images/zones/${dayFigure(day)}.webp" width="240" height="280" alt="" />
      <strong>${slotName(program, slot, rank)}</strong>
      <span>${escapeHtml(readable(day.name))}</span>
    </button>
  `;
}

/* ---------- Détail de la séance choisie ---------- */

/** "4 séries × 8–10 reps", "3 séries × 45 s", "20 min". */
function exerciseLine(ex) {
  if (Number(ex.durationMinutes) > 0) return `${ex.durationMinutes} min`;
  const sets = `${ex.sets} série${ex.sets > 1 ? "s" : ""}`;
  if (Number(ex.holdSeconds) > 0) return `${sets} × ${ex.holdSeconds} s`;
  const { big, unit } = describeGoal(ex);
  if (big === "Max") return `${sets} au maximum`;
  return `${sets} × ${big.replace(" à ", "–")} ${unit.replace("répétitions", "reps")}`;
}

function restLabel(ex) {
  const seconds = Number(ex.restSeconds);
  if (!(seconds > 0)) return "";
  return seconds % 60 === 0 ? `Repos ${seconds / 60} min` : `Repos ${seconds} s`;
}

function renderDetail(program, week, rank, active) {
  const slot = week.slots[rank];
  const day = program.days[slot.dayIndex];
  const minutes = estimateDayDuration(day) / 60;
  const name = readable(day.name);
  const facts = slot.status === "current" ? `${plural(active.setsDone, "série")} sur ${active.setsTotal}` : `Environ ${formatMinutes(minutes)}`;
  return `
    <header class="day-head">
      <img src="images/zones/${dayFigure(day)}.webp" width="240" height="280" alt="" />
      <div><h2>${slotName(program, slot, rank)} – ${escapeHtml(name)}</h2><p><span class="keep">${plural(day.exercises.length, "exercice")}</span> <span class="keep">${facts}</span></p></div>
      <span class="day-status is-${slot.status}">${STATUS[slot.status].label}</span>
    </header>
    <ol class="day-exercises">
      ${day.exercises
        .map(
          (ex, index) => `
        <li>
          <button type="button" data-exercise="${index}" aria-label="${escapeHtml(ex.name)}, voir la fiche">
            ${renderMuscles(ex.name)}
            <span class="day-copy"><strong>${escapeHtml(ex.name)}</strong><span>${[exerciseLine(ex), restLabel(ex)].filter(Boolean).map((part) => `<span class="keep">${escapeHtml(part)}</span>`).join(" ")}</span></span>
            <span class="day-open"><span class="icon icon-chevron"></span></span>
          </button>
        </li>`
        )
        .join("")}
    </ol>
    ${renderDetailAction(week, slot, rank, active)}
  `;
}

/** Séance faite : son résultat. Séance prévue plus tard : possible de la faire maintenant. */
function renderDetailAction(week, slot, rank, active) {
  if (slot.status === "done") return `<a class="day-extra" href="#/history/${encodeURIComponent(slot.session.id)}">Voir le résultat<span class="icon icon-chevron"></span></a>`;
  if (slot.status === "todo" && rank !== week.next && !active) return `<button type="button" class="day-extra" data-start>Faire plutôt cette séance<span class="icon icon-chevron"></span></button>`;
  return "";
}

/* ---------- Bouton principal ---------- */

function renderResume(program, sessions, active) {
  const next = program.days[recommendedDayIndex(program, sessions)];
  const hint = active ? `Séance en cours : ${active.dayName}` : `Prochaine séance : ${readable(next.name)}`;
  return `
    <button class="btn btn-primary btn-goal" id="resume-program">
      <span class="icon icon-play"></span>
      <span class="resume-copy"><strong>Reprendre le programme</strong><small>${escapeHtml(hint)}</small></span>
    </button>
  `;
}
