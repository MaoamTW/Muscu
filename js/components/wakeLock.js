/** wakeLock.js — Garde l'écran allumé pendant une séance ou un échauffement (si supporté). */
let wanted = false;
let lock = null;

async function apply() {
  if (!wanted || document.hidden || !navigator.wakeLock || (lock && !lock.released)) return;
  try {
    const next = await navigator.wakeLock.request("screen");
    if (wanted) lock = next;
    else next.release();
  } catch {
    // Refusé (batterie faible, navigateur ancien) : pas bloquant.
  }
}

export function setWakeLock(active) {
  wanted = active;
  if (active) {
    apply();
  } else {
    lock?.release().catch(() => {});
    lock = null;
  }
}

document.addEventListener("visibilitychange", apply);
