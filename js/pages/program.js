import { getProfile } from "../state.js";
import { ensureProgramForObjective } from "../engine/programGenerator.js";
import { renderEmpty, plural } from "../components/ui.js";
import { escapeHtml } from "../units.js";
import { familyTags, exerciseTag } from "../data/families.js";
import { renderDrawingButton } from "../components/drawing.js";

/** Remplace les raccourcis des modèles ("/ semaine", "A → B") par une phrase lisible. */
const readable = (text) => String(text ?? "").replace(/ \/ semaine/g, " par semaine").replace(/ → /g, ", ");

function restLabel(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "";
  return value % 60 === 0 ? `Repos ${value / 60} min` : `Repos ${value} s`;
}

function exerciseContent(ex) {
  const sets = Number(ex.sets) || 0;
  const note = ex.note ? escapeHtml(ex.note) : "";
  if (Number(ex.durationMinutes) > 0) return { value: `${ex.durationMinutes} min`, sub: note };
  if (Number(ex.holdSeconds) > 0) return { value: `${sets} × ${ex.holdSeconds} s`, sub: [note, restLabel(ex.restSeconds)].filter(Boolean).join(", ") };
  const reps = String(ex.reps ?? "");
  const legMatch = reps.match(/^(\d+(?:[\-‑]\d+)?)\s+par jambe$/i);
  return { value: `${sets} × ${legMatch ? legMatch[1] : reps}`, sub: [note, legMatch ? "par jambe" : "", restLabel(ex.restSeconds)].filter(Boolean).join(", ") };
}

export async function render(container, param) {
  const profile = await getProfile();
  if (!profile.objective) {
    container.innerHTML = renderEmpty({ title: "Aucun objectif", text: "Choisis ton objectif pour créer ton programme.", href: "#/onboarding", action: "Choisir un objectif" });
    return;
  }
  const program = await ensureProgramForObjective(profile.objective);
  container.innerHTML = `
    <section class="block"><h2>${escapeHtml(program.objectiveLabel)}</h2><p class="muted">${escapeHtml(readable(program.frequencyLabel))}</p><p>${escapeHtml(program.description)}</p>${program.note ? `<p class="muted">${escapeHtml(readable(program.note))}</p>` : ""}<a class="link" href="#/onboarding">Changer d'objectif</a></section>
    ${(program.days || []).map((day) => `<section class="block"><div class="section-head"><h2>${escapeHtml(day.name)}</h2><span class="muted">${plural((day.exercises || []).length, "exercice")}</span></div>${familyTags(day.exercises)}<ul class="list">${(day.exercises || []).map((ex) => { const content = exerciseContent(ex); return `<li class="row"><div class="row-main"><span class="row-title">${escapeHtml(ex.name)}</span>${content.sub ? `<span class="row-sub">${content.sub}</span>` : ""}<span class="tags">${exerciseTag(ex.name)}</span></div><span class="row-value">${escapeHtml(content.value)}</span>${renderDrawingButton(ex.name, true)}</li>`; }).join("")}</ul></section>`).join("")}
    <a class="row" href="#/exercises"><span class="row-main"><span class="row-title">Tous les exercices</span></span><span class="icon icon-chevron"></span></a>`;
}
