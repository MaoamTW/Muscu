/**
 * stats.js — Progrès, résumé : la semaine, les muscles qui s'allument, le prochain
 * palier et les charges qui montent.
 */
import { dbGetAll } from "../db.js";
import { getProfile } from "../state.js";
import { getProgramForObjective } from "../engine/programGenerator.js";
import { weeklyGoal } from "../engine/weekPlan.js";
import { sessionsThisWeek, topExercises } from "../engine/statsEngine.js";
import { activity, lastRecord, loadHistory, milestones, musclesWorked, weekStreak } from "../engine/progressEngine.js";
import { renderBarChart } from "../components/barChart.js";
import { renderBodyHeat } from "../components/bodyFigure.js";
import { openDrawing, renderMuscles } from "../components/drawing.js";
import { renderEmpty, renderProgressTabs, plural } from "../components/ui.js";
import { escapeHtml, formatMinutes, formatWeight, fromKg } from "../units.js";

const RECENT_RECORD_DAYS = 7;
const RING = 2 * Math.PI * 42;

/** Gros poids lisible : "800 kg", puis "1,2 t". */
function volumeLabel(kg, unit) {
  const value = Math.round(fromKg(kg, unit));
  if (unit === "kg" && value >= 1000) return `${(value / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} t`;
  return `${value.toLocaleString("fr-FR")} ${unit}`;
}

export async function render(container) {
  const [sessions, profile] = await Promise.all([dbGetAll("sessions"), getProfile()]);
  const unit = profile.unit === "lb" ? "lb" : "kg";
  if (!sessions.length) {
    container.innerHTML = `${renderProgressTabs("stats")}${renderEmpty({ title: "Aucune séance", text: "Tes progrès apparaîtront ici après ta première séance.", href: "#/program", action: "Voir mon programme" })}`;
    return;
  }
  sessions.sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt));
  const program = await getProgramForObjective(profile.objective);
  const goal = program ? weeklyGoal(program) : 3;
  const history = loadHistory(sessions);
  const steps = milestones(sessions);

  container.innerHTML = `
    ${renderProgressTabs("stats")}
    <div class="progress-page">
      ${renderWeek(sessions, goal, steps, lastRecord(history), unit)}
      ${renderTotals(sessions, steps, unit)}
      <section class="block body-heat">
        <h2>Ton corps s'allume</h2>
        <div id="heat"></div>
        <div class="segments" role="group" aria-label="Période"><button data-days="7">7 jours</button><button data-days="30">30 jours</button></div>
      </section>
      ${renderSteps(steps, unit)}
      ${renderLoads(history, unit)}
      <section class="block">
        <h2>${steps.weight.value ? "Poids soulevé" : "Séries faites"}</h2>
        <p class="chart-value" id="chart-value" aria-live="polite"></p>
        <div id="chart"></div>
        <div class="segments" role="group" aria-label="Période du graphique"><button data-period="week">Semaines</button><button data-period="month">Mois</button></div>
      </section>
      ${renderFavourites(sessions)}
    </div>
  `;

  const choose = (selector, button) =>
    container.querySelectorAll(selector).forEach((item) => {
      item.classList.toggle("is-active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });

  const showHeat = (button) => {
    choose("[data-days]", button);
    container.querySelector("#heat").innerHTML = renderHeat(musclesWorked(sessions, Number(button.dataset.days)), profile.bodyModel === "female" ? "female" : "male");
  };
  container.querySelectorAll("[data-days]").forEach((button) => button.addEventListener("click", () => showHeat(button)));
  showHeat(container.querySelector('[data-days="7"]'));

  const useSets = !steps.weight.value;
  const format = (value) => (useSets ? plural(Math.round(value), "série") : volumeLabel(value, unit));
  const showChart = (button) => {
    choose("[data-period]", button);
    const points = activity(sessions, button.dataset.period, useSets);
    const chart = container.querySelector("#chart");
    chart.innerHTML = renderBarChart(points, format);
    const read = (index) => {
      chart.querySelectorAll("[data-bar]").forEach((bar, i) => bar.setAttribute("aria-pressed", String(i === index)));
      container.querySelector("#chart-value").innerHTML = `<strong>${format(points[index].value)}</strong><span>${points[index].name}</span>`;
    };
    chart.querySelectorAll("[data-bar]").forEach((bar) => bar.addEventListener("click", () => read(Number(bar.dataset.bar))));
    // Ouvre sur la période en cours, ou la dernière active si celle-ci vient de commencer.
    read(points.at(-1).value ? points.length - 1 : Math.max(0, points.findLastIndex((point) => point.value)));
  };
  container.querySelectorAll("[data-period]").forEach((button) => button.addEventListener("click", () => showChart(button)));
  showChart(container.querySelector('[data-period="week"]'));

  container.addEventListener("click", (event) => {
    const row = event.target.closest("[data-exercise]");
    if (row) openDrawing(row.dataset.exercise, { goal: row.dataset.goal, from: row.querySelector(".muscles-art") });
  });
}

/* ---------- La semaine ---------- */

/** Une phrase utile, la plus réjouissante d'abord. */
function headline(sessions, done, goal, steps, record, unit) {
  const days = record ? (Date.now() - Date.parse(record.date)) / 864e5 : Infinity;
  if (days < RECENT_RECORD_DAYS) return `Nouveau record : ${escapeHtml(record.name)}, ${formatWeight(record.weight, unit)}`;
  if (done >= goal) return "Objectif de la semaine atteint. Le repos compte aussi.";
  const { next, value } = steps.sessions;
  if (next && next - value === 1) return `Plus qu'une séance pour ton palier des ${next}`;
  const left = goal - done;
  return done ? `Encore ${plural(left, "séance")} pour finir ta semaine` : "Une première séance et la semaine est lancée";
}

function renderWeek(sessions, goal, steps, record, unit) {
  const done = sessionsThisWeek(sessions).length;
  const streak = weekStreak(sessions);
  const part = RING / goal;
  const gap = goal > 1 ? 7 : 0;
  return `
    <section class="week-hero">
      <div class="week-ring" role="img" aria-label="${done} séance${done > 1 ? "s" : ""} sur ${goal} cette semaine">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          ${Array.from({ length: goal }, (_, i) => `<circle class="${i < done ? "is-done" : ""}" cx="50" cy="50" r="42" style="--rank:${i};--length:${(part - gap).toFixed(2)};stroke-dasharray:${(part - gap).toFixed(2)} ${RING.toFixed(2)};transform:rotate(${((i * 360) / goal - 90).toFixed(2)}deg)" />`).join("")}
        </svg>
        <p><strong>${done}</strong><span>sur ${goal}</span></p>
      </div>
      <div class="week-copy">
        <h2>Cette semaine</h2>
        <p>${headline(sessions, done, goal, steps, record, unit)}</p>
        <p class="week-streak"><span class="icon icon-warmup"></span>${streak ? `${plural(streak, "semaine")} de suite` : "Ta série repart à la prochaine séance"}</p>
      </div>
    </section>
  `;
}

function renderTotals(sessions, steps, unit) {
  const minutes = sessions.reduce((sum, s) => sum + (s.durationSeconds || 0), 0) / 60;
  const items = [
    [sessions.length.toLocaleString("fr-FR"), sessions.length > 1 ? "séances" : "séance"],
    [formatMinutes(minutes), "d'entraînement"],
    [steps.weight.value ? volumeLabel(steps.weight.value, unit) : "0 kg", "soulevés"],
  ];
  return `<ul class="totals">${items.map(([value, label]) => `<li><strong>${value}</strong><span>${label}</span></li>`).join("")}</ul>`;
}

/* ---------- Les muscles ---------- */

function renderHeat({ levels, top, forgotten }, model) {
  return `
    <div class="heat-figures">${renderBodyHeat(model, "face", levels)}${renderBodyHeat(model, "dos", levels)}</div>
    <p class="heat-top">${top ? `Le plus travaillé : <strong>${top.label}</strong>, ${plural(top.sets, "série")}` : "Rien sur cette période. Une séance, et il se rallume."}</p>
    <a class="heat-next" href="#/body/${forgotten.zone}">
      <span class="icon icon-target"></span>
      <span>${forgotten.never ? `Et si tu réveillais ${forgotten.label}\u00a0?` : `À renforcer : ${forgotten.label}`}</span>
      <span class="icon icon-chevron"></span>
    </a>
  `;
}

/* ---------- Les paliers ---------- */

const meter = (progress) => `<span class="meter"><span style="--size:${Math.max(0.02, Math.min(1, progress)).toFixed(3)}"></span></span>`;

function renderSteps({ sessions, weight }, unit) {
  // Quatre médailles : les dernières gagnées, puis les suivantes.
  const start = Math.max(0, Math.min(sessions.reached - 2, sessions.steps.length - 4));
  const medals = sessions.steps.slice(start, start + 4);
  return `
    <section class="block">
      <h2>Prochains paliers</h2>
      <ol class="medals">
        ${medals.map((step) => `<li class="${sessions.value >= step ? "is-won" : step === sessions.next ? "is-next" : ""}"><span class="medal"><b>${step}</b></span><span>${sessions.value >= step ? "Gagné" : `séance${step > 1 ? "s" : ""}`}</span></li>`).join("")}
      </ol>
      ${sessions.next ? `<div class="step"><p><strong>${sessions.next} séances</strong><span>encore ${sessions.next - sessions.value}</span></p>${meter(sessions.progress)}</div>` : ""}
      ${weight.value && weight.next ? `
        <div class="step">
          <p><strong>Le poids d'${escapeHtml(weight.nextLabel)}</strong><span>encore ${volumeLabel(weight.next - weight.value, unit)}</span></p>
          ${meter(weight.progress)}
          ${weight.reachedLabel ? `<p class="muted small">Tu as déjà soulevé environ ${escapeHtml(weight.reachedLabel)}.</p>` : ""}
        </div>` : ""}
    </section>
  `;
}

/* ---------- Les charges ---------- */

/** Petite courbe des charges, séance après séance. */
function sparkline(points) {
  const values = points.slice(-10).map((point) => point.weight);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const spots = values.map((value, i) => [(i / Math.max(1, values.length - 1)) * 68 + 4, high === low ? 14 : 24 - ((value - low) / (high - low)) * 20]);
  return `<svg class="spark" viewBox="0 0 76 28" aria-hidden="true"><polyline pathLength="1" points="${spots.map((spot) => spot.map((n) => n.toFixed(1)).join(",")).join(" ")}" /><circle cx="${spots.at(-1)[0].toFixed(1)}" cy="${spots.at(-1)[1].toFixed(1)}" r="3" /></svg>`;
}

function renderLoads(history, unit) {
  const rising = history.filter((item) => item.gain > 0).sort((a, b) => b.gain / b.first - a.gain / a.first).slice(0, 4);
  if (!rising.length) {
    return history.length ? `<section class="block"><h2>Tes charges</h2><p class="muted">Refais un exercice avec un peu plus lourd : ta courbe commencera ici.</p></section>` : "";
  }
  return `
    <section class="block">
      <h2>Tes charges montent</h2>
      <ul class="loads">
        ${rising.map(({ name, points, first, best, gain }) => `
          <li>
            <button type="button" data-exercise="${escapeHtml(name)}" data-goal="${escapeHtml(`Ton record : ${formatWeight(best, unit)}`)}">
              ${renderMuscles(name)}
              <span class="load-copy"><strong>${escapeHtml(name)}</strong><span>${formatWeight(first, unit)} au début, ${formatWeight(best, unit)} maintenant</span></span>
              <span class="load-gain">${sparkline(points)}<b>+ ${formatWeight(gain, unit)}</b></span>
            </button>
          </li>`).join("")}
      </ul>
    </section>
  `;
}

function renderFavourites(sessions) {
  return `
    <section class="block">
      <h2>Tes exercices préférés</h2>
      <ol class="favourites">
        ${topExercises(sessions, 6).map(({ name, count }) => `
          <li><button type="button" data-exercise="${escapeHtml(name)}" data-goal="">${renderMuscles(name)}<strong>${escapeHtml(name)}</strong><span>${count} fois</span></button></li>`).join("")}
      </ol>
    </section>
  `;
}
