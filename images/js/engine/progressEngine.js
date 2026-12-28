/**
 * progressEngine.js — Ce qui donne envie d'y retourner : semaine, muscles réveillés,
 * paliers et charges qui montent. Tout est recalculé à partir des vraies séances.
 */
import { EXERCISE_MUSCLES } from "../data/muscles.js";
import { ZONES } from "../data/bodyZones.js";
import { dayNumber, sessionVolume } from "./statsEngine.js";

/** Numéro de semaine continu (lundi à dimanche). Le 1er janvier 1970 était un jeudi. */
const weekIndex = (date) => Math.floor((dayNumber(date) + 3) / 7);

/** Séries réellement faites d'un exercice (un exercice en minutes compte pour une). */
function doneSets(ex) {
  if (ex.type === "duration") return ex.validated ? 1 : 0;
  return (ex.sets || []).filter((set) => (ex.type === "hold" ? set.validated : set.status === "easy" || set.status === "hard")).length;
}

const sessionSets = (session) => (session.exercises || []).reduce((sum, ex) => sum + doneSets(ex), 0);

/** Semaines d'affilée avec au moins une séance. La semaine en cours ne casse rien tant qu'elle n'est pas finie. */
export function weekStreak(sessions) {
  const weeks = new Set(sessions.map((s) => weekIndex(s.startedAt)));
  const now = weekIndex(new Date());
  let week = weeks.has(now) ? now : now - 1;
  let streak = 0;
  while (weeks.has(week)) {
    streak += 1;
    week -= 1;
  }
  return streak;
}

/* ---------- Muscles ---------- */

/** Régions du corps proposées quand elles ont été oubliées, avec la page à ouvrir. */
const REGIONS = [
  { label: "les jambes", zones: ["quadriceps", "ischios", "mollets"] },
  { label: "le dos", zones: ["dos", "trapezes", "lombaires"] },
  { label: "les pectoraux", zones: ["pectoraux"] },
  { label: "les abdos", zones: ["abdominaux", "obliques"] },
  { label: "les épaules", zones: ["epaules"] },
  { label: "les fessiers", zones: ["fessiers"] },
  { label: "les bras", zones: ["biceps", "triceps", "avantbras"] },
];

/**
 * Séries par muscle sur les derniers jours. Le muscle principal compte pour une
 * série, les autres pour une demie.
 */
export function musclesWorked(sessions, days) {
  const since = dayNumber(new Date()) - days;
  const byZone = Object.fromEntries(Object.keys(ZONES).map((id) => [id, 0]));
  for (const session of sessions) {
    if (dayNumber(session.startedAt) <= since) continue;
    for (const ex of session.exercises || []) {
      (EXERCISE_MUSCLES[ex.name] ?? []).forEach((id, rank) => (byZone[id] += doneSets(ex) * (rank === 0 ? 1 : 0.5)));
    }
  }
  const max = Math.max(0, ...Object.values(byZone));
  const [top, topSets] = Object.entries(byZone).reduce((best, entry) => (entry[1] > best[1] ? entry : best), ["", 0]);
  const total = (region) => region.zones.reduce((sum, id) => sum + byZone[id], 0);
  const forgotten = REGIONS.reduce((least, region) => (total(region) < total(least) ? region : least));
  return {
    /** Part de 0 à 1 pour la couleur de chaque muscle. */
    levels: Object.fromEntries(Object.entries(byZone).map(([id, sets]) => [id, max ? sets / max : 0])),
    top: topSets ? { label: ZONES[top].label, sets: Math.round(topSets) } : null,
    forgotten: { label: forgotten.label, zone: forgotten.zones[0], never: total(forgotten) === 0 },
  };
}

/* ---------- Paliers ---------- */

const SESSION_STEPS = [1, 5, 10, 25, 50, 100, 200, 365];
/** Repères approximatifs, pour se représenter le poids total soulevé. */
const WEIGHT_STEPS = [
  { kg: 500, label: "un piano à queue" },
  { kg: 1000, label: "une petite voiture" },
  { kg: 2000, label: "un gros SUV" },
  { kg: 6000, label: "un éléphant" },
  { kg: 12000, label: "un bus" },
  { kg: 40000, label: "un camion chargé" },
  { kg: 120000, label: "une baleine bleue" },
  { kg: 400000, label: "un avion géant" },
];

function stepInfo(steps, value) {
  const next = steps.find((step) => value < step) ?? null;
  const reached = steps.filter((step) => value >= step);
  const from = reached.at(-1) ?? 0;
  return { next, reached: reached.length, progress: next ? (value - from) / (next - from) : 1 };
}

export function milestones(sessions) {
  const volume = sessions.reduce((sum, s) => sum + sessionVolume(s), 0);
  const weight = stepInfo(WEIGHT_STEPS.map((step) => step.kg), volume);
  return {
    sessions: { value: sessions.length, steps: SESSION_STEPS, ...stepInfo(SESSION_STEPS, sessions.length) },
    weight: {
      value: volume,
      ...weight,
      nextLabel: WEIGHT_STEPS[weight.reached]?.label ?? "",
      reachedLabel: WEIGHT_STEPS[weight.reached - 1]?.label ?? "",
    },
  };
}

/* ---------- Charges qui montent ---------- */

/** Meilleure charge de chaque séance, par exercice, de la plus ancienne à la plus récente. */
export function loadHistory(sessions) {
  const history = new Map();
  for (const session of sessions) {
    for (const ex of session.exercises || []) {
      if (ex.type !== "reps") continue;
      const best = Math.max(0, ...(ex.sets || []).filter((set) => set.status === "easy" || set.status === "hard").map((set) => Number(set.weight) || 0));
      if (!best) continue;
      if (!history.has(ex.name)) history.set(ex.name, []);
      history.get(ex.name).push({ date: session.startedAt, weight: best });
    }
  }
  return [...history.entries()].map(([name, points]) => {
    const first = points[0].weight;
    const best = Math.max(...points.map((point) => point.weight));
    return { name, points, first, best, gain: best - first };
  });
}

/** Dernier record battu (une charge meilleure que toutes les précédentes), ou null. */
export function lastRecord(history) {
  let last = null;
  for (const { name, points } of history) {
    let best = points[0].weight;
    for (const point of points.slice(1)) {
      if (point.weight <= best) continue;
      best = point.weight;
      if (!last || new Date(point.date) > new Date(last.date)) last = { name, ...point };
    }
  }
  return last;
}

/* ---------- Graphique ---------- */

/** Volume (ou séries si aucune charge n'est notée) des 8 dernières semaines ou 6 derniers mois. */
export function activity(sessions, period, useSets) {
  const measure = useSets ? sessionSets : sessionVolume;
  const now = new Date();
  const buckets =
    period === "week"
      ? Array.from({ length: 8 }, (_, i) => {
          const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - (7 - i) * 7);
          return { key: weekIndex(monday), label: `${monday.getDate()}/${monday.getMonth() + 1}`, name: `Semaine du ${monday.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` };
        })
      : Array.from({ length: 6 }, (_, i) => {
          const month = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
          return { key: `${month.getFullYear()}-${month.getMonth()}`, label: month.toLocaleDateString("fr-FR", { month: "short" }), name: month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) };
        });
  const keyOf = (date) => (period === "week" ? weekIndex(date) : `${new Date(date).getFullYear()}-${new Date(date).getMonth()}`);
  const totals = new Map();
  sessions.forEach((s) => totals.set(keyOf(s.startedAt), (totals.get(keyOf(s.startedAt)) || 0) + measure(s)));
  return buckets.map(({ key, label, name }) => ({ label, name, value: totals.get(key) || 0 }));
}
