/**
 * families.js — Code couleur de l'app : une couleur par grande partie du corps.
 * -----------------------------------------------------------------------
 * La même couleur désigne la même famille PARTOUT (corps, programme, séance,
 * progrès). La couleur accompagne toujours un nom, elle ne remplace jamais le
 * texte. Les teintes sont dans css/tokens.css, les classes dans components.css.
 */
import { getEquipmentInfo } from "./equipment.js";

export const FAMILIES = {
  poitrine: { label: "Poitrine et épaules", short: "Poitrine", groups: ["Pectoraux", "Épaules"] },
  dos: { label: "Dos", short: "Dos", groups: ["Dos"] },
  bras: { label: "Bras", short: "Bras", groups: ["Bras"] },
  abdos: { label: "Abdos", short: "Abdos", groups: ["Abdominaux"] },
  jambes: { label: "Jambes et fessiers", short: "Jambes", groups: ["Jambes", "Fessiers"] },
  cardio: { label: "Cardio et mobilité", short: "Cardio", groups: ["Cardio", "Mobilité", "Souplesse"] },
};

/** Famille d'un groupe musculaire ("Pectoraux" -> "poitrine"), "autre" si inconnu. */
export function familyOfGroup(group) {
  return Object.keys(FAMILIES).find((id) => FAMILIES[id].groups.includes(group)) ?? "autre";
}

export const familyOfExercise = (name) => familyOfGroup(getEquipmentInfo(name).muscleGroup);

/** Étiquette colorée du muscle travaillé par un exercice ("Épaules", en bleu). Vide si inconnu. */
export function exerciseTag(name) {
  const group = getEquipmentInfo(name).muscleGroup;
  const family = familyOfGroup(group);
  return family === "autre" ? "" : `<span class="tag fam-tag fam-${family}">${group}</span>`;
}

/** Étiquettes des familles travaillées par une liste d'exercices, sans doublon, dans l'ordre fixe. */
export function familyTags(exercises) {
  const present = new Set((exercises || []).map((ex) => familyOfExercise(ex.name)));
  const tags = Object.keys(FAMILIES)
    .filter((id) => present.has(id))
    .map((id) => `<span class="tag fam-tag fam-${id}">${FAMILIES[id].short}</span>`);
  return tags.length ? `<span class="tags">${tags.join("")}</span>` : "";
}
