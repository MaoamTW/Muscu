/**
 * weekPlan.js — La semaine d'entraînement du programme : ce qui est fait, en cours et à faire.
 * -----------------------------------------------------------------------
 * Rien n'est inventé ni enregistré ici : tout vient du programme, des séances
 * faites cette semaine et de la rotation habituelle (nextDay.js).
 */
import { recommendedDayIndex } from "./nextDay.js";
import { sessionsThisWeek } from "./statsEngine.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Séances prévues par semaine : premier nombre de la fréquence ("3 à 4 séances / semaine" -> 3). */
export const weeklyGoal = (program) => Number(program.frequencyLabel?.match(/\d+/)?.[0]) || program.days.length;

function mondayOf(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
}

/** Numéro de la semaine depuis la création du programme (1 la première semaine). */
function weekNumber(program) {
  const start = Date.parse(program.generatedAt);
  if (Number.isNaN(start)) return 1;
  return Math.max(1, Math.round((mondayOf(new Date()) - mondayOf(start)) / WEEK_MS) + 1);
}

/**
 * @param {object} program
 * @param {object[]} sessions - toutes les séances enregistrées
 * @param {{objectiveId: string, dayName: string}|null} active - séance en cours
 * @returns {{ slots: {dayIndex: number, status: "done"|"current"|"todo", session?: object}[], next: number, goal: number, done: number, week: number }}
 *   next : rang de la séance en cours ou de la prochaine à faire (-1 si la semaine est finie).
 */
export function buildWeek(program, sessions, active) {
  const dayIndexOf = (name) => program.days.findIndex((day) => day.name === name);
  const goal = weeklyGoal(program);

  const slots = sessionsThisWeek(sessions)
    .filter((s) => s.objectiveId === program.objectiveId && dayIndexOf(s.dayName) !== -1)
    .sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt))
    .map((session) => ({ dayIndex: dayIndexOf(session.dayName), status: "done", session }));
  const done = slots.length;

  let dayIndex = recommendedDayIndex(program, sessions);
  const activeDay = active?.objectiveId === program.objectiveId ? dayIndexOf(active.dayName) : -1;
  if (activeDay !== -1) {
    slots.push({ dayIndex: activeDay, status: "current" });
    dayIndex = (activeDay + 1) % program.days.length;
  }
  while (slots.length < goal) {
    slots.push({ dayIndex, status: "todo" });
    dayIndex = (dayIndex + 1) % program.days.length;
  }
  return { slots, next: slots.findIndex((slot) => slot.status !== "done"), goal, done, week: weekNumber(program) };
}
