/**
 * activeSession.js — Brouillon de la séance en cours.
 * -----------------------------------------------------------------------
 * Écrit dans localStorage (synchrone) à chaque action, pour qu'une séance ne
 * soit jamais perdue si l'app se ferme ou se recharge. N'est pas exporté.
 */
const KEY = "forge-active-session";

/** Lit le brouillon, ou null s'il est absent ou abîmé. */
export function readActiveSession() {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY));
    const session = draft?.session;
    if (!session?.id || !Array.isArray(session.exercises) || Number.isNaN(Date.parse(session.startedAt))) return null;
    return draft;
  } catch {
    return null;
  }
}

export function saveActiveSession(draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch (err) {
    console.warn("Brouillon de séance non enregistré :", err);
  }
}

export function clearActiveSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Stockage indisponible : rien à effacer.
  }
}
