import { dbGet } from "../db.js";
import { getProfile } from "../state.js";
import { renderEmpty } from "../components/ui.js";
import { formatMinutes, escapeHtml, formatWeight } from "../units.js";
import { familyOfExercise, exerciseTag } from "../data/families.js";

function statusTag(set) { const status = set?.status; if (status === "easy") return '<span class="tag tag-done">Facile</span>'; if (status === "hard") return '<span class="tag">Difficile</span>'; if (status === "failed") return '<span class="tag tag-danger">Ratée</span>'; return '<span class="tag">Non faite</span>'; }
function setValue(set, unit) { const weight = Number(set?.weight), reps = Number(set?.reps); if (weight > 0 && reps > 0) return `${formatWeight(weight, unit)} × ${reps}`; if (weight > 0) return formatWeight(weight, unit); if (reps > 0) return `${reps} reps`; return ""; }
function exerciseMarkup(ex, unit) {
  const family = familyOfExercise(ex.name);
  const tags = `<span class="tags">${exerciseTag(ex.name)}</span>`;
  const replacement = ex.isSubstituted && ex.originalName ? `<p class="muted">Remplace : ${escapeHtml(ex.originalName)}</p>` : "";
  if (ex.type === "duration") return `<section class="block fam fam-${family}"><h2 class="fam-title">${escapeHtml(ex.name)}</h2>${tags}${replacement}<ul class="list"><li class="row"><span class="row-main"><span class="row-title">Durée</span></span><span class="row-value">${Number(ex.durationMinutes) || 0} min</span>${ex.validated ? '<span class="tag tag-done">Fait</span>' : '<span class="tag">Non fait</span>'}</li></ul></section>`;
  const sets = Array.isArray(ex.sets) ? ex.sets : [];
  return `<section class="block fam fam-${family}"><h2 class="fam-title">${escapeHtml(ex.name)}</h2>${tags}${replacement}<ul class="list">${sets.map((set, index) => { const hold = ex.type === "hold"; const value = hold ? `${Number(set?.durationSeconds) || Number(set?.targetLabel?.match(/\d+/)?.[0]) || 0} s` : setValue(set, unit); const tag = hold ? (set?.validated ? '<span class="tag tag-done">Fait</span>' : '<span class="tag">Non fait</span>') : statusTag(set); return `<li class="row"><span class="row-main"><span class="row-title">Série ${Number.isFinite(Number(set?.index)) ? Number(set.index) + 1 : index + 1}</span></span>${value ? `<span class="row-value">${escapeHtml(value)}</span>` : ""}${tag}</li>`; }).join("") || '<li class="row"><span class="row-main"><span class="row-sub">Aucune série enregistrée.</span></span></li>'}</ul></section>`;
}

export async function render(container, param) {
  const [session, profile] = await Promise.all([dbGet("sessions", param), getProfile()]);
  if (!session) { container.innerHTML = renderEmpty({ title: "Séance introuvable", text: "Cette séance n'existe plus.", href: "#/history", action: "Retour à l'historique" }); return; }
  const unit = profile.unit === "lb" ? "lb" : "kg";
  container.innerHTML = `<section><h2>${escapeHtml(session.dayName || "Séance")}</h2><p class="muted">${new Date(session.startedAt).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}, ${formatMinutes(session.durationSeconds / 60)}</p></section>${(session.exercises || []).map((exercise) => exerciseMarkup(exercise, unit)).join("")}`;
}
