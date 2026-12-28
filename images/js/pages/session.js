/** session.js — Page de la séance en cours. Sans séance active, retour à Aujourd'hui. */
import { navigateTo } from "../router.js";
import { hasActiveSession, renderActive } from "./sessionActive.js";

export async function render(container) {
  if (!hasActiveSession()) {
    navigateTo("home");
    return;
  }
  await renderActive(container);
}
