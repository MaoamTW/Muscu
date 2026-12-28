/**
 * home.js — Aujourd'hui : la prochaine séance, à lancer en un appui.
 */
import { getProfile } from "../state.js";
import { dbGetAll } from "../db.js";
import { navigateTo } from "../router.js";
import { ensureProgramForObjective } from "../engine/programGenerator.js";
import { estimateDayDuration, DURATION_OPTIONS } from "../engine/durationAdapter.js";
import { sessionsThisWeek } from "../engine/statsEngine.js";
import { endSession, getActiveSessionInfo, startSession } from "./sessionActive.js";
import { recommendedDayIndex } from "../engine/nextDay.js";
import { plural } from "../components/ui.js";
import { familyTags } from "../data/families.js";
import { showToast } from "../components/toast.js";
import { escapeHtml, formatMinutes } from "../units.js";

const BACKUP_REMINDER_SESSIONS = 5;
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const WEEKDAY_NAMES = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const FULL_DURATION = DURATION_OPTIONS.findIndex((o) => o.minutes === null);
let pageContainer = null;

function sessionsSinceBackup(sessions) {
  const last = Date.parse(localStorage.getItem("forge-last-export-at")) || 0;
  return sessions.filter((s) => Date.parse(s.finishedAt || s.startedAt) > last).length;
}

/** Semaine en cours, posée sur la photo en haut de l'écran. */
function renderWeek(sessions, goal) {
  const week = sessionsThisWeek(sessions);
  const doneDays = new Set(week.map((s) => (new Date(s.startedAt).getDay() + 6) % 7));
  const now = new Date();
  const today = (now.getDay() + 6) % 7;
  const left = goal - week.length;
  const summary = left > 0 ? `${plural(week.length, "séance")} sur ${goal} cette semaine` : "Objectif de la semaine atteint";
  return `
    <p class="hero-week-label"><span class="icon icon-session"></span>${summary}</p>
    <ol class="week">
      ${WEEKDAYS.map((letter, i) => {
        const done = doneDays.has(i);
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today + i).getDate();
        return `
        <li class="week-day ${done ? "is-done" : ""} ${i === today ? "is-today" : ""}" aria-label="${WEEKDAY_NAMES[i]} ${date}${done ? ", séance faite" : ""}">
          <span>${letter}</span>
          <span class="week-mark">${done ? `<span class="icon icon-check"></span>` : date}</span>
          <span class="week-segment"></span>
        </li>`;
      }).join("")}
    </ol>
  `;
}

function renderLast(sessions) {
  const last = [...sessions].sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))[0];
  if (!last) return "";
  const date = new Date(last.startedAt).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return `
    <section class="block last-session">
      <h2>Dernière séance</h2>
      <a class="last-row" href="#/history/${encodeURIComponent(last.id)}">
        <span class="last-icon"><span class="icon icon-session"></span></span>
        <span class="row-main"><span class="row-title">${escapeHtml(last.dayName || "Séance")}</span><span class="row-sub">${date}</span></span>
        <span class="icon icon-chevron"></span>
      </a>
    </section>
  `;
}

export function cleanup() {
  pageContainer?.querySelector(".end-dialog")?.remove();
}

export async function render(container) {
  pageContainer = container;
  cleanup();
  const profile = await getProfile();
  const sessions = await dbGetAll("sessions");
  const program = profile.objective ? await ensureProgramForObjective(profile.objective) : null;
  const active = getActiveSessionInfo();
  // Objectif hebdo : premier nombre de la fréquence conseillée ("3 à 4 séances / semaine" -> 3)
  const goal = Number(program?.frequencyLabel?.match(/\d+/)?.[0]) || 3;
  const unsaved = sessionsSinceBackup(sessions);
  const nextIndex = program ? recommendedDayIndex(program, sessions) : 0;
  const greeting = profile.firstName ? `Salut ${escapeHtml(profile.firstName)}` : "Salut";
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const backupNeeded = unsaved >= BACKUP_REMINDER_SESSIONS;
  const alert = Boolean(active || backupNeeded);

  container.innerHTML = `
    <div class="home">
      <div class="scene" aria-hidden="true">
        <img src="images/salle.webp" width="1024" height="1200" alt="" />
        <span class="scene-reading"></span><span class="scene-fade"></span><span class="scene-mist"></span>
      </div>
      <header class="home-top">
        <div class="home-heading">
          <div class="greeting"><h1>${greeting}</h1><p class="hero-date">${date}</p></div>
          <button class="bell ${alert ? "has-alert" : ""}" aria-label="${alert ? "Rappels, à voir" : "Rappels"}"><span class="icon icon-bell"></span></button>
        </div>
        ${program ? renderWeek(sessions, goal) : ""}
      </header>
      <section class="day-card">
        <img class="day-photo" src="images/disque.webp" width="1080" height="720" alt="" />
        <div id="today"></div>
      </section>
      <div class="tiles">
        <a class="tile" href="#/body">
          <span class="icon icon-biceps"></span>
          <span class="tile-copy"><strong>Un muscle précis</strong><span>Touche-le sur le corps</span></span>
          <span class="icon icon-chevron"></span>
        </a>
        ${program && !active ? `
        <a class="tile is-warmup" href="#/warmup">
          <span class="icon icon-warmup"></span>
          <span class="tile-copy"><strong>Échauffement</strong><span>15 min avant ta séance</span></span>
          <span class="icon icon-chevron"></span>
        </a>` : ""}
      </div>
      ${renderLast(sessions)}
      ${backupNeeded ? `
        <section class="block note">
          <p>Tes ${unsaved} dernières séances existent seulement sur ce téléphone.</p>
          <a class="link" href="#/profile">Faire une sauvegarde</a>
        </section>` : ""}
    </div>
  `;
  const today = container.querySelector("#today");
  if (active) renderResume(today, active);
  else if (!program) renderNoProgram(today);
  else renderDay(today, profile, program, nextIndex, nextIndex);
  container.querySelector(".bell").addEventListener("click", () => openReminders(container, { active, backupNeeded, unsaved, sessions, goal }));
}

function renderResume(panel, active) {
  panel.innerHTML = `
    <h2>${escapeHtml(active.dayName)}</h2>
    <p class="day-summary">Séance en cours, <span class="keep">${active.done} sur ${active.total} exercices faits.</span></p>
    <div class="time-box">
      <a class="btn btn-primary" href="#/session"><span class="icon icon-play"></span>Reprendre la séance</a>
      <button class="link" id="end-session">Mettre fin à la séance</button>
    </div>
  `;
  panel.querySelector("#end-session").addEventListener("click", endSession);
}

function renderNoProgram(panel) {
  panel.innerHTML = `
    <h2>Choisis ton objectif</h2>
    <p class="day-summary">Tu recevras un programme prêt à suivre.</p>
    <div class="time-box"><a class="btn btn-primary" href="#/onboarding">Choisir</a></div>
  `;
}

/** Carte du jour : séance proposée, temps disponible, démarrage. */
function renderDay(panel, profile, program, index, nextIndex, durationIndex = FULL_DURATION) {
  const day = program.days[index];
  const minutes = Math.round(estimateDayDuration(day) / 60);
  // Seules les durées plus courtes que la séance complète changent quelque chose.
  const shorter = DURATION_OPTIONS.map((_, i) => i).filter((i) => i !== FULL_DURATION && DURATION_OPTIONS[i].minutes < minutes);
  if (!shorter.includes(durationIndex)) durationIndex = FULL_DURATION;
  const others = program.days.map((d, i) => ({ d, i })).filter(({ i }) => i !== index);

  panel.innerHTML = `
    <h2>${escapeHtml(day.name)}</h2>
    <p class="day-summary">${index === nextIndex ? "Ta prochaine séance&nbsp;: " : ""}<span class="keep">${plural(day.exercises.length, "exercice")}, environ ${formatMinutes(minutes)}.</span></p>
    ${familyTags(day.exercises)}
    <div class="time-box">
      ${shorter.length ? `
        <p class="label" id="duration-label">Ton temps aujourd'hui</p>
        <div class="duration-options" role="group" aria-labelledby="duration-label">
          ${[...shorter, FULL_DURATION].map((i) => `<button data-duration="${i}" class="duration-option ${i === durationIndex ? "is-active" : ""}" aria-pressed="${i === durationIndex}">${i === FULL_DURATION ? "Complète" : `<span class="icon icon-timer"></span>${DURATION_OPTIONS[i].label}`}</button>`).join("")}
        </div>` : ""}
      <button class="btn btn-primary" id="start-session"><span class="icon icon-play"></span>Commencer</button>
    </div>
    ${others.length ? `
      <details class="other-days">
        <summary>Faire une autre séance<span class="icon icon-chevron"></span></summary>
        ${others.map(({ d, i }) => `<button class="row" data-day="${i}"><span class="row-main"><span class="row-title">${escapeHtml(d.name)}</span></span><span class="icon icon-chevron"></span></button>`).join("")}
      </details>` : ""}
  `;

  panel.querySelectorAll("[data-duration]").forEach((btn) => btn.addEventListener("click", () => {
    durationIndex = Number(btn.dataset.duration);
    panel.querySelectorAll("[data-duration]").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
  }));
  panel.querySelectorAll("[data-day]").forEach((btn) => btn.addEventListener("click", () => renderDay(panel, profile, program, Number(btn.dataset.day), nextIndex, durationIndex)));
  panel.querySelector("#start-session").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true; // protège du double appui
    try { await startSession(profile, program, day, DURATION_OPTIONS[durationIndex]); navigateTo("session"); }
    catch (err) { console.error(err); button.disabled = false; showToast("Impossible de démarrer la séance. Réessaie."); }
  });
}

/** La cloche : uniquement de vrais rappels, calculés à partir des données du téléphone. */
function openReminders(container, { active, backupNeeded, unsaved, sessions, goal }) {
  const old = container.querySelector(".end-dialog");
  old?.remove();
  const weekCount = sessionsThisWeek(sessions).length;
  const remaining = Math.max(0, goal - weekCount);
  const items = [];
  if (active) items.push(`<a class="row" href="#/session"><span class="row-main">Reprendre la séance</span><span class="icon icon-chevron"></span></a>`);
  if (backupNeeded) items.push(`<a class="row" href="#/profile"><span class="row-main">Faire une sauvegarde<span class="row-sub">${unsaved} séances à sauvegarder</span></span><span class="icon icon-chevron"></span></a>`);
  if (remaining || weekCount > 0) items.push(`<p class="reminder-week">${remaining ? `Encore ${remaining} séance${remaining > 1 ? "s" : ""} pour ton objectif de la semaine.` : "Objectif de la semaine atteint."}</p>`);
  const dialog = document.createElement("dialog");
  dialog.className = "panel end-dialog reminder-dialog";
  dialog.innerHTML = `<h2 tabindex="-1" autofocus>Rappels</h2>${items.length ? `<div class="reminder-list">${items.join("")}</div>` : "<p>Rien à signaler.</p>"}<button class="btn btn-secondary" value="close">Fermer</button>`;
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) return dialog.close();
    const button = event.target.closest("button");
    if (button) dialog.close(button.value);
    if (event.target.closest("a")) dialog.close();
  });
  dialog.addEventListener("close", () => dialog.remove());
  container.append(dialog);
  dialog.showModal();
}
