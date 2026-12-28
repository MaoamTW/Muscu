import { computeStats } from "../engine/statsEngine.js";
import { getProfile } from "../state.js";
import { renderEmpty, renderProgressTabs } from "../components/ui.js";
import { escapeHtml, formatWeight } from "../units.js";
import { FAMILIES, familyOfExercise } from "../data/families.js";

export async function render(container, param) {
  const [{ records }, profile] = await Promise.all([computeStats(), getProfile()]);
  if (!records.length) { container.innerHTML = `${renderProgressTabs("records")}${renderEmpty({ title: "Aucun record", text: "Tes records apparaîtront après tes premières séries réussies." })}`; return; }
  const grouped = records.reduce((all, record) => { const family = familyOfExercise(record.exerciseName); (all[family] ||= []).push(record); return all; }, {});
  const familyOrder = [...Object.keys(FAMILIES).filter((id) => grouped[id]), ...(grouped.autre ? ["autre"] : [])];
  container.innerHTML = `${renderProgressTabs("records")}${familyOrder.map((family) => { const label = family === "autre" ? "Autres" : FAMILIES[family].label; const items = grouped[family].sort((a, b) => Number(b.weight) - Number(a.weight)); return `<section class="block fam fam-${family}"><h2 class="fam-title">${escapeHtml(label)}</h2><ul class="list">${items.map((record) => `<li class="row"><span class="row-main"><span class="row-title">${escapeHtml(record.exerciseName)}</span><span class="row-sub">${new Date(record.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span></span><span class="row-value">${formatWeight(record.weight, profile.unit === "lb" ? "lb" : "kg")}</span></li>`).join("")}</ul></section>`; }).join("")}`;
}
