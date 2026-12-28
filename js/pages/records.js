/** records.js — Progrès, records : la charge la plus lourde réussie sur chaque exercice. */
import { dbGetAll } from "../db.js";
import { getProfile } from "../state.js";
import { personalRecords } from "../engine/statsEngine.js";
import { openDrawing, renderMuscles } from "../components/drawing.js";
import { renderEmpty, renderProgressTabs } from "../components/ui.js";
import { escapeHtml, formatWeight } from "../units.js";
import { FAMILIES, familyOfExercise } from "../data/families.js";

const longDate = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export async function render(container) {
  const [sessions, profile] = await Promise.all([dbGetAll("sessions"), getProfile()]);
  const unit = profile.unit === "lb" ? "lb" : "kg";
  const records = personalRecords(sessions);
  if (!records.length) {
    container.innerHTML = `${renderProgressTabs("records")}${renderEmpty({ title: "Aucun record", text: "Tes records apparaîtront après tes premières séries réussies." })}`;
    return;
  }
  const latest = records.reduce((last, record) => (new Date(record.date) > new Date(last.date) ? record : last));
  const families = [...Object.keys(FAMILIES), "autre"]
    .map((id) => [id, records.filter((record) => familyOfExercise(record.exerciseName) === id)])
    .filter(([, items]) => items.length);

  container.innerHTML = `
    ${renderProgressTabs("records")}
    <div class="progress-page">
      <button type="button" class="record-hero" data-exercise="${escapeHtml(latest.exerciseName)}">
        ${renderMuscles(latest.exerciseName)}
        <span><small>Dernier record</small><strong>${formatWeight(latest.weight, unit)}</strong><span>${escapeHtml(latest.exerciseName)}, le ${longDate(latest.date)}</span></span>
      </button>
      ${families.map(([id, items]) => `
        <section class="block fam fam-${id}">
          <h2 class="fam-title">${id === "autre" ? "Autres" : FAMILIES[id].label}</h2>
          <ul class="loads">
            ${items.map((record) => `
              <li>
                <button type="button" data-exercise="${escapeHtml(record.exerciseName)}">
                  ${renderMuscles(record.exerciseName)}
                  <span class="load-copy"><strong>${escapeHtml(record.exerciseName)}</strong><span>${longDate(record.date)}</span></span>
                  <span class="row-value">${formatWeight(record.weight, unit)}</span>
                </button>
              </li>`).join("")}
          </ul>
        </section>`).join("")}
    </div>
  `;
  container.addEventListener("click", (event) => {
    const row = event.target.closest("[data-exercise]");
    if (row) openDrawing(row.dataset.exercise, { from: row.querySelector(".muscles-art") });
  });
}
