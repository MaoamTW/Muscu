/**
 * objectives.js — Catalogue des objectifs proposés à l'onboarding.
 * Liste alignée sur les 16 catégories validées pour la gestion des programmes.
 * Chaque objectif a un programme correspondant défini dans
 * js/data/programTemplates.js et généré par js/engine/programGenerator.js.
 */
export const OBJECTIVE_GROUPS = [
  {
    title: "Objectifs physiologiques",
    items: [
      { id: "prise-masse", label: "Prise de masse", hint: "Développer ta musculature", emoji: "💪" },
      { id: "force", label: "Force", hint: "Augmenter tes performances", emoji: "🏋️" },
      { id: "cardio", label: "Cardio", hint: "Améliorer ton endurance cardiaque", emoji: "❤️" },
      { id: "endurance", label: "Endurance", hint: "Tenir plus longtemps à l’effort", emoji: "⏱️" },
      { id: "seche", label: "Sèche", hint: "Réduire ton taux de masse grasse", emoji: "⚡" },
      { id: "hypertrophie", label: "Hypertrophie", hint: "Prendre du volume musculaire", emoji: "🔥" },
      { id: "recomposition", label: "Recomposition corporelle", hint: "Perdre du gras et gagner du muscle", emoji: "🔁" },
      { id: "mobilite", label: "Mobilité", hint: "Améliorer ton amplitude de mouvement", emoji: "🤸" },
      { id: "souplesse", label: "Souplesse", hint: "Gagner en aisance et en flexibilité", emoji: "🧘" },
      { id: "recuperation", label: "Récupération", hint: "Optimiser ton repos et ta progression", emoji: "🌙" },
    ],
  },
  {
    title: "Objectifs par split",
    items: [
      { id: "full-body", label: "Full Body", hint: "Tout le corps", emoji: "🧍" },
      { id: "haut-du-corps", label: "Haut du corps", hint: "Pectoraux, dos, épaules, bras", emoji: "🎯" },
      { id: "bas-du-corps", label: "Bas du corps", hint: "Cuisses, fessiers, mollets", emoji: "🦵" },
      { id: "push", label: "Push", hint: "Pectoraux, épaules, triceps", emoji: "➡️" },
      { id: "pull", label: "Pull", hint: "Dos, biceps", emoji: "⬅️" },
      { id: "legs", label: "Legs", hint: "Jambes, fessiers, mollets", emoji: "🦿" },
    ],
  },
];

export function findObjectiveById(id) {
  for (const group of OBJECTIVE_GROUPS) {
    const found = group.items.find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}
