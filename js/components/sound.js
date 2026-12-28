/**
 * sound.js — Sons de l'app : boutons, décompte, départ, tic et fin des minuteurs.
 * -----------------------------------------------------------------------
 * Sons générés avec la Web Audio API (aucun fichier). Tout passe par ici, donc
 * couper le son coupe tout. Ne fait rien, sans erreur, si l'audio n'est pas disponible.
 */
const MUTED_KEY = "forge-muted";

let audioCtx = null;
let muted = readMuted();

function readMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem(MUTED_KEY, value ? "1" : "0");
  } catch {
    // Stockage indisponible : le choix vaut jusqu'à la fermeture de l'app.
  }
  if (muted) audioCtx?.suspend();
  else unlockAudio();
}

function getContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = new Ctx();
  return audioCtx;
}

/** iOS n'autorise le son qu'après un geste, et le remet en pause quand l'app passe en arrière-plan. */
export function unlockAudio() {
  if (muted) return;
  try {
    const ctx = getContext();
    if (ctx && ctx.state !== "running") ctx.resume();
  } catch {
    // Audio bloqué : l'app marche sans.
  }
}

function play(sound) {
  if (muted) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state !== "running") ctx.resume();
    sound(ctx, ctx.currentTime);
  } catch {
    // Audio non disponible : pas bloquant pour le reste de l'app.
  }
}

function beep(ctx, freq, startTime, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.25, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/** 3, 2, 1 : un bip court par chiffre. */
export function playCountdownSound() {
  play((ctx, now) => beep(ctx, 440, now, 0.12));
}

/** Départ : un bip plus aigu et plus long que ceux du décompte. */
export function playGoSound() {
  play((ctx, now) => beep(ctx, 880, now, 0.45));
}

/** Fin de chrono : deux notes courtes et montantes. */
export function playEndSound() {
  play((ctx, now) => {
    beep(ctx, 660, now, 0.14);
    beep(ctx, 880, now + 0.16, 0.18);
  });
}

/** Petit « toc » feutré : la note glisse vers le grave et s'éteint aussitôt. */
function knock(ctx, now, { from, to, volume, length }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + length * 0.6);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + length + 0.01);
}

/** Bouton : trois fois plus discret que les bips. */
export function playTapSound() {
  play((ctx, now) => knock(ctx, now, { from: 560, to: 380, volume: 0.08, length: 0.11 }));
}

/** Chaque seconde d'un minuteur : un tic d'horloge, plus discret encore qu'un bouton. */
export function playTickSound() {
  play((ctx, now) => knock(ctx, now, { from: 920, to: 700, volume: 0.045, length: 0.05 }));
}

document.addEventListener("pointerup", unlockAudio);
