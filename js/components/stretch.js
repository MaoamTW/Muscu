/**
 * stretch.js — Photo élastique : quand on tire la page vers le bas (iPhone), la
 * photo du haut s'agrandit pour remplir l'espace au lieu de laisser un bloc noir.
 * Les écrans sans photo ont une montagne fixe derrière eux (.app-backdrop).
 */
const PHOTOS = ".scene, .goal-photo, .topbar.is-root .topbar-photo";

let pulled = false;

function stretch() {
  document.body.classList.toggle("is-scrolled", window.scrollY > 8); // l'en-tête ne se fonce que si du contenu passe dessous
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
