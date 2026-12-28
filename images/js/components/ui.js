/** ui.js — Petits morceaux d'interface partagés entre les pages. */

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

