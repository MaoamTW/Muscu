/**
 * sessionActive.js — Séance en cours : saisie des séries, repos, fin de séance.
 * -----------------------------------------------------------------------
 * La page est construite une fois, puis mise à jour sur place (aucun nouveau
 * rendu complet à chaque appui). Chaque action est sauvegardée aussitôt dans
 * un brouillon local (js/engine/activeSession.js).
 */
import { dbPut, dbGetAll, generateId } from "../db.js";
import { getProfile } from "../state.js";
import { getWeightRecommendation, analyzeSessionAndUpdateSuggestions } from "../engine/progressionEngine.js";
import { personalRecords } from "../engine/statsEngine.js";
import { readActiveSession, saveActiveSession, clearActiveSession } from "../engine/activeSession.js";
import { getEquipmentInfo, EQUIPMENT_LABELS } from "../data/equipment.js";
import { exerciseTag, familyOfExercise } from "../data/families.js";
import { pickReplacement } from "../engine/substitutionEngine.js";
import { adaptDayToDuration, HOLD_REST_SECONDS } from "../engine/durationAdapter.js";
import { showToast } from "../components/toast.js";
import { renderExerciseLinks } from "../components/ui.js";
import { startRest, stopRest, restoreRest, getRestState, setRestListener, formatTime } from "../components/restTimer.js";
import { setWakeLock } from "../components/wakeLock.js";
import { navigateTo, renderCurrentRoute } from "../router.js";
import { escapeHtml, formatWeight, fromKg, parseNumber, roundSuggestion, targetReps, toKg, weightInputValue } from "../units.js";

const STALE_AFTER_MS = 4 * 60 * 60 * 1000;
const NEXT_EXERCISE_DELAY_MS = 450; // laisse voir la validation avant d'ouvrir l'exercice suivant
const MAX_WEIGHT_KG = 1000;
const MAX_REPS = 500;

let session = null; // { id, objectiveId, objectiveLabel, dayName, startedAt, exercises: [...] }
let lastActivityAt = 0;
let stale = false;
let saving = false;
let openIndex = -1;
let editingSet = null; // série rouverte pour correction (index), sinon la première à faire
let unit = "kg";
let root = null; // élément racine de la page affichée
let clockInterval = null;
let lastTimes = new Map(); // exercice -> séries réussies de la dernière séance
let bestWeights = new Map(); // exercice -> record de charge (kg)

export function hasActiveSession() {
  return session !== null;
}

/** Résumé pour la barre "Séance en cours" et l'accueil (null si aucune séance). */
export function getActiveSessionInfo() {
  if (!session) return null;
  return { dayName: session.dayName, done: session.exercises.filter(isComplete).length, total: session.exercises.length };
}

/* ==================== Sauvegarde continue ==================== */

function persist() {
  if (session && !saving) saveActiveSession({ session, lastActivityAt, ...getRestState() });
}

function touch() {
  lastActivityAt = Date.now();
  persist();
}

/** Reprend le brouillon au démarrage de l'app. */
export function restoreActiveSession() {
  const draft = readActiveSession();
  if (!draft) return;
  session = draft.session;
  lastActivityAt = Number(draft.lastActivityAt) || Date.parse(session.startedAt);
  stale = Date.now() - lastActivityAt > STALE_AFTER_MS;
  if (!stale) {
    restoreRest(draft);
    setWakeLock(true);
  }
}

/** Oublie la séance en cours (annulation, réinitialisation, import complet). */
export function discardActiveSession() {
  session = null;
  stale = false;
  openIndex = -1;
  editingSet = null;
  clearInterval(clockInterval);
  stopRest();
  setWakeLock(false);
  clearActiveSession();
}

setRestListener(persist);
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) persist();
  else updateClock();
});

/* ==================== Démarrage ==================== */

export async function startSession(profile, program, day, durationOption) {
  const adapted = adaptDayToDuration(day, durationOption.minutes);
  loadHistory(await dbGetAll("sessions"));
  const exercises = [];
  for (const ex of adapted.exercises) {
    exercises.push(await buildExercise(ex, program.objectiveId, profile));
  }
  session = {
    id: generateId("session"),
    objectiveId: program.objectiveId,
    objectiveLabel: program.objectiveLabel,
    dayName: day.name,
    startedAt: new Date().toISOString(),
    targetDurationMinutes: durationOption.minutes,
    estimatedDurationSeconds: adapted.estimatedSeconds,
    adjustments: adapted.adjustments,
    exercises,
  };
  stale = false;
  openIndex = -1;
  editingSet = null;
  setWakeLock(true);
  touch();
}

/** État initial d'un exercice : équipement, charge conseillée et séries à remplir. */
async function buildExercise(ex, objectiveId, profile) {
  const base = { name: ex.name, originalName: ex.name, triedNames: [ex.name], note: ex.note || null };
  if (ex.durationMinutes != null) {
    return { ...base, type: "duration", equipment: getEquipmentInfo(ex.name).equipment, durationMinutes: ex.durationMinutes, validated: false };
  }
  if (ex.holdSeconds != null) {
    const sets = Array.from({ length: ex.sets }, (_, index) => ({ index, targetLabel: `${ex.holdSeconds}s`, weight: "", validated: false }));
    return { ...base, type: "hold", sets };
  }
  const suggestion = await recommend(objectiveId, ex.name, profile.bodyWeightKg);
  return {
    ...base,
    type: "reps",
    equipment: getEquipmentInfo(ex.name).equipment,
    restSeconds: ex.restSeconds || null,
    suggestion,
    sets: Array.from({ length: ex.sets }, (_, index) => ({
      index,
      targetLabel: ex.reps,
      reps: targetReps(ex.reps) || "",
      weight: startingKg(ex.name, suggestion, profile.unit),
      status: null, // null | "easy" | "hard" | "failed"
    })),
  };
}

/** Conseil de charge. Une estimation n'a pas d'intérêt si l'exercice a déjà été fait. */
async function recommend(objectiveId, name, bodyWeightKg) {
  const suggestion = await getWeightRecommendation(objectiveId, name, bodyWeightKg);
  return suggestion?.source === "initial" && lastTimes.has(name) ? null : suggestion;
}

/** Charge préremplie : le conseil, sinon la charge de la dernière fois. */
function startingKg(name, suggestion, displayUnit) {
  if (suggestion) return roundSuggestion(suggestion.suggestedWeight, displayUnit);
  return Number(lastTimes.get(name)?.[0].weight) || "";
}

/* ==================== État des exercices ==================== */

const isSetDone = (ex, set) => (ex.type === "hold" ? Boolean(set.validated) : set.status != null);
const isSuccess = (set) => set.status === "easy" || set.status === "hard";

function countSets(ex) {
  if (ex.type === "duration") return { done: ex.validated ? 1 : 0, total: 1 };
  return { done: ex.sets.filter((set) => isSetDone(ex, set)).length, total: ex.sets.length };
}

function isComplete(ex) {
  const { done, total } = countSets(ex);
  return done === total;
}

function progressLabel(ex) {
  const { done, total } = countSets(ex);
  if (ex.type === "duration") return `${Number(ex.durationMinutes)} min`;
  return done === total ? "Fait" : `${done} sur ${total}`;
}

/** Série affichée en grand : celle qu'on corrige, sinon la première pas encore faite (-1 si aucune). */
function currentSet(ex) {
  if (editingSet !== null && ex.sets[editingSet]) return editingSet;
  return ex.sets.findIndex((set) => !isSetDone(ex, set));
}

/** Prochain exercice non terminé après `from`, en revenant au début si besoin (-1 si tout est fait). */
function nextIncomplete(from = -1) {
  const count = session.exercises.length;
  for (let step = 1; step <= count; step++) {
    const index = (from + step) % count;
    if (!isComplete(session.exercises[index])) return index;
  }
  return -1;
}

/* ==================== Rendu ==================== */

export async function renderActive(container) {
  unit = (await getProfile()).unit === "lb" ? "lb" : "kg";
  if (stale) {
    renderStalePrompt(container);
    return;
  }

  const sessions = await dbGetAll("sessions");
  if (!session) return navigateTo("home");
  loadHistory(sessions);
  editingSet = null;
  if (!session.exercises[openIndex] || isComplete(session.exercises[openIndex])) openIndex = nextIncomplete();

  container.innerHTML = `
    <div id="active-session">
      <header class="session-top">
        <a class="back" href="#/home"><span class="icon icon-chevron"></span>Aujourd'hui</a>
        <div class="session-clock" id="session-timer-value" role="timer" aria-label="Temps de séance"></div>
        <button class="end-button" data-action="finish">Terminer</button>
        <div class="session-progress" aria-hidden="true">${session.exercises.map((ex) => `<span class="fam-${familyOfExercise(ex.name)}"></span>`).join("")}</div>
      </header>

      <h1>${escapeHtml(session.dayName)}</h1>
      ${session.adjustments?.length ? `<p class="muted">Adaptée à ${session.targetDurationMinutes} min : ${escapeHtml(session.adjustments.join(", "))}.</p>` : ""}

      <div class="section" id="exercise-list">${session.exercises.map(renderExercise).join("")}</div>

      <div class="actions section">
        <button class="btn btn-secondary" id="finish-bottom" data-action="finish">Mettre fin à la séance</button>
      </div>
    </div>
  `;

  root = container.querySelector("#active-session");
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("focusin", (event) => event.target.dataset.field && event.target.select());
  root.addEventListener("focusout", onFocusOut);
  refreshOverview();

  clearInterval(clockInterval);
  clockInterval = setInterval(updateClock, 500);
  updateClock();
}

function elapsedSeconds(end = Date.now()) {
  return Math.max(0, Math.floor((end - Date.parse(session.startedAt) - (session.pausedMs || 0)) / 1000));
}

function updateClock() {
  const el = root?.querySelector("#session-timer-value");
  if (!session || stale || !el) return;
  const text = formatTime(elapsedSeconds());
  if (el.textContent !== text) el.textContent = text;
}

/** Prépare "Dernière fois" et les records, à partir des séances enregistrées. */
function loadHistory(sessions) {
  lastTimes = new Map();
  const recentFirst = [...sessions].sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  for (const past of recentFirst) {
    for (const ex of past.exercises || []) {
      if (ex.type !== "reps" || lastTimes.has(ex.name)) continue;
      const sets = (ex.sets || []).filter(isSuccess);
      if (sets.length) lastTimes.set(ex.name, sets);
    }
  }
  // Les records déjà battus dans la séance en cours comptent aussi (pas de double annonce).
  bestWeights = new Map(personalRecords(sessions).map((r) => [r.exerciseName, r.weight]));
  for (const ex of session?.exercises ?? []) {
    if (ex.type !== "reps" || !bestWeights.has(ex.name)) continue;
    const done = ex.sets.filter(isSuccess).map((set) => Number(set.weight) || 0);
    bestWeights.set(ex.name, Math.max(bestWeights.get(ex.name), ...done));
  }
}

/** Ex : "60 kg × 8, 8, 7", ou "60 kg × 8, 62,5 kg × 6" si la charge a changé. */
function lastTimeLabel(name) {
  const sets = lastTimes.get(name);
  if (!sets) return "";
  const groups = [];
  for (const set of sets) {
    const weight = Number(set.weight) || 0;
    const group = groups.at(-1);
    if (group?.weight === weight) group.reps.push(set.reps);
    else groups.push({ weight, reps: [set.reps] });
  }
  return groups
    .map(({ weight, reps }) => {
      const known = reps.map(Number).filter((n) => n > 0).join(", ");
      if (!weight) return known ? `${known} reps` : "";
      return formatWeight(weight, unit) + (known ? ` × ${known}` : "");
    })
    .filter(Boolean)
    .join(" puis ");
}

function renderExercise(ex, index) {
  const open = index === openIndex;
  const classes = ["exercise", `fam-${familyOfExercise(ex.name)}`, open && "is-open", isComplete(ex) && "is-complete"].filter(Boolean).join(" ");
  return `
    <section class="${classes}" data-exercise="${index}">
      <button class="exercise-toggle" data-action="toggle" aria-expanded="${open}" aria-controls="exercise-body-${index}">
        <span class="exercise-number"><b>${index + 1}</b><span class="icon icon-check"></span></span>
        <span class="exercise-name">${escapeHtml(ex.name)}<span class="tags">${exerciseTag(ex.name)}</span></span>
        <span class="exercise-progress">${progressLabel(ex)}</span>
        <span class="icon icon-chevron"></span>
      </button>
      <div class="exercise-body" id="exercise-body-${index}" ${open ? "" : "hidden"}>${open ? renderBody(ex) : ""}</div>
    </section>
  `;
}

function renderBody(ex) {
  const info = [];
  if (ex.isSubstituted) info.push(`Remplace : ${escapeHtml(ex.originalName)}`);
  if (ex.note) info.push(escapeHtml(ex.note));
  const last = lastTimeLabel(ex.name);
  if (ex.type === "reps" && last) info.push(`La dernière fois : <strong>${last}</strong>`);
  if (ex.suggestion) info.push(suggestionLabel(ex.suggestion));

  const zone = session.objectiveId?.startsWith("zone-") ? session.objectiveLabel : "";

  return `
    ${renderExerciseLinks(ex.name, zone)}
    ${info.length ? `<div class="exercise-info">${info.map((line) => `<p>${line}</p>`).join("")}</div>` : ""}
    <div class="sets">${ex.type === "duration" ? renderDuration(ex) : renderSets(ex)}</div>
    ${ex.type === "hold" ? "" : renderHelp(ex)}
  `;
}

function suggestionLabel(s) {
  const weight = `<strong>${formatWeight(roundSuggestion(s.suggestedWeight, unit), unit)}</strong>`;
  if (s.source === "initial") return `Pour commencer, essaie ${weight}. C'est une estimation, ajuste-la.`;
  const reason = { easy: "c'était facile", hard: "c'était difficile", failed: "une série était ratée" }[s.outcome];
  return `Aujourd'hui, essaie ${weight}${reason ? ` (la dernière fois, ${reason})` : ""}.`;
}

function renderDuration(ex) {
  return `
    <div class="panel set-panel">
      <div class="set-panel-head"><h3>${Number(ex.durationMinutes)} min</h3><span class="muted">${ex.validated ? "Fait" : "À faire"}</span></div>
      <div class="actions section">
        <button class="btn ${ex.validated ? "btn-secondary" : "btn-primary"}" data-action="duration">${ex.validated ? "Annuler la validation" : "C'est fait"}</button>
      </div>
    </div>
  `;
}

/** Une ligne par série ; celle à faire est ouverte en panneau blanc. */
function renderSets(ex) {
  const current = currentSet(ex);
  return ex.sets
    .map((set, i) => {
      if (i === current) return ex.type === "hold" ? renderHoldPanel(set, i, ex.sets.length) : renderSetPanel(ex, set, i);
      return renderSetLine(ex, set, i);
    })
    .join("");
}

const STATUS_TAGS = {
  easy: `<span class="tag tag-done">Facile</span>`,
  hard: `<span class="tag">Difficile</span>`,
  failed: `<span class="tag tag-danger">Ratée</span>`,
};

const targetLabel = (set) => escapeHtml(set.targetLabel).replace("-", "\u2011").replace(" répétitions", "");

function setResult(set) {
  const weight = Number(set.weight) > 0 ? formatWeight(set.weight, unit) : "";
  const reps = Number(set.reps) > 0 ? String(Number(set.reps)) : "";
  if (weight && reps) return `${weight} × ${reps}`;
  return weight || (reps ? `${reps} reps` : "");
}

function renderSetLine(ex, set, i) {
  const done = isSetDone(ex, set);
  let result = ex.type === "hold" ? escapeHtml(set.targetLabel).replace(/s$/, " s") : setResult(set);
  if (!result) result = done ? "" : targetLabel(set);
  const tag = ex.type === "hold" ? (done ? `<span class="tag tag-done">Fait</span>` : "") : STATUS_TAGS[set.status] || "";
  return `
    <button class="set-line ${done ? "" : "is-todo"}" data-action="edit" data-set="${i}" aria-label="Modifier la série ${i + 1}">
      <span class="set-name">Série ${i + 1}</span>
      <span class="set-result">${result}</span>
      ${tag}
    </button>
  `;
}

function renderHoldPanel(set, i, total) {
  return `
    <div class="panel set-panel" data-set="${i}">
      <div class="set-panel-head"><h3>Série ${i + 1} sur ${total}</h3><span class="muted">Tiens ${escapeHtml(set.targetLabel).replace(/s$/, " s")}</span></div>
      <div class="actions section">
        <button class="btn ${set.validated ? "btn-secondary" : "btn-primary"}" data-action="hold">${set.validated ? "Annuler la validation" : "C'est fait"}</button>
      </div>
    </div>
  `;
}

/** Largeur du champ selon le nombre de caractères : garde le chiffre centré avec son unité. */
const inputWidth = (value) => `${Math.max(1, String(value).length) + 0.4}ch`;

function showValue(input, value) {
  input.value = value;
  input.style.width = inputWidth(value);
}

function renderSetPanel(ex, set, i) {
  const withoutLoad = ex.equipment === "bodyweight" && !ex.showLoad && !(Number(set.weight) > 0);
  const stepper = (field, value, label, mode, name) => `
    <div class="stepper">
      <button data-action="step" data-field-name="${field}" data-step="-1" aria-label="Moins de ${name}">−</button>
      <label><input type="text" inputmode="${mode}" autocomplete="off" data-field="${field}" value="${value}" style="width:${inputWidth(value)}" placeholder="0" aria-label="${name}" /><span>${label}</span></label>
      <button data-action="step" data-field-name="${field}" data-step="1" aria-label="Plus de ${name}">+</button>
    </div>`;
  const verdict = (status, label) => `<button data-action="status" data-status="${status}" aria-pressed="${set.status === status}">${label}</button>`;
  const target = targetReps(set.targetLabel) ? `Vise ${targetLabel(set)}${/[a-z]/i.test(set.targetLabel.replace("répétitions", "")) ? "" : " reps"}` : "Fais le maximum";
  return `
    <div class="panel set-panel" data-set="${i}">
      <div class="set-panel-head"><h3>Série ${i + 1} sur ${ex.sets.length}</h3><span class="muted">${target}</span></div>
      <div class="steppers">
        ${withoutLoad ? "" : stepper("weight", weightInputValue(set.weight, unit), unit, "decimal", "poids")}
        ${stepper("reps", escapeHtml(set.reps), "reps", "numeric", "répétitions")}
      </div>
      <div class="verdict" role="group" aria-label="Comment était la série ?">
        ${verdict("failed", "Ratée")}${verdict("hard", "Difficile")}${verdict("easy", "Facile")}
      </div>
      ${withoutLoad ? `<button class="link" data-action="load">Ajouter du poids</button>` : ""}
    </div>
  `;
}

/** Aide : remplacement et matériel. */
function renderHelp(ex) {
  return `
    <div class="help-links">
      <button class="link" data-action="substitute">${ex.equipment === "bodyweight" ? "Changer d'exercice" : "Matériel pris ? Remplacer"}</button>
    </div>
    <p class="muted small">Matériel : ${(EQUIPMENT_LABELS[ex.equipment] || "au choix").toLowerCase()}${ex.restSeconds ? `. Repos : ${ex.restSeconds % 60 ? `${Number(ex.restSeconds)} s` : `${ex.restSeconds / 60} min`}` : ""}</p>
  `;
}

/* ==================== Mises à jour sur place ==================== */

const blockAt = (index) => root.querySelector(`[data-exercise="${index}"]`);

/** Barre de progression en haut et bouton Terminer (mis en avant quand tout est fait). */
function refreshOverview() {
  root.querySelectorAll(".session-progress span").forEach((dot, i) => {
    dot.classList.toggle("is-done", isComplete(session.exercises[i]));
    dot.classList.toggle("is-current", i === openIndex && !isComplete(session.exercises[i]));
  });
  const allDone = nextIncomplete() === -1;
  const finish = root.querySelector("#finish-bottom");
  finish.classList.toggle("btn-primary", allDone);
  finish.classList.toggle("btn-secondary", !allDone);
}

/** Met à jour un exercice sans toucher au reste de la page. */
function refreshExercise(index) {
  const ex = session.exercises[index];
  const block = blockAt(index);
  block.classList.toggle("is-complete", isComplete(ex));
  block.querySelector(".exercise-progress").textContent = progressLabel(ex);
  if (index === openIndex) block.querySelector(".sets").innerHTML = ex.type === "duration" ? renderDuration(ex) : renderSets(ex);
  refreshOverview();
}

function openExercise(index, { scroll = false } = {}) {
  openIndex = index;
  editingSet = null;
  session.exercises.forEach((ex, i) => {
    const block = blockAt(i);
    const body = block.querySelector(".exercise-body");
    const open = i === index;
    block.classList.toggle("is-open", open);
    body.hidden = !open;
    body.innerHTML = open ? renderBody(ex) : "";
    block.querySelector(".exercise-toggle").setAttribute("aria-expanded", String(open));
  });
  refreshOverview();
  if (scroll && index >= 0) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    blockAt(index).scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }
}

/** Exercice terminé : passe au suivant, sauf si l'utilisateur a déjà changé d'exercice. */
function advanceIfComplete(index) {
  const current = session;
  if (!isComplete(session.exercises[index])) return;
  setTimeout(() => {
    if (session !== current || !root?.isConnected || openIndex !== index || !isComplete(session.exercises[index])) return;
    openExercise(nextIncomplete(index), { scroll: true });
  }, NEXT_EXERCISE_DELAY_MS);
}

function announceRecord(ex, set) {
  const weight = Number(set.weight) || 0;
  const best = bestWeights.get(ex.name);
  if (!isSuccess(set) || best === undefined || weight <= best + 0.01) return;
  bestWeights.set(ex.name, weight);
  showToast(`Nouveau record : ${ex.name}, ${formatWeight(weight, unit)}`, { duration: 3600 });
}

/* ==================== Actions ==================== */

const WEIGHT_STEP = { kg: 2.5, lb: 5 };

/** Boutons − et + : charge par pas de 2,5 kg (5 lb), répétitions une par une. */
function step(index, setIndex, field, direction) {
  const set = session.exercises[index].sets[setIndex];
  if (field === "reps") {
    set.reps = Math.min(MAX_REPS, Math.max(0, (Number(set.reps) || 0) + direction)) || "";
  } else {
    const shown = Math.round(fromKg(Number(set.weight) || 0, unit) * 100) / 100;
    const next = Math.min(maxWeight(), Math.max(0, shown + direction * WEIGHT_STEP[unit]));
    setWeight(session.exercises[index], setIndex, next ? toKg(next, unit) : "");
  }
}

const maxWeight = () => fromKg(MAX_WEIGHT_KG, unit);

/** Applique une charge à une série, et aux suivantes pas encore faites ni modifiées. */
function setWeight(ex, setIndex, kg) {
  ex.sets[setIndex].weight = kg;
  ex.sets[setIndex].edited = true;
  for (const next of ex.sets.slice(setIndex + 1)) {
    if (next.status == null && !next.edited) next.weight = kg;
  }
}

function onClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button || !session) return;
  const { action } = button.dataset;
  if (action === "finish") return endSession();

  const index = Number(button.closest("[data-exercise]").dataset.exercise);
  const ex = session.exercises[index];
  if (action === "toggle") return openExercise(openIndex === index ? -1 : index);
  if (action === "substitute") return substitute(index);

  const setIndex = Number(button.closest("[data-set]")?.dataset.set);
  if (action === "edit") {
    editingSet = setIndex;
    return refreshExercise(index);
  }
  if (action === "load") {
    ex.showLoad = true;
    return refreshExercise(index);
  }
  if (action === "step") {
    step(index, setIndex, button.dataset.fieldName, Number(button.dataset.step));
    const panel = button.closest(".set-panel");
    const field = button.dataset.fieldName;
    const set = ex.sets[setIndex];
    showValue(panel.querySelector(`[data-field="${field}"]`), field === "weight" ? weightInputValue(set.weight, unit) : set.reps);
    refreshLines(index);
    return touch();
  }

  let done;
  let rest = 0;
  if (action === "duration") {
    ex.validated = !ex.validated;
    done = ex.validated;
  } else {
    const set = ex.sets[setIndex];
    if (action === "hold") {
      set.validated = !set.validated;
      done = set.validated;
      rest = HOLD_REST_SECONDS;
    } else {
      // Un second appui sur le même statut l'annule ; corriger une série ne relance pas le repos.
      const wasDone = set.status != null;
      set.status = set.status === button.dataset.status ? null : button.dataset.status;
      done = set.status != null;
      rest = wasDone && done ? 0 : ex.restSeconds;
      announceRecord(ex, set);
    }
  }
  editingSet = null;
  touch();
  if (!done) stopRest();
  else startRest(rest);
  refreshExercise(index);
  advanceIfComplete(index);
}

/** Met à jour les lignes des autres séries sans recréer le panneau en cours de saisie. */
function refreshLines(index) {
  const ex = session.exercises[index];
  blockAt(index)
    .querySelectorAll(".set-line")
    .forEach((line) => {
      line.outerHTML = renderSetLine(ex, ex.sets[Number(line.dataset.set)], Number(line.dataset.set));
    });
}

function fieldContext(input) {
  const index = Number(input.closest("[data-exercise]").dataset.exercise);
  const setIndex = Number(input.closest("[data-set]").dataset.set);
  return { index, setIndex, ex: session.exercises[index], set: session.exercises[index].sets[setIndex] };
}

function onInput(event) {
  const input = event.target;
  const { field } = input.dataset;
  if (!field || !session) return;
  const { index, setIndex, ex, set } = fieldContext(input);
  input.style.width = inputWidth(input.value);

  const value =
    field === "reps"
      ? parseNumber(input.value, { max: MAX_REPS, integer: true })
      : parseNumber(input.value, { max: maxWeight() });
  input.classList.toggle("is-invalid", value === null);
  if (value === null) return; // saisie incorrecte : la dernière valeur valable est gardée

  if (field === "reps") set.reps = value;
  else setWeight(ex, setIndex, value === "" ? "" : toKg(value, unit));
  refreshLines(index);
  touch();
}

/** En quittant un champ, réaffiche la valeur réellement enregistrée. */
function onFocusOut(event) {
  const input = event.target;
  const { field } = input.dataset;
  if (!field || !session) return;
  if (!input.isConnected) return;
  const { set } = fieldContext(input);
  input.classList.remove("is-invalid");
  showValue(input, field === "weight" ? weightInputValue(set.weight, unit) : set.reps);
}

async function substitute(index) {
  const ex = session.exercises[index];
  const nextName = pickReplacement(ex.name, [...ex.triedNames, ...session.exercises.map((other) => other.name)]);
  if (!nextName) {
    showToast("Aucun exercice de remplacement disponible pour cet exercice.");
    return;
  }
  if (countSets(ex).done > 0 && !window.confirm(`Remplacer par « ${nextName} » ? Les séries déjà validées sur cet exercice seront effacées.`)) return;

  const profile = await getProfile();
  const suggestion = ex.type === "reps" ? await recommend(session.objectiveId, nextName, profile.bodyWeightKg) : null;

  ex.triedNames.push(nextName);
  ex.name = nextName;
  ex.equipment = getEquipmentInfo(nextName).equipment;
  ex.isSubstituted = true;
  ex.note = null; // la consigne concernait l'ancien exercice
  if (ex.type === "reps") {
    ex.suggestion = suggestion;
    ex.sets = ex.sets.map(({ index: i, targetLabel }) => ({
      index: i,
      targetLabel,
      reps: targetReps(targetLabel) || "",
      weight: startingKg(nextName, suggestion, unit),
      status: null,
    }));
  } else {
    ex.validated = false;
  }
  stopRest();
  touch();
  editingSet = null;
  if (root.isConnected) {
    blockAt(index).outerHTML = renderExercise(ex, index);
    refreshOverview();
  }
  showToast(`Remplacé par : ${nextName}`);
}

/* ==================== Fin de séance ==================== */

/** Supprime la séance en cours et revient à l'accueil. */
function deleteSession() {
  discardActiveSession();
  if (window.location.hash === "#/home") renderCurrentRoute();
  else navigateTo("home");
  showToast("Séance supprimée");
}

/**
 * Met fin à la séance, depuis la séance ou l'accueil. Tout est fait : on
 * enregistre directement. Sinon on demande : enregistrer, supprimer ou continuer.
 */
export function endSession() {
  if (!session || saving) return;
  const counts = session.exercises.map(countSets);
  const done = counts.reduce((sum, c) => sum + c.done, 0);
  const total = counts.reduce((sum, c) => sum + c.total, 0);
  // Une séance oubliée depuis des heures s'arrête à la dernière action, pas maintenant.
  const end = stale ? lastActivityAt : Date.now();
  if (done === total) return saveSession(end);

  const dialog = document.createElement("dialog");
  dialog.className = "panel end-dialog";
  dialog.setAttribute("aria-labelledby", "end-title");
  dialog.innerHTML = `
    <h2 id="end-title">Mettre fin à la séance ?</h2>
    <p class="muted">${done ? `Tu as fait ${done} série${done > 1 ? "s" : ""} sur ${total}.` : "Aucune série n'est faite : il n'y a rien à enregistrer."}</p>
    <div class="actions">
      ${done ? `<button class="btn btn-primary" value="save">Enregistrer et terminer</button>` : ""}
      <button class="btn btn-delete" value="delete">Supprimer la séance</button>
      <button class="btn btn-secondary" value="continue">Continuer la séance</button>
    </div>
  `;
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) return dialog.close(); // appui à côté du panneau
    const button = event.target.closest("button");
    if (button) dialog.close(button.value);
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (dialog.returnValue === "save") saveSession(end);
    if (dialog.returnValue === "delete") deleteSession();
  });
  document.body.append(dialog);
  dialog.showModal();
}

/** Enregistre la séance. Le brouillon n'est effacé qu'une fois l'écriture réussie. */
async function saveSession(end) {
  if (saving) return;
  saving = true;
  const saved = {
    ...session,
    exercises: session.exercises.map((ex) => (ex.sets ? { ...ex, sets: ex.sets.map(({ edited, ...set }) => set) } : ex)),
    finishedAt: new Date(end).toISOString(),
    durationSeconds: elapsedSeconds(end),
  };
  try {
    await dbPut("sessions", saved);
  } catch (err) {
    console.error(err);
    showToast("Enregistrement impossible. Ta séance est conservée, réessaie.", { duration: 4000 });
    return;
  } finally {
    saving = false;
  }
  discardActiveSession();
  try {
    await analyzeSessionAndUpdateSuggestions(saved);
  } catch (err) {
    console.warn("Suggestions non mises à jour :", err);
  }
  navigator.storage?.persist?.().catch(() => {}); // demande au navigateur de ne pas purger les données
  showToast("Séance enregistrée");
  navigateTo("history", saved.id);
}

/** Séance laissée ouverte depuis longtemps : on demande quoi en faire. */
function renderStalePrompt(container) {
  const date = new Date(session.startedAt).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const canSave = session.exercises.some((ex) => countSets(ex).done > 0);
  container.innerHTML = `
    <section class="panel section">
      <h1>${escapeHtml(session.dayName)}</h1>
      <p class="muted">Cette séance de ${date} n'est pas terminée. Que veux-tu en faire ?</p>
      <div class="actions section">
        <button class="btn btn-primary" id="stale-resume">Reprendre</button>
        ${canSave ? `<button class="btn btn-secondary" id="stale-save">L'enregistrer comme ça</button>` : ""}
        <button class="link" id="stale-discard">L'abandonner</button>
      </div>
    </section>
  `;
  container.querySelector("#stale-resume").addEventListener("click", () => {
    session.pausedMs = (session.pausedMs || 0) + (Date.now() - lastActivityAt); // la pause ne compte pas
    stale = false;
    setWakeLock(true);
    touch();
    renderActive(container);
  });
  container.querySelector("#stale-save")?.addEventListener("click", () => saveSession(lastActivityAt));
  container.querySelector("#stale-discard").addEventListener("click", () => {
    if (!window.confirm("Abandonner cette séance ? Les données saisies seront perdues.")) return;
    discardActiveSession();
    navigateTo("home");
  });
}
