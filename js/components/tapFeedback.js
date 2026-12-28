/**
 * tapFeedback.js — Réponse à chaque appui sur un bouton ou un lien : un « toc » et une petite vibration.
 * Vrais appuis seulement : ni les glissements, ni les clics lancés par le code.
 */
import { playTapSound } from "./sound.js";
import { vibrate } from "./haptics.js";

/** Le réglage du son dans Profil fait déjà entendre un bip. */
const HAS_OWN_SOUND = "[data-sound]";

export function initTapFeedback() {
  document.addEventListener("click", (event) => {
    const target = event.isTrusted && event.target.closest("button, a[href], summary");
    if (!target) return;
    vibrate("tap");
    if (target.matches(HAS_OWN_SOUND)) return;
    if (target.matches(".tab")) playTapSound("tab", [...document.querySelectorAll(".tab")].indexOf(target));
    else if (target.matches(".back, .drawing-close")) playTapSound("back");
    else playTapSound(target.matches(".btn-primary") ? "main" : "tap");
  });
}
