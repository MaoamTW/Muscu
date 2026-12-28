/**
 * stretch.js — Photos du haut, fluides quand on tire ou fait défiler la page.
 * -----------------------------------------------------------------------
 * L'iPhone ne dessine rien au-dessus du haut de la page : une photo qui bouge
 * avec elle laisse un bloc noir. Toutes les photos sont donc fixes (CSS). Ici,
 * elles grandissent quand on tire et s'effacent quand le contenu passe dessus.
 */
const PHOTOS = ".scene, .goal-photo, .program-photo";
const FADE_DISTANCE = 0.6; // part de la hauteur de la photo à défiler pour qu'elle disparaisse

function update() {
  const y = window.scrollY; // négatif pendant l'effet élastique de l'iPhone
  document.body.classList.toggle("is-scrolled", y > 8); // l'en-tête ne se fonce que si du contenu passe dessous
  document.querySelectorAll(PHOTOS).forEach((photo) => {
    const height = photo.offsetHeight || 1;
    photo.style.transform = y < 0 ? `scale(${(height - y) / height})` : "";
    photo.style.opacity = y > 0 ? String(Math.max(0, 1 - y / (height * FADE_DISTANCE))) : "";
  });
}

export function initStretch() {
  window.addEventListener("scroll", update, { passive: true });
}
