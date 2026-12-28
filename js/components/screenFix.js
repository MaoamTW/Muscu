/**
 * screenFix.js — Bas de l'écran sur iPhone (app installée).
 * -----------------------------------------------------------------------
 * Sur une page courte, iOS croit l'écran plus petit (de la hauteur de l'heure) :
 * la barre d'onglets remonte et laisse un bloc vide dessous. On mesure l'écart
 * réel et on le donne au CSS (--gap). Il vaut 0 partout ailleurs.
 */
const MAX_GAP = 120; // au-delà, ce n'est pas ce défaut

let probe = null;

export function fixScreen() {
  const installed = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const upright = matchMedia("(orientation: portrait)").matches;
  const gap = installed && upright ? window.screen.height - probe.getBoundingClientRect().bottom : 0;
  document.documentElement.style.setProperty("--gap", `${gap > 0 && gap < MAX_GAP ? gap : 0}px`);
}

export function initScreenFix() {
  probe = document.createElement("div");
  probe.className = "screen-probe";
  document.body.append(probe);
  fixScreen();
  window.addEventListener("resize", fixScreen);
  window.addEventListener("pageshow", fixScreen);
}
