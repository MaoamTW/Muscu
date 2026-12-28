/**
 * sessionActive.js — Séance en cours : un seul exercice à l'écran, une pause, puis la suite.
 * -----------------------------------------------------------------------
 * Quatre écrans qui s'enchaînent seuls : le décompte 3, 2, 1, Go (carte sombre), la
 * série en cours (carte dorée), la pause (rond au centre), la fin. Chaque action est sauvegardée aussitôt dans un brouillon
 * local (js/engine/activeSession.js).
 */
import { dbPut, dbGetAll, generateId } from "../db.js";
import { getProfile } from "../state.js";
import { getWeightRecommendation, analyzeSessionAndUpdateSuggestions } from "../engine/progressionEngine.js";
import { personalRecords } from "../engine/statsEngine.js";
import { readActiveSession, saveActiveSession, clearActiveSession } from "../engine/activeSession.js";
import { getEquipmentInfo } from "../data/equipment.js";
import { pickReplacement } from "../engine/substitutionEngine.js";
import { adaptDayToDuration, HOLD_REST_SECONDS } from "../engine/durationAdapter.js";
import { showToast } from "../components/toast.js";
import { plural } from "../components/ui.js";
import { renderDrawingFrame, renderDrawingMotion } from "../components/drawing.js";
import { addRest, getRestState, restoreRest, restRemaining, setRestListeners, startRest, stopRest } from "../components/restTimer.js";
import { vibrate } from "../components/haptics.js";
import { isMuted, playCountdownSound, playEndSound, playGoSound, playTickSound, setMuted } from "../components/sound.js";
import { setWakeLock } from "../components/wakeLock.js";
import { navigateTo, renderCurrentRoute } from "../router.js";
import { describeGoal, escapeHtml, formatMinutes, formatWeight, fromKg, parseNumber, roundSuggestion, targetReps, toKg, weightInputValue } from "../units.js";

const STALE_AFTER_MS = 4 * 60 * 60 * 1000;
const MAX_WEIGHT_KG = 1000;
const MAX_REPS = 500;
const LAST_SECONDS = 10;
const WEIGHT_STEP = { kg: 2.5, lb: 5 };
const COUNTDOWN_SECONDS = 3;
const RING_LENGTH = 2 * Math.PI * 46; // périmètre du rond de la pause

let session = null; // { id, objectiveId, objectiveLabel, dayName, startedAt, exercises: [...] }
let lastActivityAt = 0;
let stale = false;
let saving = false;
let openIndex = 0; // exercice affiché
let lastDone = null; // dernière série validée { index, set } : la pause demande comment elle était
let started = null; // série commencée { index, set, endsAt } ; endsAt : fin du chrono (secondes à tenir, minutes)
let countdownEndsAt = 0; // décompte 3, 2, 1 en cours (0 sinon)
let shownTick = null; // dernier chiffre affiché par le décompte ou le chrono
let unit = "kg";
let root = null; // élément racine de la page affichée
let lastTimes = new Map(); // exercice -> séries réussies de la dernière séance
let bestWeights = new Map(); // exercice -> record de charge (kg)

export function hasActiveSession() {
  return session !== null;
}

/** Résumé pour la barre "Séance en cours" et l'accueil (null si aucune séance). */
export function getActiveSessionInfo() {
  if (!session) return null;
  const counts = session.exercises.map(countSets);
  const sum = (key) => counts.reduce((total, count) => total + count[key], 0);
  return { objectiveId: session.objectiveId, dayName: session.dayName, setsDone: sum("done"), setsTotal: sum("total"), done: session.exercises.filter(isComplete).length, total: session.exercises.length };
}

/* ==================== Sauvegarde continue ==================== */

function persist() {
  if (session && !saving) saveActiveSession({ session, lastActivityAt, lastDone, started, ...getRestState() });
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
  lastDone = draft.lastDone ?? null;
  started = draft.started ?? null;
  openIndex = Math.max(0, nextIncomplete((started?.index ?? lastDone?.index ?? 0) - 1));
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
  openIndex = 0;
  lastDone = null;
  started = null;
  stopRest();
  setWakeLock(false);
  clearActiveSession();
}

const isShown = () => Boolean(session && !stale && root?.isConnected);

setRestListeners({
  onChange: persist,
  onTick: (seconds, total) => {
    if (!isShown()) return;
    updateRest(seconds, total);
    playTickSound();
  },
  onEnd: () => {
    if (isShown()) show();
    else if (session) showToast("Pause terminée");
  },
});
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => (document.hidden ? persist() : tick()));
setInterval(tick, 100);
window.addEventListener("hashchange", () => document.querySelectorAll(".session-dialog").forEach((dialog) => dialog.close()));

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
  openIndex = 0;
  lastDone = null;
  started = null;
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

/** Prépare "La dernière fois" et les records, à partir des séances enregistrées. */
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

/** Première série pas encore faite (-1 si aucune). */
const currentSet = (ex) => (ex.type === "duration" ? 0 : ex.sets.findIndex((set) => !isSetDone(ex, set)));

/** Vrai si la série affichée a été commencée. */
const isStarted = () => started?.index === openIndex && started.set === currentSet(session.exercises[openIndex]);

/** Prochain exercice non terminé après `from`, en revenant au début si besoin (-1 si tout est fait). */
function nextIncomplete(from) {
  const count = session.exercises.length;
  for (let step = 1; step <= count; step++) {
    const index = (from + step + count) % count;
    if (!isComplete(session.exercises[index])) return index;
  }
  return -1;
}

/** Temps d'entraînement en secondes : montré seulement à la fin. */
function elapsedSeconds(end) {
  return Math.max(0, Math.floor((end - Date.parse(session.startedAt) - (session.pausedMs || 0)) / 1000));
}

const elapsedLabel = (end) => formatMinutes(Math.max(1, elapsedSeconds(end) / 60));

/* ==================== Affichage ==================== */

export async function renderActive(container) {
  unit = (await getProfile()).unit === "lb" ? "lb" : "kg";
  if (stale) {
    renderStalePrompt(container);
    return;
  }
  const sessions = await dbGetAll("sessions");
  if (!session) return navigateTo("home");
  loadHistory(sessions);

  container.innerHTML = `<div class="live" id="active-session"></div>`;
  root = container.querySelector("#active-session");
  root.addEventListener("click", onClick);
  show();
}

/** Dessine l'écran du moment : pause, exercice à faire ou fin. */
function show({ go = false } = {}) {
  if (isComplete(session.exercises[openIndex])) openIndex = Math.max(0, nextIncomplete(openIndex));
  const allDone = nextIncomplete(-1) === -1;
  const resting = !allDone && restRemaining() > 0;
  root.innerHTML = `
    <header class="live-top">
      <a class="back" href="#/home"><span class="icon icon-chevron"></span>Aujourd'hui</a>
      <div class="live-tools">
        ${renderSoundButton()}
        ${allDone ? "" : `<button class="end-button" data-action="finish">Arrêter</button>`}
      </div>
      <div class="live-progress" aria-hidden="true">
        ${session.exercises.map((ex, i) => `<span class="${isComplete(ex) ? "is-done" : i === openIndex ? "is-current" : ""}"></span>`).join("")}
      </div>
    </header>
    ${allDone ? renderEnd() : resting ? renderRest() : renderNow(go)}
  `;
  countdownEndsAt = 0;
  shownTick = null;
  if (resting) updateRest(restRemaining(), getRestState().restTotal, { instant: true });
  else if (!allDone) {
    if (!isStarted()) countdownEndsAt = Date.now() + COUNTDOWN_SECONDS * 1000;
    tick();
  }
}

/** Fait avancer le décompte 3, 2, 1 et le chrono des exercices à tenir. */
function tick() {
  if (!session || stale) return;
  if (countdownEndsAt && isShown()) return tickCountdown();
  if (started?.endsAt) tickTimer();
}

function tickCountdown() {
  const left = countdownEndsAt - Date.now();
  // Une fenêtre est ouverte (vidéo, réglage) ou l'app revient au premier plan : on repart de 3.
  if (document.querySelector("dialog[open]") || left < -1000) {
    countdownEndsAt = Date.now() + COUNTDOWN_SECONDS * 1000;
    shownTick = null;
    return;
  }
  if (left <= 0) return startSet();
  const number = Math.ceil(left / 1000);
  if (number === shownTick) return;
  shownTick = number;
  playCountdownSound();
  vibrate(`count${number}`); // de plus en plus fort
  const count = root.querySelector(".now-count");
  count.textContent = String(number);
  count.classList.remove("is-pop");
  count.getBoundingClientRect(); // relance l'animation à chaque chiffre
  count.classList.add("is-pop");
}

/** Chrono d'une série à tenir ou d'un exercice en minutes : à zéro, la série est finie. */
function tickTimer() {
  const left = Math.ceil((started.endsAt - Date.now()) / 1000);
  if (left <= 0) {
    playEndSound();
    vibrate("end");
    openIndex = started.index;
    return finishSet();
  }
  if (left === shownTick || !isShown()) return;
  shownTick = left;
  const big = root.querySelector(".is-started .now-big");
  const ex = session.exercises[openIndex];
  if (big) big.textContent = timerLabel(ex, left);
  // Un tic par seconde ; pour le cardio de plusieurs minutes, seulement à la fin.
  if (ex.type === "hold" || left <= LAST_SECONDS) playTickSound();
}

/** Chrono affiché : des secondes pour une position à tenir, des minutes pour le cardio. */
const timerLabel = (ex, left) => (ex.type === "hold" ? String(left) : clockLabel(left));

/** "45", ou "9:05" au-delà d'une minute. */
const clockLabel = (seconds) => (seconds < 60 ? String(seconds) : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`);

function renderSoundButton() {
  const muted = isMuted();
  return `<button class="sound-button" data-action="sound" aria-pressed="${muted}" aria-label="${muted ? "Remettre le son" : "Couper le son"}"><span class="icon icon-sound${muted ? "-off" : ""}"></span></button>`;
}

/** La série du moment : décompte (carte sombre), puis série en cours (carte dorée). */
function renderNow(go) {
  const ex = session.exercises[openIndex];
  const goal = describeGoal(ex);
  const setIndex = currentSet(ex);
  const total = countSets(ex).total;
  const weight = ex.type === "reps" ? Number(ex.sets[setIndex].weight) : 0;
  const next = nextLabel();
  const running = isStarted();
  const series = total > 1 ? `Série ${setIndex + 1}` : "";
  const timed = running && started.endsAt;
  const status = running ? `${series} en cours`.trim() : series ? `${series} sur ${total}` : "Prépare-toi";
  return `
    <section class="now-card ${running ? "is-started" : ""} ${go ? "is-go" : ""}" data-exercise="${openIndex}">
      <div class="now-head">
        <button type="button" class="now-paper" data-drawing="${escapeHtml(ex.name)}" aria-label="Voir la vidéo : ${escapeHtml(ex.name)}">${running ? renderDrawingMotion(ex.name) : renderDrawingFrame(ex.name, 0.5)}</button>
        <div>
          <h1>${escapeHtml(ex.name)}</h1>
          <button type="button" class="now-video" data-drawing="${escapeHtml(ex.name)}"><span class="icon icon-play"></span>Voir la vidéo</button>
        </div>
      </div>
      <div class="now-goal">
        <p class="now-status" role="status">${status[0].toUpperCase()}${status.slice(1)}</p>
        ${running
          ? `<p class="now-big">${timed ? timerLabel(ex, Math.max(1, Math.ceil((started.endsAt - Date.now()) / 1000))) : goal.big}</p>
             ${ex.type === "duration" && timed ? "" : `<p class="now-unit">${escapeHtml(goal.unit)}</p>`}
             ${weight > 0 ? `<p class="now-weight">avec ${formatWeight(weight, unit)}</p>` : ""}`
          : `<p class="now-count" aria-live="assertive">${COUNTDOWN_SECONDS}</p>
             <p class="now-unit">${goal.big} ${escapeHtml(goal.unit)}</p>
             ${weight > 0 ? `<p class="now-weight">avec ${formatWeight(weight, unit)}</p>` : ""}`}
      </div>
      ${total > 1 ? `
        <div class="now-sets" role="img" aria-label="Série ${setIndex + 1} sur ${total}">
          ${ex.sets.map((set, i) => `<span class="${isSetDone(ex, set) ? "is-done" : i === setIndex ? "is-current" : ""}"></span>`).join("")}
        </div>` : ""}
      <button class="now-done" data-action="done" ${running ? "" : "hidden"}>J'ai fini${series ? " ma série" : ""}</button>
      ${go ? `<p class="now-go" aria-hidden="true">Go</p>` : ""}
    </section>
    <div class="now-more">
      ${ex.type === "reps" ? `<button class="link" data-action="adjust">Changer le poids ou les répétitions</button>` : ""}
      <button class="link" data-action="overview">${next ? `Ensuite : ${escapeHtml(next)}` : "Voir toute la séance"}</button>
    </div>
  `;
}

/** Exercice qui suivra celui affiché ("" si c'est le dernier). */
function nextLabel() {
  const next = nextIncomplete(openIndex);
  return next === -1 || next === openIndex ? "" : session.exercises[next].name;
}

const FEELINGS = [["easy", "Facile"], ["hard", "Bien"], ["failed", "Ratée"]];

/** Ressenti de la série qui vient d'être faite. */
function renderFeeling(index, setIndex, question = "C'était comment ?") {
  const set = session.exercises[index]?.sets?.[setIndex];
  if (!set?.status) return "";
  return `
    <div class="feeling" data-exercise="${index}" data-set="${setIndex}">
      <p id="feeling-title">${question}</p>
      <div class="feeling-choices" role="group" aria-labelledby="feeling-title">
        ${FEELINGS.map(([status, label]) => `<button data-action="status" data-status="${status}" aria-pressed="${set.status === status}">${label}</button>`).join("")}
      </div>
    </div>
  `;
}

/** La pause, en plein milieu : un rond qui se vide autour du compte à rebours. */
function renderRest() {
  const ex = session.exercises[openIndex];
  const sameExercise = lastDone?.index === openIndex;
  return `
    <section class="rest">
      <h1>Pause</h1>
      <div class="rest-ring" role="timer">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" /><circle class="rest-left" cx="50" cy="50" r="46" stroke-dasharray="${RING_LENGTH}" /></svg>
        <span class="rest-count"></span>
      </div>
      ${lastDone ? renderFeeling(lastDone.index, lastDone.set) : ""}
      <div class="rest-actions">
        <button class="link" data-action="add-rest">+ 15 s</button>
        <button class="link" data-action="skip-rest">Passer</button>
      </div>
      <p class="muted small">Ensuite : ${sameExercise ? `série ${currentSet(ex) + 1}` : escapeHtml(ex.name)}</p>
    </section>
  `;
}

/** Met à jour le compte à rebours et le rond, sans redessiner la page. */
function updateRest(seconds, total, { instant = false } = {}) {
  const count = root.querySelector(".rest-count");
  if (!count) return;
  count.textContent = clockLabel(seconds);
  const ring = root.querySelector(".rest-left");
  const offset = (left) => String(RING_LENGTH * (1 - Math.max(0, left) / total));
  if (instant) {
    ring.style.transition = "none";
    ring.style.strokeDashoffset = offset(seconds);
    ring.getBoundingClientRect(); // applique la position de départ avant l'animation
    ring.style.transition = "";
  }
  ring.style.strokeDashoffset = offset(seconds - 1);
}

/** Tout est fait : seul moment, avec l'arrêt, où le temps est montré. */
function renderEnd() {
  const sets = session.exercises.reduce((sum, ex) => sum + countSets(ex).done, 0);
  return `
    <section class="live-end">
      <span class="live-end-mark"><span class="icon icon-check"></span></span>
      <h1>Séance terminée</h1>
      <p class="live-end-time">${elapsedLabel(lastActivityAt)}</p>
      <p class="muted">${plural(session.exercises.length, "exercice")}, ${plural(sets, "série")}</p>
      ${lastDone ? renderFeeling(lastDone.index, lastDone.set, "Et la dernière série ?") : ""}
      <button class="btn btn-primary btn-goal" data-action="finish">Enregistrer ma séance</button>
      <button class="link" data-action="overview">Voir toute la séance</button>
    </section>
  `;
}

/* ==================== Actions ==================== */

function onClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button || !session) return;
  const { action } = button.dataset;
  if (action === "finish") return endSession();
  if (action === "sound") {
    setMuted(!isMuted());
    button.outerHTML = renderSoundButton();
    return;
  }
  if (action === "done") return finishSet();
  if (action === "adjust") return openAdjust(openIndex, currentSet(session.exercises[openIndex]));
  if (action === "overview") return openOverview();
  if (action === "add-rest") return addRest(15);
  if (action === "skip-rest") {
    stopRest();
    return show();
  }
  if (action === "status") {
    const { exercise, set } = button.closest("[data-set]").dataset;
    setFeeling(Number(exercise), Number(set), button.dataset.status);
    button.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  }
}

/** Lance la série affichée : « Go », puis la carte reste dorée jusqu'à la fin de la série. */
function startSet() {
  const ex = session.exercises[openIndex];
  const set = currentSet(ex);
  const seconds = ex.type === "hold" ? targetReps(ex.sets[set].targetLabel) : ex.type === "duration" ? Number(ex.durationMinutes) * 60 : 0;
  started = { index: openIndex, set, endsAt: seconds ? Date.now() + seconds * 1000 : 0 };
  countdownEndsAt = 0;
  playGoSound();
  vibrate("go");
  touch();
  show({ go: true });
}

/** Valide la série en cours, puis lance la pause. */
function finishSet() {
  const index = openIndex;
  const ex = session.exercises[index];
  let rest = 0;
  lastDone = null;
  started = null;
  if (ex.type === "duration") {
    ex.validated = true;
  } else {
    const setIndex = currentSet(ex);
    const set = ex.sets[setIndex];
    if (ex.type === "hold") {
      set.validated = true;
      rest = HOLD_REST_SECONDS;
    } else {
      set.status = "hard"; // neutre : la charge est conservée, la pause permet de préciser
      rest = ex.restSeconds;
      announceRecord(ex, set);
    }
    lastDone = { index, set: setIndex };
  }
  touch();
  if (nextIncomplete(-1) !== -1) startRest(rest);
  if (!isShown()) return; // chrono fini pendant qu'on regardait une autre page
  show();
  window.scrollTo(0, 0);
}

function setFeeling(index, setIndex, status) {
  const ex = session.exercises[index];
  ex.sets[setIndex].status = status;
  announceRecord(ex, ex.sets[setIndex]);
  touch();
}

function announceRecord(ex, set) {
  const weight = Number(set.weight) || 0;
  const best = bestWeights.get(ex.name);
  if (!isSuccess(set) || best === undefined || weight <= best + 0.01) return;
  bestWeights.set(ex.name, weight);
  showToast(`Nouveau record : ${ex.name}, ${formatWeight(weight, unit)}`, { duration: 3600 });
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
  if (lastDone?.index === index) lastDone = null;
  started = null;
  stopRest();
  touch();
  if (root.isConnected) show();
  showToast(`Remplacé par : ${nextName}`);
}

/* ==================== Fenêtres ==================== */

/** Fenêtre simple : se ferme avec un bouton à valeur, Échap ou un appui à côté. */
function openDialog(content, { onClose = () => {} } = {}) {
  const dialog = document.createElement("dialog");
  dialog.className = "panel end-dialog session-dialog";
  dialog.innerHTML = content;
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) return dialog.close();
    const button = event.target.closest("button[value]");
    if (button) dialog.close(button.value);
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
    onClose(dialog.returnValue);
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/* ---------- Changer le poids ou les répétitions ---------- */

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
      if (!weight) return known ? `${known} répétitions` : "";
      return formatWeight(weight, unit) + (known ? ` × ${known}` : "");
    })
    .filter(Boolean)
    .join(" puis ");
}

function suggestionLabel(s) {
  const weight = `<strong>${formatWeight(roundSuggestion(s.suggestedWeight, unit), unit)}</strong>`;
  if (s.source === "initial") return `Pour commencer, essaie ${weight}. C'est une estimation, ajuste-la.`;
  const reason = { easy: "c'était facile", hard: "la charge était bonne", failed: "une série était ratée" }[s.outcome];
  return `Aujourd'hui, essaie ${weight}${reason ? ` (la dernière fois, ${reason})` : ""}.`;
}

function renderStepper(field, value, label, mode) {
  return `
    <div class="stepper">
      <button type="button" data-step="-1" data-field-name="${field}" aria-label="Moins de ${label}">−</button>
      <label><input type="text" inputmode="${mode}" autocomplete="off" data-field="${field}" value="${escapeHtml(value)}" placeholder="0" /><span>${label}</span></label>
      <button type="button" data-step="1" data-field-name="${field}" aria-label="Plus de ${label}">+</button>
    </div>
  `;
}

const fieldValue = (set, field) => (field === "weight" ? weightInputValue(set.weight, unit) : String(set.reps));

function openAdjust(index, setIndex) {
  const ex = session.exercises[index];
  const set = ex.sets[setIndex];
  const last = lastTimeLabel(ex.name);
  const hints = [last && `La dernière fois : <strong>${last}</strong>`, ex.suggestion && suggestionLabel(ex.suggestion)].filter(Boolean);

  const steppers = () => {
    const withoutLoad = ex.equipment === "bodyweight" && !ex.showLoad && !(Number(set.weight) > 0);
    return `
      ${withoutLoad ? "" : renderStepper("weight", fieldValue(set, "weight"), unit === "lb" ? "lb" : "kg", "decimal")}
      ${renderStepper("reps", fieldValue(set, "reps"), "répétitions", "numeric")}
      ${withoutLoad ? `<button type="button" class="link" data-load>Ajouter du poids</button>` : ""}
    `;
  };
  const dialog = openDialog(
    `
      <h2 tabindex="-1" autofocus>${escapeHtml(ex.name)}</h2>
      <p class="muted">Série ${setIndex + 1} sur ${ex.sets.length}</p>
      <div class="steppers">${steppers()}</div>
      ${renderFeeling(index, setIndex)}
      ${hints.map((hint) => `<p class="muted small">${hint}</p>`).join("")}
      <button class="btn btn-primary" value="ok">C'est bon</button>
    `,
    { onClose: () => isShown() && show() }
  );

  dialog.addEventListener("click", (event) => {
    if (event.target.closest("[data-load]")) {
      ex.showLoad = true;
      dialog.querySelector(".steppers").innerHTML = steppers();
      return;
    }
    const feeling = event.target.closest("[data-status]");
    if (feeling) {
      setFeeling(index, setIndex, feeling.dataset.status);
      dialog.querySelectorAll("[data-status]").forEach((b) => b.setAttribute("aria-pressed", String(b === feeling)));
      return;
    }
    const button = event.target.closest("[data-step]");
    if (!button) return;
    const { fieldName, step } = button.dataset;
    stepField(ex, setIndex, fieldName, Number(step));
    dialog.querySelector(`[data-field="${fieldName}"]`).value = fieldValue(set, fieldName);
    touch();
  });
  dialog.addEventListener("focusin", (event) => event.target.dataset.field && event.target.select());
  dialog.addEventListener("input", (event) => {
    const { field } = event.target.dataset;
    const value = field === "reps" ? parseNumber(event.target.value, { max: MAX_REPS, integer: true }) : parseNumber(event.target.value, { max: maxWeight() });
    event.target.classList.toggle("is-invalid", value === null);
    if (value === null) return; // saisie incorrecte : la dernière valeur valable est gardée
    if (field === "reps") setReps(ex, setIndex, value);
    else setWeight(ex, setIndex, value === "" ? "" : toKg(value, unit));
    touch();
  });
  dialog.addEventListener("focusout", (event) => {
    const { field } = event.target.dataset;
    if (!field) return;
    event.target.classList.remove("is-invalid");
    event.target.value = fieldValue(set, field); // réaffiche la valeur réellement enregistrée
  });
}

const maxWeight = () => fromKg(MAX_WEIGHT_KG, unit);

/** Boutons − et + : charge par pas de 2,5 kg (5 lb), répétitions une par une. */
function stepField(ex, setIndex, field, direction) {
  const set = ex.sets[setIndex];
  if (field === "reps") {
    setReps(ex, setIndex, Math.min(MAX_REPS, Math.max(0, (Number(set.reps) || 0) + direction)) || "");
    return;
  }
  const shown = Math.round(fromKg(Number(set.weight) || 0, unit) * 100) / 100;
  const next = Math.min(maxWeight(), Math.max(0, shown + direction * WEIGHT_STEP[unit]));
  setWeight(ex, setIndex, next ? toKg(next, unit) : "");
}

function setReps(ex, setIndex, reps) {
  ex.sets[setIndex].reps = reps;
}

/** Applique une charge à une série, et aux suivantes pas encore faites ni modifiées. */
function setWeight(ex, setIndex, kg) {
  ex.sets[setIndex].weight = kg;
  ex.sets[setIndex].edited = true;
  for (const next of ex.sets.slice(setIndex + 1)) {
    if (next.status == null && !next.edited) next.weight = kg;
  }
}

/* ---------- Toute la séance ---------- */

function setResult(set) {
  const weight = Number(set.weight) > 0 ? formatWeight(set.weight, unit) : "";
  const reps = Number(set.reps) > 0 ? String(Number(set.reps)) : "";
  if (weight && reps) return `${weight} × ${reps}`;
  return weight || (reps ? `${reps} répétitions` : "Faite");
}

function renderOverviewItem(ex, index) {
  const complete = isComplete(ex);
  const { done, total } = countSets(ex);
  const state = complete ? "Fait" : index === openIndex ? "En cours" : done ? `${done} sur ${total}` : describeGoal(ex).summary;
  const doneSets = ex.type === "reps" ? ex.sets.filter((set) => set.status != null) : [];
  return `
    <li>
      <button type="button" class="row" ${complete ? "disabled" : `data-open="${index}"`}>
        <span class="ready-number ${complete ? "is-done" : index === openIndex ? "is-current" : ""}">${complete ? `<span class="icon icon-check"></span>` : index + 1}</span>
        <span class="row-main"><span class="row-title">${escapeHtml(ex.name)}</span><span class="row-sub">${escapeHtml(state)}</span></span>
      </button>
      ${doneSets.length ? `<div class="overview-sets">${doneSets.map((set) => `<button type="button" class="chip" data-edit="${set.index}" data-index="${index}" aria-label="Modifier la série ${set.index + 1}">${setResult(set)}</button>`).join("")}</div>` : ""}
      ${index === openIndex && !complete && ex.type !== "hold" ? `<button type="button" class="link" data-substitute="${index}">${ex.equipment === "bodyweight" ? "Changer d'exercice" : "Matériel pris ? Remplacer"}</button>` : ""}
    </li>
  `;
}

function openOverview() {
  const dialog = openDialog(`
    <h2 tabindex="-1" autofocus>${escapeHtml(session.dayName)}</h2>
    ${session.adjustments?.length ? `<p class="muted small">Adaptée à ${session.targetDurationMinutes} min : ${escapeHtml(session.adjustments.join(", "))}.</p>` : ""}
    <ol class="overview">${session.exercises.map(renderOverviewItem).join("")}</ol>
    <button class="btn btn-secondary" value="close">Fermer</button>
  `);
  dialog.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open], [data-edit], [data-substitute]");
    if (!button) return;
    dialog.close();
    if (button.dataset.edit) return openAdjust(Number(button.dataset.index), Number(button.dataset.edit));
    if (button.dataset.substitute) return substitute(Number(button.dataset.substitute));
    openIndex = Number(button.dataset.open);
    show();
  });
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
  // Séance finie ou oubliée depuis des heures : elle s'arrête à la dernière action, pas maintenant.
  const end = stale || done === total ? lastActivityAt : Date.now();
  if (done === total) return saveSession(end);

  openDialog(
    `
      <h2 tabindex="-1" autofocus>Mettre fin à la séance ?</h2>
      <p class="muted">${done ? `Tu t'es entraîné ${elapsedLabel(end)} et tu as fait ${plural(done, "série")} sur ${total}.` : "Aucune série n'est faite : il n'y a rien à enregistrer."}</p>
      <div class="actions">
        ${done ? `<button class="btn btn-primary" value="save">Enregistrer et terminer</button>` : ""}
        <button class="btn btn-delete" value="delete">Supprimer la séance</button>
        <button class="btn btn-secondary" value="continue">Continuer la séance</button>
      </div>
    `,
    {
      onClose: (choice) => {
        if (choice === "save") saveSession(end);
        if (choice === "delete") deleteSession();
      },
    }
  );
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
