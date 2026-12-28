/**
 * statsEngine.js — Calcul des statistiques à partir des séances enregistrées.
 * -----------------------------------------------------------------------
 * Aucune donnée n'est stockée par ce module : tout est recalculé à la volée
 * à partir du store `sessions` à chaque affichage de la page Statistiques,
 * ce qui garantit une mise à jour automatique dès qu'une séance est ajoutée.
 * Entièrement local, aucun appel réseau.
 */
import { targetReps } from "../units.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Numéro du jour calendaire local (insensible aux changements d'heure). */
export function dayNumber(date) {
  const d = new Date(date);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

function isoWeekKey(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / DAY_MS + 1) / 7);
  return `${d.getUTCFullYear()}-S${String(weekNo).padStart(2, "0")}`;
}

/**
 * Volume (kg) = poids × répétitions des séries réussies. Les anciennes séances
 * n'enregistraient pas les répétitions : on prend la borne basse de la cible.
 */
function exerciseVolume(ex) {
  if (!ex.sets) return 0;
  return ex.sets.reduce((sum, set) => {
    const counts = ex.type === "reps" ? set.status === "easy" || set.status === "hard" : Boolean(set.validated);
    return counts ? sum + (Number(set.weight) || 0) * (Number(set.reps) || targetReps(set.targetLabel)) : sum;
  }, 0);
}

export function sessionVolume(session) {
  return (session.exercises || []).reduce((sum, ex) => sum + exerciseVolume(ex), 0);
}

/** Séances de la semaine en cours (du lundi au dimanche). */
export function sessionsThisWeek(sessions) {
  const week = isoWeekKey(new Date());
  return sessions.filter((s) => isoWeekKey(new Date(s.startedAt)) === week);
}

/** Au moins une série réussie, tenue ou une durée faite. */
const wasDone = (ex) => Boolean(ex.validated) || (ex.sets || []).some((set) => set.validated || set.status === "easy" || set.status === "hard");

/** Nombre de séances par exercice, trié décroissant. */
export function topExercises(sessions, limit = 5) {
  const counts = new Map();
  for (const s of sessions) {
    for (const ex of s.exercises || []) {
      if (!wasDone(ex)) continue; // prévu mais pas fait : ne compte pas
      counts.set(ex.name, (counts.get(ex.name) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/**
 * Records personnels : la charge maximale jamais soulevée (série réussie),
 * par exercice, recalculée directement depuis l'historique des séances.
 */
export function personalRecords(sessions) {
  const sorted = [...sessions].sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt));
  const bestByExercise = new Map();

  for (const s of sorted) {
    for (const ex of s.exercises || []) {
      if (ex.type !== "reps" || !ex.sets) continue;
      for (const set of ex.sets) {
        const success = set.status === "easy" || set.status === "hard";
        const weight = Number(set.weight) || 0;
        if (!success || weight <= 0) continue;

        const current = bestByExercise.get(ex.name);
        if (!current || weight > current.weight) {
          bestByExercise.set(ex.name, { weight, date: s.startedAt });
        }
      }
    }
  }

  return [...bestByExercise.entries()]
    .map(([exerciseName, { weight, date }]) => ({ exerciseName, weight, date }))
    .sort((a, b) => b.weight - a.weight);
}
