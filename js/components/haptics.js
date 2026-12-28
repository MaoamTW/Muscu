/**
 * haptics.js — Petites vibrations du téléphone.
 * -----------------------------------------------------------------------
 * Android : fonction de vibration du navigateur. iPhone : elle n'existe pas. Jusqu'à
 * iOS 26.4, cocher un interrupteur caché donne le petit « toc » du téléphone ; depuis
 * iOS 26.5, Apple l'a bloqué. Là où rien n'est possible, il ne se passe rien, sans erreur.
 */

/** Durées en ms (vibration, silence, vibration…), de la plus discrète à la plus forte. */
const PATTERNS = {
  tap: [12],
  slide: [20],
  count3: [60],
  count2: [100],
  count1: [160],
  go: [320],
  end: [200, 100, 200],
};
/** iPhone : la force ne se règle pas, on répète donc le « toc ». */
const TICKS = { tap: 1, slide: 1, count3: 1, count2: 2, count1: 3, go: 5, end: 4 };
const TICK_GAP_MS = 55;

let hiddenSwitch = null;

function tickIphone() {
  if (!hiddenSwitch) {
    const input = document.createElement("input");
    if (!("switch" in input)) return;
    input.type = "checkbox";
    input.setAttribute("switch", "");
    hiddenSwitch = document.createElement("label");
    hiddenSwitch.ariaHidden = "true";
    hiddenSwitch.style.display = "none";
    hiddenSwitch.append(input);
    document.head.append(hiddenSwitch);
  }
  hiddenSwitch.click();
}

/** kind : "tap", "slide", "count3", "count2", "count1", "go" ou "end". */
export function vibrate(kind) {
  if (navigator.vibrate) {
    navigator.vibrate(PATTERNS[kind]);
    return;
  }
  for (let i = 0; i < TICKS[kind]; i += 1) {
    if (i === 0) tickIphone();
    else window.setTimeout(tickIphone, i * TICK_GAP_MS);
  }
}
