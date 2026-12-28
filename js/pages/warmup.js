/**
 * warmup.js — Échauffement guidé (~15 min), à faire quand on veut.
 */
import { dbGetAll } from "../db.js";
import { getProfile } from "../state.js";
import { ensureProgramForObjective } from "../engine/programGenerator.js";
import { recommendedDayIndex } from "../engine/nextDay.js";
import { generateWarmup } from "../engine/warmupGenerator.js";
import { vibrate } from "../components/haptics.js";
import { playEndSound, playTickSound } from "../components/sound.js";
import { formatTime } from "../components/restTimer.js";
import { setWakeLock } from "../components/wakeLock.js";
import { navigateTo } from "../router.js";
import { hasActiveSession } from "./sessionActive.js";
import { renderDrawingButton } from "../components/drawing.js";

const LAST_SECONDS = 10;

let interval = null;

/** Dessins des mouvements conseillés pour une étape. */
const renderExamples = ({ examples = [] }) =>
  examples.length ? `<div class="warmup-examples">${examples.map((name) => renderDrawingButton(name, false, name)).join("")}</div>` : "";

/** Arrête l'échauffement en cours (appelé aussi quand on quitte la page). */
export function stopWarmup() {
  if (interval === null) return;
  clearInterval(interval);
  interval = null;
  setWakeLock(hasActiveSession());
}

export async function render(container) {
  const profile = await getProfile();
  if (!profile.objective) {
    navigateTo("onboarding");
    return;
  }
  const program = await ensureProgramForObjective(profile.objective);
  const day = program.days[recommendedDayIndex(program, await dbGetAll("sessions"))];
  const blocks = generateWarmup(program, day).blocks.map((b) => ({ ...b, name: b.name.replace(" — ", " : ") }));

  container.innerHTML = `
    <p class="muted">Pour préparer ton corps et limiter le risque de blessure. Les étapes s'enchaînent toutes seules.</p>
    <ol class="list section">
      ${blocks
        .map(
          (b) => `
        <li class="row">
          <div class="row-main"><span class="row-title">${b.name}</span>${renderExamples(b)}</div>
          <span class="row-value">${Math.round(b.durationSeconds / 60)} min</span>
        </li>`
        )
        .join("")}
    </ol>
    <div class="section"><button class="btn btn-primary" id="start-warmup">Commencer</button></div>
  `;
  container.querySelector("#start-warmup").addEventListener("click", () => run(container, blocks));
}

/**
 * Enchaîne les étapes. L'étape en cours est déduite de l'heure : l'enchaînement
 * reste juste même si le téléphone s'est verrouillé entre-temps.
 */
function run(container, blocks) {
  let index = 0;
  let endsAt = Date.now() + blocks[0].durationSeconds * 1000;
  let shownSeconds = null;

  const finish = () => {
    stopWarmup();
    container.innerHTML = `
      <section class="panel">
        <h2>Échauffement terminé</h2>
        <p class="muted">Tu peux commencer ta séance.</p>
        <div class="actions section"><a class="btn btn-primary" href="#/home">Voir ma séance</a></div>
      </section>
    `;
  };

  const showBlock = () => {
    shownSeconds = null;
    container.innerHTML = `
      <section class="panel is-warmup">
        <p class="muted">Étape ${index + 1} sur ${blocks.length}</p>
        <h2>${blocks[index].name}</h2>
        ${renderExamples(blocks[index])}
        <div class="countdown" role="timer"></div>
        <div class="rest-timer-track"><div class="rest-timer-fill"></div></div>
        <div class="actions section">
          <button class="btn btn-primary" id="next-block">${index + 1 < blocks.length ? "Étape suivante" : "Terminer"}</button>
        </div>
      </section>
    `;
    container.querySelector("#next-block").addEventListener("click", () => {
      index += 1;
      if (index >= blocks.length) return finish();
      endsAt = Date.now() + blocks[index].durationSeconds * 1000;
      showBlock();
    });
    tick();
  };

  const tick = () => {
    const now = Date.now();
    if (now >= endsAt) {
      if (now - endsAt < 5000) {
        playEndSound();
        vibrate("end");
      }
      while (now >= endsAt) {
        index += 1;
        if (index >= blocks.length) return finish();
        endsAt += blocks[index].durationSeconds * 1000;
      }
      return showBlock();
    }
    const seconds = Math.ceil((endsAt - now) / 1000);
    if (seconds === shownSeconds) return;
    shownSeconds = seconds;
    container.querySelector(".countdown").textContent = formatTime(seconds);
    if (seconds <= LAST_SECONDS) playTickSound(); // 15 minutes : le tic n'accompagne que la fin
    container.querySelector(".rest-timer-fill").style.transform = `scaleX(${seconds / blocks[index].durationSeconds})`;
  };

  setWakeLock(true);
  clearInterval(interval);
  interval = setInterval(tick, 250);
  showBlock();
  window.scrollTo(0, 0);
}
