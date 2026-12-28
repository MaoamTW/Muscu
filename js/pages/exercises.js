import { dbGetAll, dbPut, generateId } from "../db.js";
import { showToast } from "../components/toast.js";
import { escapeHtml } from "../units.js";
import { FAMILIES, familyOfGroup } from "../data/families.js";
import { renderDrawingButton } from "../components/drawing.js";

const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr-FR").trim();

export async function render(container, param) {
  const exercises = await dbGetAll("exercises");
  exercises.sort((a, b) => String(a.muscleGroup || "").localeCompare(String(b.muscleGroup || ""), "fr") || String(a.name || "").localeCompare(String(b.name || ""), "fr"));
  const grouped = exercises.reduce((all, exercise) => { const family = familyOfGroup(exercise.muscleGroup || ""); (all[family] ||= []).push(exercise); return all; }, {});
  const familyOrder = [...Object.keys(FAMILIES).filter((id) => grouped[id]), ...(grouped.autre ? ["autre"] : [])];
  container.innerHTML = `<div class="field"><label for="exercise-search">Rechercher un exercice</label><input class="input" type="search" id="exercise-search" /></div><div id="exercise-groups">${familyOrder.map((family) => { const label = family === "autre" ? "Autres" : FAMILIES[family].label; return `<section class="block fam fam-${family}" data-group><h2 class="fam-title">${escapeHtml(label)}</h2><ul class="list">${grouped[family].map((ex) => `<li class="row" data-name="${escapeHtml(normalize(ex.name))}"><span class="row-main"><span class="row-title">${escapeHtml(ex.name)}</span><span class="row-sub">${escapeHtml(ex.muscleGroup || "Autres")}</span>${ex.isCustom ? '<span class="row-sub">Exercice personnalisé</span>' : ""}</span>${renderDrawingButton(ex.name, true)}</li>`).join("")}</ul></section>`; }).join("")}</div><p class="muted section" id="no-results" hidden>Aucun exercice trouvé.</p><details class="section"><summary class="link">Ajouter un exercice</summary><div class="field"><label for="new-ex-name">Nom de l'exercice</label><input class="input" id="new-ex-name" type="text" /></div><div class="field"><label for="new-ex-group">Groupe musculaire</label><select class="input" id="new-ex-group"><option>Pectoraux</option><option>Dos</option><option>Jambes</option><option>Épaules</option><option>Bras</option><option>Abdominaux</option><option>Cardio</option></select></div><button class="btn btn-secondary" id="save-exercise">Enregistrer</button></details>`;
  const search = container.querySelector("#exercise-search");
  search.addEventListener("input", () => { const query = normalize(search.value); let found = 0; container.querySelectorAll("[data-group]").forEach((group) => { let visible = 0; group.querySelectorAll("[data-name]").forEach((row) => { const match = row.dataset.name.includes(query); row.hidden = !match; visible += Number(match); }); group.hidden = visible === 0; found += visible; }); container.querySelector("#no-results").hidden = found > 0 || !query; });
  container.querySelector("#save-exercise").addEventListener("click", async () => { const name = container.querySelector("#new-ex-name").value.trim(); if (!name) return showToast("Renseigne un nom"); if (exercises.some((exercise) => normalize(exercise.name) === normalize(name))) return showToast("Cet exercice existe déjà"); await dbPut("exercises", { id: generateId("ex"), name, muscleGroup: container.querySelector("#new-ex-group").value, isCustom: true, createdAt: new Date().toISOString() }); showToast("Exercice ajouté"); render(container); });
}
