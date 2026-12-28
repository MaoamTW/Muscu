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

/** Gamme pentatonique (sol, la, si, ré, mi) : toutes ces notes vont ensemble, dans n'importe quel ordre. */
const NOTES = [392, 440, 494, 587, 659];
const TAP_VOLUME = 0.06;
const FAST_MS = 500; // en dessous, on tape vite : le son s'efface peu à peu
let lastNote = 2;
let lastTapAt = 0;
let loudness = 1;

/** Une note voisine de la précédente, jamais la même deux fois de suite. */
function nextNote() {
  const near = [-2, -1, 1, 2].map((step) => lastNote + step).filter((note) => note in NOTES);
  return near[Math.floor(Math.random() * near.length)];
}

/**
 * Appui, toujours très discret et jamais deux fois pareil.
 * kind : "tab" (rank : chaque onglet a sa note), "back" (descend), "main" (deux notes qui montent) ou "tap".
 */
export function playTapSound(kind = "tap", rank = 0) {
  const time = performance.now();
  loudness = time - lastTapAt < FAST_MS ? Math.max(0.35, loudness * 0.75) : 1;
  lastTapAt = time;
  lastNote = kind === "tab" ? rank : kind === "back" ? 0 : nextNote();

  const human = 0.985 + Math.random() * 0.03; // très légères différences, comme un vrai objet qu'on touche
  const pitch = NOTES[lastNote] * human;
  const volume = TAP_VOLUME * loudness * (0.85 + Math.random() * 0.15);
  play((ctx, now) => {
    if (kind === "back") return knock(ctx, now, { from: pitch * 1.25, to: pitch * 0.9, volume, length: 0.12 });
    knock(ctx, now, { from: pitch * 1.12, to: pitch, volume, length: 0.1 });
    if (kind === "main") knock(ctx, now + 0.07, { from: pitch * 1.6, to: pitch * 1.5, volume: volume * 0.7, length: 0.14 });
  });
}

/** Chaque seconde d'un minuteur : un tic d'horloge, plus discret encore qu'un bouton. */
export function playTickSound() {
  play((ctx, now) => knock(ctx, now, { from: 920, to: 700, volume: 0.045, length: 0.05 }));
}

document.addEventListener("pointerup", unlockAudio);
