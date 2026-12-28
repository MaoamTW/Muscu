/**
 * restTimer.js — Chrono de repos, affiché dans une barre persistante.
 * -----------------------------------------------------------------------
 * Calculé depuis l'heure de fin : reste juste même si l'app passe en
 * arrière-plan. Le DOM est créé une seule fois, puis seulement mis à jour.
 */
import { showToast } from "./toast.js";
import { playRestEndSound } from "./sound.js";

const SOUND_GRACE_MS = 5000; // au-delà, on ne rejoue pas le son au retour dans l'app

let endsAt = 0;
let total = 0;
let interval = null;
let shownSeconds = null;
let onChange = () => {};

export function setRestListener(listener) {
  onChange = listener;
}

export function getRestState() {
  return { restEndsAt: endsAt, restTotal: total };
}

export function startRest(seconds) {
  if (!seconds || seconds <= 0) return;
  run(Date.now() + seconds * 1000, seconds);
  onChange();
}

/** Reprend un repos sauvegardé (après un rechargement de l'app). */
export function restoreRest({ restEndsAt, restTotal } = {}) {
  if (Number.isFinite(restEndsAt) && restEndsAt > 0 && restTotal > 0) run(restEndsAt, restTotal);
}

export function stopRest() {
  if (!endsAt) return;
  clearInterval(interval);
  endsAt = 0;
  total = 0;
  const root = document.getElementById("rest-timer-root");
  root.style.display = "none";
  root.innerHTML = "";
  document.body.classList.remove("has-rest");
  onChange();
}

function run(end, seconds) {
  clearInterval(interval);
  endsAt = end;
  total = seconds;
  shownSeconds = null;
  interval = setInterval(tick, 250);
  tick();
}

function build(root) {
  root.innerHTML = `
    <div class="rest-timer-info">
      <span class="rest-timer-label">Repos</span>
      <span class="rest-timer-value"></span>
    </div>
    <div class="rest-timer-track"><div class="rest-timer-fill"></div></div>
    <button class="rest-timer-skip" data-rest-add>+ 15 s</button>
    <button class="rest-timer-skip" data-rest-skip>Passer</button>
  `;
  root.querySelector("[data-rest-add]").addEventListener("click", () => {
    endsAt += 15000;
    total += 15;
    tick();
    onChange();
  });
  root.querySelector("[data-rest-skip]").addEventListener("click", stopRest);
  root.style.display = "flex";
  document.body.classList.add("has-rest");
}

function tick() {
  if (!endsAt) return;
  const remainingMs = endsAt - Date.now();

  if (remainingMs <= 0) {
    stopRest();
    showToast("Repos terminé, c'est reparti");
    if (-remainingMs <= SOUND_GRACE_MS) {
      playRestEndSound();
      navigator.vibrate?.([200, 100, 200]);
    }
    return;
  }

  const seconds = Math.ceil(remainingMs / 1000);
  if (seconds === shownSeconds) return;
  shownSeconds = seconds;

  const root = document.getElementById("rest-timer-root");
  if (!root.firstElementChild) build(root);
  root.querySelector(".rest-timer-value").textContent = formatTime(seconds);
  root.querySelector(".rest-timer-fill").style.transform = `scaleX(${Math.min(1, seconds / total)})`;
}

export function formatTime(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
