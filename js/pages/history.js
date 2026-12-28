import { dbGetAll } from "../db.js";
import { renderEmpty, renderProgressTabs, plural } from "../components/ui.js";
import { formatMinutes, escapeHtml } from "../units.js";
import { familyTags } from "../data/families.js";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const validMonth = (param) => /^\d{4}-\d{2}$/.test(param || "") && Number(param.slice(5)) >= 1 && Number(param.slice(5)) <= 12;
function dateLabel(iso) { return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); }

export async function render(container, param) {
  const sessions = await dbGetAll("sessions");
  sessions.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  if (!sessions.length) { container.innerHTML = `${renderProgressTabs("history")}${renderEmpty({ title: "Aucune séance", text: "Ton historique apparaîtra ici après ta première séance.", href: "#/home", action: "Voir la séance du jour" })}`; return; }
  const today = new Date(); let cursor = validMonth(param) ? new Date(`${param}-01T12:00:00`) : new Date(today.getFullYear(), today.getMonth(), 1);
  const byDay = new Map(); sessions.forEach((session) => { const key = dayKey(new Date(session.startedAt)); (byDay.get(key) || byDay.set(key, []).get(key)).push(session); });
  const draw = () => {
    const year = cursor.getFullYear(), month = cursor.getMonth(), first = new Date(year, month, 1), lastDay = new Date(year, month + 1, 0).getDate(), offset = (first.getDay() + 6) % 7;
    const monthSessions = sessions.filter((session) => { const date = new Date(session.startedAt); return date.getFullYear() === year && date.getMonth() === month; });
    const cells = Array.from({ length: offset + lastDay }, (_, index) => { if (index < offset) return '<span class="day" aria-hidden="true"></span>'; const date = new Date(year, month, index - offset + 1), key = dayKey(date), items = byDay.get(key) || [], classes = `day${items.length ? " is-done" : ""}${key === dayKey(today) ? " is-today" : ""}`; return items.length ? `<a class="${classes}" href="#/history/${encodeURIComponent(items[0].id)}" aria-label="${items.length} séance${items.length > 1 ? "s" : ""} le ${date.getDate()}">${date.getDate()}</a>` : `<span class="${classes}">${date.getDate()}</span>`; }).join("");
    const label = first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); const next = new Date(year, month + 1, 1); const future = next > new Date(today.getFullYear(), today.getMonth(), 1);
    container.innerHTML = `${renderProgressTabs("history")}<section class="block"><div class="calendar-head"><button class="icon-btn is-prev" id="prev-month" aria-label="Mois précédent"><span class="icon icon-chevron"></span></button><h2>${escapeHtml(label)}</h2><button class="icon-btn" id="next-month" aria-label="Mois suivant" ${future ? "disabled" : ""}><span class="icon icon-chevron"></span></button></div><div class="calendar">${WEEKDAYS.map((day) => `<span class="weekday">${day}</span>`).join("")}${cells}</div></section><section class="block"><h2>Séances du mois</h2>${monthSessions.length ? `<ul class="list">${monthSessions.map((session) => `<li><a class="row" href="#/history/${encodeURIComponent(session.id)}"><span class="row-main"><span class="row-title">${escapeHtml(session.dayName || "Séance")}</span><span class="row-sub">${dateLabel(session.startedAt)}, ${formatMinutes(session.durationSeconds / 60)}, ${plural((session.exercises || []).length, "exercice")}</span>${familyTags(session.exercises)}</span><span class="icon icon-chevron"></span></a></li>`).join("")}</ul>` : '<p class="muted">Aucune séance ce mois-ci.</p>'}</section>`;
    container.querySelector("#prev-month").addEventListener("click", () => { cursor = new Date(year, month - 1, 1); draw(); });
    const nextButton = container.querySelector("#next-month"); if (!nextButton.disabled) nextButton.addEventListener("click", () => { cursor = next; draw(); });
  }; draw();
}
