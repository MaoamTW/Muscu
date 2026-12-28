/**
 * onboarding.js — Création du programme : prénom, poids, objectif.
 * Sert au premier lancement et quand on change d'objectif ensuite.
 */
import { OBJECTIVE_GROUPS, findObjectiveById } from "../data/objectives.js";
import { getProfile, updateProfile } from "../state.js";
import { navigateTo } from "../router.js";
import { showToast } from "../components/toast.js";
import { generateProgram } from "../engine/programGenerator.js";
import { parseNumber, toKg, weightInputValue, escapeHtml } from "../units.js";

const MIN_KG = 30, MAX_KG = 250;

export async function render(container) {
  const profile = await getProfile();
  const unit = profile.unit === "lb" ? "lb" : "kg";
  const firstLaunch = !profile.objective;
  let selected = profile.objective;

  const [results, zones] = OBJECTIVE_GROUPS;
  container.innerHTML = `
    <div class="goal">
      <div class="goal-photo" aria-hidden="true"><img src="images/objectif.webp" alt="" /></div>
      <div class="goal-top">
        ${firstLaunch ? "" : `<a class="back" href="#/program"><span class="icon icon-chevron"></span>Programme</a>`}
        <div class="goal-heading">
          <h1>Quel est ton objectif ?</h1>
          <p>Ton programme est créé à partir de ton choix. Ton poids sert à estimer tes premières charges.</p>
        </div>
      </div>
      <form id="goal-form" novalidate>
        ${renderField({
          id: "first-name", label: "Ton prénom", icon: "user", placeholder: "Ex. : Mao", value: escapeHtml(profile.firstName || ""),
          attributes: 'autocomplete="given-name" autocapitalize="words" maxlength="30" enterkeyhint="next"',
        })}
        ${renderField({
          id: "body-weight", label: `Ton poids (${unit})`, icon: "weight", placeholder: unit === "lb" ? "Ex. : 155" : "Ex. : 70", value: weightInputValue(profile.bodyWeightKg, unit),
          attributes: 'inputmode="decimal" autocomplete="off" enterkeyhint="done"',
        })}
        <section class="goal-group" aria-labelledby="goal-results">
          <h2 id="goal-results">Par résultat</h2>
          <div class="choice">${results.items.map((item) => renderChoice(item, selected, `<span class="icon icon-goal-${item.id}"></span>`)).join("")}</div>
        </section>
        <section class="goal-group" aria-labelledby="goal-zones">
          <h2 id="goal-zones">Par zone du corps</h2>
          <div class="choice is-zones">${zones.items.map((item) => renderChoice(item, selected, `<img src="images/zones/${item.id}.webp" alt="" width="240" height="280" />`)).join("")}</div>
        </section>
        <div class="sticky-action goal-action">
          <p class="field-error" id="objective-error" role="alert" hidden></p>
          <button class="btn btn-primary btn-goal" id="confirm-objective" type="submit"><span class="icon icon-bolt"></span>${firstLaunch ? "Créer mon programme" : "Changer de programme"}</button>
        </div>
      </form>
    </div>`;

  const form = container.querySelector("#goal-form");
  const nameInput = form.querySelector("#first-name");
  const weightInput = form.querySelector("#body-weight");
  const button = form.querySelector("#confirm-objective");
  const choices = [...form.querySelectorAll("[data-objective]")];

  const setError = (id, message) => {
    const error = form.querySelector(`#${id}-error`);
    error.textContent = message;
    error.hidden = !message;
    const input = form.querySelector(`#${id}`);
    if (input) input.setAttribute("aria-invalid", String(Boolean(message)));
  };

  nameInput.addEventListener("input", () => setError("first-name", ""));
  weightInput.addEventListener("input", () => setError("body-weight", ""));
  // « Entrée » dans le prénom passe au poids, dans le poids ferme le clavier : le programme ne se crée qu'avec le bouton.
  nameInput.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); weightInput.focus(); } });
  weightInput.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); weightInput.blur(); } });

  choices.forEach((choice) => choice.addEventListener("click", () => {
    selected = choice.dataset.objective;
    choices.forEach((item) => {
      item.classList.toggle("is-selected", item === choice);
      item.setAttribute("aria-pressed", String(item === choice));
    });
    setError("objective", "");
  }));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;

    const firstName = nameInput.value.trim().replace(/\s+/g, " ");
    const weight = parseNumber(weightInput.value);
    const bodyWeightKg = weight === null || weight === "" ? null : toKg(weight, unit);
    const objective = findObjectiveById(selected);
    const weightOk = bodyWeightKg !== null && bodyWeightKg >= MIN_KG && bodyWeightKg <= MAX_KG;

    setError("first-name", firstName ? "" : "Écris ton prénom");
    setError("body-weight", weightOk ? "" : `Entre un poids entre ${unit === "lb" ? "67 et 551 lb" : `${MIN_KG} et ${MAX_KG} kg`}`);
    setError("objective", objective ? "" : "Choisis un résultat ou une zone du corps");
    if (!firstName) return nameInput.focus();
    if (!weightOk) return weightInput.focus();
    if (!objective) return form.querySelector(".goal-group").scrollIntoView({ block: "start" });

    button.disabled = true; // évite une double création
    try {
      await generateProgram(selected);
      await updateProfile({ firstName, bodyWeightKg, objective: selected, objectiveLabel: objective.label });
      showToast("Programme créé");
      navigateTo("home");
    } catch (error) {
      console.error(error);
      button.disabled = false;
      showToast("Le programme n'a pas pu être créé. Réessaie.");
    }
  });
}

function renderField({ id, label, icon, placeholder, value, attributes }) {
  return `
    <div class="field goal-field">
      <label for="${id}">${label}</label>
      <div class="goal-input"><span class="icon icon-${icon}"></span><input class="input" id="${id}" type="text" value="${value}" placeholder="${placeholder}" aria-describedby="${id}-error" ${attributes} /></div>
      <p class="field-error" id="${id}-error" role="alert" hidden></p>
    </div>`;
}

function renderChoice(item, selected, visual) {
  const active = selected === item.id;
  return `<button type="button" data-objective="${escapeHtml(item.id)}" aria-pressed="${active}" class="${active ? "is-selected" : ""}"><span class="choice-visual" aria-hidden="true">${visual}</span><span class="choice-text"><strong>${escapeHtml(item.label)}</strong><span>${escapeHtml(item.hint)}</span></span></button>`;
}
