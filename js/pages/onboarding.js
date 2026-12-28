import { OBJECTIVE_GROUPS, findObjectiveById } from "../data/objectives.js";
import { getProfile, updateProfile } from "../state.js";
import { navigateTo } from "../router.js";
import { showToast } from "../components/toast.js";
import { generateProgram } from "../engine/programGenerator.js";
import { parseNumber, toKg, weightInputValue, escapeHtml } from "../units.js";

export async function render(container, param) {
  const profile = await getProfile(); let selected = profile.objective; const unit = profile.unit === "lb" ? "lb" : "kg"; const firstLaunch = !profile.objective;
  const title = firstLaunch ? "h1" : "h2";
  container.innerHTML = `${firstLaunch ? '<div class="welcome"><img src="images/salle.webp" alt="" /></div>' : ""}<section><${title}>Quel est ton objectif ?</${title}><p class="muted">Ton programme est créé à partir de ton choix. Ton poids sert à estimer tes premières charges.</p></section><div class="field section"><label for="body-weight">Ton poids (${unit})</label><input class="input" id="body-weight" type="text" inputmode="decimal" autocomplete="off" value="${weightInputValue(profile.bodyWeightKg, unit)}" /></div>${OBJECTIVE_GROUPS.map((group, index) => `<section class="section"><h2>${index === 0 ? "Par résultat" : "Par zone du corps"}</h2><div class="choice">${group.items.map((item) => `<button type="button" data-objective="${escapeHtml(item.id)}" aria-pressed="${selected === item.id}" class="${selected === item.id ? "is-selected" : ""}">${escapeHtml(item.label)}</button>`).join("")}</div></section>`).join("")}<div class="sticky-action"><button class="btn btn-primary" id="confirm-objective" ${selected ? "" : "disabled"}>${firstLaunch ? "Créer mon programme" : "Changer de programme"}</button></div>`;
  container.querySelectorAll("[data-objective]").forEach((button) => button.addEventListener("click", () => { selected = button.dataset.objective; container.querySelectorAll("[data-objective]").forEach((item) => { const active = item === button; item.classList.toggle("is-selected", active); item.setAttribute("aria-pressed", String(active)); }); container.querySelector("#confirm-objective").disabled = false; }));
  container.querySelector("#confirm-objective").addEventListener("click", async () => { const weight = parseNumber(container.querySelector("#body-weight").value); const bodyWeightKg = weight === null || weight === "" ? null : toKg(weight, unit); if (bodyWeightKg === null || bodyWeightKg < 30 || bodyWeightKg > 250) return showToast("Entre un poids entre 30 et 250 kg"); const objective = findObjectiveById(selected); if (!objective) return; await updateProfile({ objective: selected, objectiveLabel: objective.label, bodyWeightKg }); await generateProgram(selected); showToast("Programme créé"); navigateTo("home"); });
}
