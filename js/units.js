/**
 * units.js — Unités de poids, lecture des saisies et échappement HTML.
 * -----------------------------------------------------------------------
 * Les charges sont TOUJOURS stockées en kg ; seul l'affichage change (kg/lb).
 */
const LB_PER_KG = 2.2046226218;

export function fromKg(value, unit = "kg") {
  return unit === "lb" ? Number(value) * LB_PER_KG : Number(value);
}

export function toKg(value, unit = "kg") {
  return unit === "lb" ? Number(value) / LB_PER_KG : Number(value);
}

/** Valeur affichable dans un champ de saisie ("" si vide). */
export function weightInputValue(kg, unit = "kg") {
  if (kg === "" || kg == null || !Number.isFinite(Number(kg))) return "";
  return String(Number(fromKg(kg, unit).toFixed(unit === "lb" ? 1 : 2))).replace(".", ",");
}

/** Poids formaté avec son unité, ex : "62,5 kg". */
export function formatWeight(kg, unit = "kg") {
  const number = fromKg(kg, unit);
  if (kg === "" || kg == null || !Number.isFinite(number)) return "—";
  return `${number.toLocaleString("fr-FR", { maximumFractionDigits: unit === "lb" ? 1 : 2 })} ${unit}`;
}

/** Charge conseillée (en kg), ramenée à une livre entière si l'app est en lb. */
export function roundSuggestion(kg, unit = "kg") {
  return unit === "lb" ? toKg(Math.round(fromKg(kg, unit)), unit) : Number(kg);
}

/** Lit un nombre saisi (virgule acceptée). "" si vide, null si incorrect ou hors limites. */
export function parseNumber(text, { min = 0, max = Infinity, integer = false } = {}) {
  const raw = String(text).trim().replace(",", ".");
  if (raw === "") return "";
  if (!(integer ? /^\d+$/ : /^\d+(\.\d*)?$|^\.\d+$/).test(raw)) return null;
  const number = Number(raw);
  return number >= min && number <= max ? number : null;
}

/** Borne basse d'une cible de répétitions : "8-10" -> 8, "max" -> 0. */
export function targetReps(label) {
  const match = String(label ?? "").match(/\d+/);
  return match ? Number(match[0]) : 0;
}

/**
 * Consigne d'un exercice, en grand ("8 à 10" + "répétitions") et en une phrase ("4 séries de 8 à 10").
 * Accepte un exercice de programme ou un exercice de séance (sets = tableau, targetLabel).
 */
export function describeGoal(ex) {
  if (ex.durationMinutes != null) return { big: String(Number(ex.durationMinutes)), unit: "minutes", summary: `${Number(ex.durationMinutes)} min` };
  const count = Array.isArray(ex.sets) ? ex.sets.length : Number(ex.sets);
  const series = `${count} série${count > 1 ? "s" : ""}`;
  const seconds = ex.holdSeconds ?? (ex.type === "hold" ? targetReps(ex.sets[0].targetLabel) : null);
  if (seconds != null) return { big: String(seconds), unit: "secondes à tenir", summary: `${series} de ${seconds} secondes` };

  const label = String(ex.reps ?? ex.sets[0].targetLabel).replace(/[-‑]/, " à ");
  const [, numbers, detail] = label.match(/^(\d+(?: à \d+)?)\s*(?:répétitions?|reps)?\s*(.*)$/) ?? [];
  if (!numbers) return { big: "Max", unit: "autant que tu peux", summary: `${series} au maximum` };
  return { big: numbers, unit: `répétitions${detail ? ` ${detail}` : ""}`, summary: `${series} de ${numbers}${detail ? ` ${detail}` : ""}` };
}

/** Échappe une valeur avant insertion dans du HTML. */
export function escapeHtml(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, (char) => map[char]);
}

/** Durée lisible : "45 min", "1 h", "7 h 05". */
export function formatMinutes(total) {
  const minutes = Math.max(0, Math.round(Number(total) || 0));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}
