/** barChart.js — Barres qui poussent, à toucher pour lire la valeur. */
import { escapeHtml } from "../units.js";

/** points : [{ label, name, value }]. La dernière barre est la période en cours. */
export function renderBarChart(points, format) {
  const max = Math.max(1, ...points.map((point) => point.value));
  return `
    <div class="bars" role="group">
      ${points
        .map(
          ({ label, name, value }, index) => `
        <button type="button" class="bar ${value ? "" : "is-empty"}" data-bar="${index}" aria-pressed="false" aria-label="${escapeHtml(`${name} : ${format(value)}`)}">
          <span class="bar-track"><span class="bar-fill" style="--size:${(value / max).toFixed(3)};--rank:${index}"></span></span>
          <span class="bar-label">${escapeHtml(label)}</span>
        </button>`
        )
        .join("")}
    </div>
  `;
}
