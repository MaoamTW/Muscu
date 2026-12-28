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
    if (!event.isTrusted || !event.target.closest("button, a[href], summary")) return;
    vibrate("tap");
    if (!event.target.closest(HAS_OWN_SOUND)) playTapSound();
  });
}
