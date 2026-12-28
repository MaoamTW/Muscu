/** ui.js — Petits morceaux d'interface partagés entre les pages. */
import { escapeHtml } from "../units.js";

const PROGRESS_PAGES = [
  ["stats", "Résumé"],
  ["history", "Séances"],
  ["records", "Records"],
];

/** Sous-navigation de l'onglet Progrès. */
export function renderProgressTabs(current) {
  return `
    <nav class="segments" aria-label="Progrès">
      ${PROGRESS_PAGES.map(
        ([route, label]) => `<a href="#/${route}" class="${route === current ? "is-active" : ""}" ${route === current ? 'aria-current="page"' : ""}>${label}</a>`
      ).join("")}
    </nav>
  `;
}

/** État vide : photo, titre, phrase et une action (texte déjà échappé). */
export function renderEmpty({ title, text, href, action }) {
  return `
    <div class="empty section">
      <img class="empty-photo" src="images/salle.webp" alt="" />
      <h2>${title}</h2>
      <p>${text}</p>
      ${action ? `<a class="btn btn-primary" href="${href}">${action}</a>` : ""}
    </div>
  `;
}

export function plural(count, word, plural = `${word}s`) {
  return `${count} ${count > 1 ? plural : word}`;
}

/**
 * Boutons "Voir la vidéo" et "Voir la photo" d'un exercice : recherche externe, car héberger ces
 * images poserait un problème de droits. zone (ex : "Fessiers") précise la recherche.
 */
export function renderExerciseLinks(name, zone = "") {
  const query = (text) => encodeURIComponent(`${name} ${zone} ${text}`.replace(/\s+/g, " "));
  const link = (href, icon, label) =>
    `<a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${label} : ${escapeHtml(name)}"><span class="icon icon-${icon}"></span>${label}</a>`;
  return `<div class="show-how">${
    link(`https://www.youtube.com/results?search_query=${query("exercice musculation technique")}`, "video", "Voir la vidéo") +
    link(`https://www.google.com/search?tbm=isch&q=${query("exercice musculation position")}`, "photo", "Voir la photo")
  }</div>`;
}
