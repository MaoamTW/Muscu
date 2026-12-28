/**
 * restTimer.js — Calcul du repos entre deux séries (l'affichage est fait par la séance).
 * -----------------------------------------------------------------------
 * Calculé depuis l'heure de fin : reste juste même si l'app passe en
 * arrière-plan ou se recharge.
 */
import { playRestEndSound } from "./sound.js";

const SOUND_GRACE_MS = 5000; // au-delà, on ne rejoue ni le son ni le « Go » au retour dans l'app

let endsAt = 0;
let total = 0;
let interval = null;
let shownSeconds = null;
let listeners = { onChange() {}, onTick() {}, onEnd() {} };

/** onChange : à sauvegarder. onTick(secondes, total) : chaque seconde. onEnd({ late }) : repos fini. */
export function setRestListeners(next) {
  listeners = { ...listeners, ...next };
}

export function getRestState() {
  return { restEndsAt: endsAt, restTotal: total };
}

/** Secondes restantes, ou 0 si aucun repos n'est en cours. */
export function restRemaining() {
  return endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : 0;
}

export function startRest(seconds) {
  if (!seconds || seconds <= 0) return;
  run(Date.now() + seconds * 1000, seconds);
  listeners.onChange();
}

/** Reprend un repos sauvegardé (après un rechargement de l'app). */
export function restoreRest({ restEndsAt, restTotal } = {}) {
  if (Number.isFinite(restEndsAt) && restEndsAt > Date.now() && restTotal > 0) run(restEndsAt, restTotal);
}

export function addRest(seconds) {
  if (!endsAt) return;
  endsAt += seconds * 1000;
  total += seconds;
  tick();
  listeners.onChange();
}

export function stopRest() {
  if (!endsAt) return;
  clearInterval(interval);
  endsAt = 0;
  total = 0;
  listeners.onChange();
}

function run(end, seconds) {
  clearInterval(interval);
  endsAt = end;
  total = seconds;
  shownSeconds = null;
  interval = setInterval(tick, 250);
  tick();
}

function tick() {
  if (!endsAt) return;
  const remainingMs = endsAt - Date.now();
  if (remainingMs <= 0) {
    const late = -remainingMs > SOUND_GRACE_MS;
    stopRest();
    if (!late) {
      playRestEndSound();
      navigator.vibrate?.([200, 100, 200]);
    }
    listeners.onEnd({ late });
    return;
  }
  const seconds = Math.ceil(remainingMs / 1000);
  if (seconds === shownSeconds) return;
  shownSeconds = seconds;
  listeners.onTick(seconds, total);
}

export function formatTime(totalSeconds) {
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
