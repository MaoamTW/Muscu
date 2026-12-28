import { computeStats } from "../engine/statsEngine.js";
import { renderBarChart } from "../components/barChart.js";
import { getProfile } from "../state.js";
import { renderEmpty, renderProgressTabs, plural } from "../components/ui.js";
import { formatMinutes, escapeHtml, fromKg } from "../units.js";
import { familyOfGroup, exerciseTag } from "../data/families.js";

function volumeLabel(kg, unit) { const value = fromKg(kg, unit); if (unit === "lb") return `${Math.round(value).toLocaleString("fr-FR")} lb`; if (value >= 10000) return `${(value / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} t`; return `${Math.round(value).toLocaleString("fr-FR")} kg`; }

export async function render(container, param) {
  const [stats, profile] = await Promise.all([computeStats(), getProfile()]);
  const unit = profile.unit === "lb" ? "lb" : "kg";
  if (!stats.totalSessions) { container.innerHTML = `${renderProgressTabs("stats")}${renderEmpty({ title: "Aucune séance", text: "Tes progrès apparaîtront ici après ta première séance.", href: "#/home", action: "Voir la séance du jour" })}`; return; }
  const noVolume = !(Number(stats.totalVolume) > 0);
  container.innerHTML = `${renderProgressTabs("stats")}
    <div class="block"><div class="stats"><div class="stat"><span class="stat-value">${stats.totalSessions}</span><span class="stat-label">${stats.totalSessions > 1 ? "Séances" : "Séance"}</span></div><div class="stat"><span class="stat-value">${formatMinutes(stats.totalMinutes)}</span><span class="stat-label">Temps total</span></div><div class="stat"><span class="stat-value">${volumeLabel(stats.totalVolume, unit)}</span><span class="stat-label">Volume</span></div><div class="stat"><span class="stat-value">${stats.streak}</span><span class="stat-label">${stats.streak > 1 ? "Jours de suite" : "Jour de suite"}</span></div></div></div>
    ${noVolume ? '<p class="muted section">Le volume apparaît quand tu enregistres des charges.</p>' : `<section class="block"><h2>Volume par semaine</h2>${renderBarChart(stats.weeklyProgression, { format: (value) => volumeLabel(value, unit) })}</section><section class="block"><h2>Volume par mois</h2>${renderBarChart(stats.annualProgression, { format: (value) => volumeLabel(value, unit) })}</section>`}
    <section class="block"><h2>Muscles les plus travaillés</h2>${stats.muscleGroups.length ? `<ul class="list">${stats.muscleGroups.map((group) => { const family = familyOfGroup(group.group); return `<li class="row"><span class="row-main"><span class="tag fam-tag fam-${family}">${escapeHtml(group.group)}</span><span class="row-sub">${Math.round(group.percent * 100)} %</span><span class="meter fam fam-${family}"><span style="transform: scaleX(${Math.max(0, Math.min(1, group.percent))})"></span></span></span></li>`; }).join("")}</ul>` : '<p class="muted">Aucune donnée musculaire.</p>'}</section>
    <section class="block"><h2>Exercices les plus faits</h2>${stats.topExercises.length ? `<ul class="list">${stats.topExercises.map((exercise) => `<li class="row"><span class="row-main"><span class="row-title">${escapeHtml(exercise.name)}</span><span class="tags">${exerciseTag(exercise.name)}</span></span><span class="row-value">${`${exercise.count} fois`}</span></li>`).join("")}</ul>` : '<p class="muted">Aucun exercice enregistré.</p>'}</section>`;
}
