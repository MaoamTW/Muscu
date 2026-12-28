/** bodyFigure.js — Corps 3D (image) recouvert de ses zones musculaires (SVG). */
import { bestView, ZONES, zonesFor } from "../data/bodyZones.js";
import { familyOfGroup } from "../data/families.js";

export const zoneFamily = (id) => familyOfGroup(ZONES[id].group);

const picture = (model, view) => `<image href="images/corps/${model}-${view}.webp" width="800" height="1400" />`;

/** Corps entier : chaque muscle est un lien vers sa page. */
export function renderBodyMap(model, view) {
  return `
    <svg class="body-map" viewBox="20 0 760 1400" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${model === "female" ? "Femme" : "Homme"}, vue de ${view}">
      ${picture(model, view)}
      ${zonesFor(model, view)
        .map(({ id, label, d }) => `<a href="#/body/${id}" class="zone fam-${zoneFamily(id)}" aria-label="${label}"><path d="${d}" /></a>`)
        .join("")}
    </svg>
  `;
}

/** Gros plan sur une zone, déjà colorée. */
export function renderBodyCloseUp(model, zoneId) {
  const { view, centerY } = bestView(zoneId, model);
  const zone = zonesFor(model, view).find(({ id }) => id === zoneId);
  return `
    <svg class="body-closeup" viewBox="90 ${Math.round(centerY - 215)} 620 430" aria-hidden="true">
      ${picture(model, view)}
      <g class="zone is-selected fam-${zoneFamily(zoneId)}"><path d="${zone.d}" /></g>
    </svg>
  `;
}
