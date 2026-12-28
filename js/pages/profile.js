/**
 * profile.js — Onglet Profil : identité, informations, objectif, son, sauvegarde
 * et effacement des données.
 */
import { getProfile, updateProfile, clearProfileCache } from "../state.js";
import { exportAllData, importAllData, validateImport, dbResetAll } from "../db.js";
import { isMuted, playGoSound, setMuted } from "../components/sound.js";
import { showToast } from "../components/toast.js";
import { navigateTo } from "../router.js";
import { escapeHtml, parseNumber, toKg, weightInputValue } from "../units.js";
import { discardActiveSession } from "./sessionActive.js";
import { seedDefaultExercisesIfNeeded } from "../seed.js";

const LAST_EXPORT_KEY = "forge-last-export-at";
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MIN_KG = 30, MAX_KG = 250;

const dateTime = (iso) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const lastExport = () => {
  const date = localStorage.getItem(LAST_EXPORT_KEY);
  return date ? `Dernière sauvegarde : ${dateTime(date)}` : "Aucune sauvegarde faite sur cet appareil.";
};

/* ---------- Affichage ---------- */

/** Sélecteur à deux choix ("kg | lb", "Activé | Coupé"). options : [[valeur, texte]]. */
const renderSwitch = (name, label, options, current) => `
  <div class="segments" role="group" aria-label="${label}">
    ${options.map(([value, text]) => `<button type="button" data-${name}="${value}" class="${value === current ? "is-active" : ""}" aria-pressed="${value === current}">${text}</button>`).join("")}
  </div>`;

function choose(buttons, chosen) {
  buttons.forEach((button) => {
    button.classList.toggle("is-active", button === chosen);
    button.setAttribute("aria-pressed", String(button === chosen));
  });
}

function renderPage(profile, unit) {
  const firstName = profile.firstName || "";
  const [initial = ""] = firstName; // première lettre, accents compris
  return `
    <div class="profile">
      <div class="program-photo is-profile" aria-hidden="true"><img src="images/profil.webp" alt="" /></div>
      <header class="program-head"><h1>Profil</h1></header>

      <section class="block identity" aria-label="Ton identité">
        <span class="avatar" aria-hidden="true">${initial ? escapeHtml(initial.toLocaleUpperCase("fr-FR")) : `<span class="icon icon-user"></span>`}</span>
        <div><h2>${escapeHtml(firstName || "Ton prénom")}</h2><p class="muted">Ton espace personnel</p></div>
        <button type="button" class="edit-button" id="edit-profile" aria-label="Modifier mon profil"><span class="icon icon-pencil"></span></button>
      </section>

      <form class="block" id="profile-form" novalidate>
        <h2>Informations personnelles</h2>
        <div class="info-row">
          <span class="icon icon-user"></span><label for="first-name">Prénom</label>
          <input class="input" id="first-name" value="${escapeHtml(firstName)}" placeholder="Ton prénom" autocomplete="given-name" autocapitalize="words" maxlength="30" enterkeyhint="done" />
        </div>
        <div class="info-row">
          <span class="icon icon-weight"></span><label for="body-weight">Poids</label>
          <span class="input-unit"><input class="input" id="body-weight" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${weightInputValue(profile.bodyWeightKg, unit)}" aria-describedby="body-weight-unit" /><span id="body-weight-unit">${unit}</span></span>
        </div>
        <div class="info-row">
          <span class="icon icon-layers"></span><span>Unité</span>
          ${renderSwitch("unit", "Unité", [["kg", "kg"], ["lb", "lb"]], unit)}
        </div>
        <button class="btn btn-primary" id="save-profile" type="submit">Enregistrer</button>
      </form>

      <a class="block goal-card" href="#/onboarding">
        <span class="objective-icon"><span class="icon icon-goal-${profile.objective ?? "none"}"></span></span>
        <span><strong>Mon objectif</strong><span>${escapeHtml(profile.objectiveLabel || "Non défini")}</span></span>
        <span class="icon icon-chevron"></span>
      </a>

      <section class="block">
        <h2>Préférences</h2>
        <div class="setting">
          <span class="icon icon-bell"></span>
          <div><h3>Son</h3><p class="muted">Les bips, le tic du minuteur et les boutons.</p></div>
        </div>
        ${renderSwitch("sound", "Son", [["on", "Activé"], ["off", "Coupé"]], isMuted() ? "off" : "on")}
      </section>

      <section class="block">
        <h2>Sauvegarde des données</h2>
        <div class="setting">
          <span class="icon icon-cloud"></span>
          <p class="muted">Tes données restent sur ce téléphone. Exporte-les pour en garder une copie.</p>
        </div>
        <div class="actions-2">
          <button type="button" class="btn btn-outline" id="export-data"><span class="icon icon-export"></span>Exporter</button>
          <button type="button" class="btn btn-outline" id="import-data"><span class="icon icon-import"></span>Importer</button>
        </div>
        <input id="import-file" type="file" accept="application/json" hidden />
        <div id="import-panel"></div>
        <p class="muted last-export" id="last-export">${lastExport()}</p>
      </section>

      <section class="block is-danger">
        <div class="setting">
          <span class="icon icon-trash"></span>
          <div><h2>Effacer des données</h2><p class="muted">Supprime le profil, les séances et les records de ce téléphone. Tes fichiers exportés ne sont pas touchés.</p></div>
        </div>
        <button type="button" class="btn btn-danger" id="reset-data">Effacer les données</button>
      </section>
    </div>
  `;
}

/* ---------- Page ---------- */

export async function render(container) {
  const profile = await getProfile();
  container.innerHTML = renderPage(profile, profile.unit === "lb" ? "lb" : "kg");
  bindInformation(container, profile);
  bindSound(container);
  bindBackup(container);
  container.querySelector("#reset-data").addEventListener("click", resetEverything);
}

function bindInformation(container, profile) {
  const nameInput = container.querySelector("#first-name");
  const weightInput = container.querySelector("#body-weight");
  const unitButtons = container.querySelectorAll("[data-unit]");
  let unit = profile.unit === "lb" ? "lb" : "kg";
  // Poids gardé en kg : changer d'unité plusieurs fois ne l'arrondit jamais.
  let weightKg = profile.bodyWeightKg ?? "";

  container.querySelector("#edit-profile").addEventListener("click", () => {
    nameInput.focus({ preventScroll: true });
    nameInput.select();
    container.querySelector("#profile-form").scrollIntoView({ block: "center", behavior: "smooth" });
  });

  weightInput.addEventListener("input", () => {
    const value = parseNumber(weightInput.value);
    weightKg = value === null || value === "" ? value : toKg(value, unit);
  });

  unitButtons.forEach((button) => button.addEventListener("click", () => {
    unit = button.dataset.unit;
    choose(unitButtons, button);
    container.querySelector("#body-weight-unit").textContent = unit;
    if (weightKg !== null) weightInput.value = weightInputValue(weightKg, unit);
  }));

  container.querySelector("#profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (weightKg === null || (weightKg !== "" && (weightKg < MIN_KG || weightKg > MAX_KG))) {
      showToast("Entre un poids entre 30 et 250 kg");
      return;
    }
    await updateProfile({ firstName: nameInput.value.trim(), unit, bodyWeightKg: weightKg === "" ? null : weightKg });
    showToast("Profil enregistré");
    render(container);
  });
}

function bindSound(container) {
  const buttons = container.querySelectorAll("[data-sound]");
  buttons.forEach((button) => button.addEventListener("click", () => {
    setMuted(button.dataset.sound === "off");
    choose(buttons, button);
    playGoSound(); // fait entendre le résultat (rien si le son est coupé)
  }));
}

/* ---------- Sauvegarde ---------- */

function bindBackup(container) {
  container.querySelector("#export-data").addEventListener("click", async () => {
    try {
      if (!(await exportBackup())) return;
      localStorage.setItem(LAST_EXPORT_KEY, new Date().toISOString());
      container.querySelector("#last-export").textContent = lastExport();
      showToast("Sauvegarde créée");
    } catch (error) {
      console.error(error);
      showToast("La sauvegarde n'a pas pu être créée");
    }
  });

  const fileInput = container.querySelector("#import-file");
  container.querySelector("#import-data").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = ""; // permet de rechoisir le même fichier
    if (!file) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error("Ce fichier est trop lourd");
      const data = JSON.parse(await file.text());
      validateImport(data);
      showImportPanel(container, data);
    } catch (error) {
      showToast(error instanceof SyntaxError ? "Ce fichier n'est pas une sauvegarde Forge." : error.message);
    }
  });
}

/** Partage le fichier (iPhone) ou le télécharge. Renvoie false si l'utilisateur annule. */
async function exportBackup() {
  const name = `forge-sauvegarde-${new Date().toLocaleDateString("sv-SE")}.json`;
  const file = new File([JSON.stringify(await exportAllData(), null, 2)], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}

/** Rien n'est écrit tant que "Fusionner" ou "Remplacer" n'est pas choisi. */
function showImportPanel(container, data) {
  const panel = container.querySelector("#import-panel");
  const count = data.sessions?.length ?? 0;
  panel.innerHTML = `
    <div class="import-choice">
      <p><strong>${count} séance${count > 1 ? "s" : ""} dans ce fichier.</strong></p>
      <p class="muted">Fusionner ajoute les données manquantes. Remplacer efface les données de ce téléphone.</p>
      <button type="button" class="btn btn-primary" data-import="merge">Fusionner</button>
      <button type="button" class="btn btn-danger" data-import="replace">Remplacer</button>
      <button type="button" class="link" data-import="cancel">Annuler</button>
    </div>`;
  let running = false;
  panel.querySelectorAll("[data-import]").forEach((button) => button.addEventListener("click", async () => {
    const mode = button.dataset.import;
    if (running) return;
    if (mode === "cancel") {
      panel.innerHTML = "";
      return;
    }
    if (mode === "replace" && !window.confirm("Effacer les données de ce téléphone et les remplacer ?")) return;
    running = true; // protège du double appui
    try {
      await importAllData(data, mode);
      if (mode === "replace") discardActiveSession();
      await seedDefaultExercisesIfNeeded();
      clearProfileCache();
      showToast("Import réussi");
      navigateTo("home");
    } catch (error) {
      running = false;
      console.error(error);
      showToast("Import impossible. Tes données n'ont pas changé.");
    }
  }));
  panel.scrollIntoView({ block: "center", behavior: "smooth" });
}

async function resetEverything() {
  if (!window.confirm("Ton profil, tes séances et tes records seront supprimés de ce téléphone. Tu ne pourras pas revenir en arrière. Tes fichiers exportés ne sont pas touchés. Continuer ?")) return;
  await dbResetAll();
  discardActiveSession();
  localStorage.removeItem(LAST_EXPORT_KEY);
  await seedDefaultExercisesIfNeeded();
  clearProfileCache();
  showToast("Données effacées");
  navigateTo("onboarding");
}
