/**
 * stretch.js — Photo élastique : quand on tire la page vers le bas (iPhone), la
 * photo du haut s'agrandit pour remplir l'espace au lieu de laisser un bloc noir.
 */
const PHOTOS = ".scene, .goal-photo, .topbar.is-root .topbar-photo";

let pulled = false;

function stretch() {
  const pull = Math.max(0, -window.scrollY); // négatif seulement pendant l'effet élastique
  if (!pull && !pulled) return;
  pulled = pull > 0;
  document.querySelectorAll(PHOTOS).forEach((photo) => {
    photo.style.transform = pull && photo.offsetHeight ? `scale(${(photo.offsetHeight + pull) / photo.offsetHeight})` : "";
  });
}

export function initStretch() {
  window.addEventListener("scroll", stretch, { passive: true });
}
