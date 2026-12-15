/** Small render helpers shared by app pages. */
import { esc } from "../core/utils.js";
import { relativeDue, diffDays, todayKey, formatHours, formatDate } from "../core/dates.js";
import { icon } from "../components/icons.js";

export const diffMarkup = (level) =>
  `<span class="diff" data-level="${esc(level)}"><i aria-hidden="true"><b></b><b></b><b></b></i>${esc(level[0].toUpperCase() + level.slice(1))}</span>`;

export function dueBadge(a, today = todayKey()) {
  if (a.completed) return `<span class="badge">${icon("check", 13)} Done</span>`;
  const d = diffDays(today, a.dueDate);
  const cls = d < 0 ? "badge-solid-pink" : d <= 2 ? "badge-pink" : "";
  return `<span class="badge ${cls}" title="${esc(formatDate(a.dueDate, { weekday: "long", month: "long", day: "numeric" }))}">${icon("clock", 13)} ${esc(relativeDue(a.dueDate, today))}</span>`;
}

export const subjectTag = (s) => `<span class="subject">${esc(s)}</span>`;

export function sessionRow(s, a, { showDate = true, actions = true, why = "" } = {}) {
  return `<li class="session-row ${s.completed ? "done" : ""}" data-session="${s.id}">
    <button class="check-btn" type="button" data-toggle-session="${s.id}" aria-pressed="${s.completed}" aria-label="${s.completed ? "Mark session not done" : "Mark session complete"}: ${esc(a?.title || "")}">${icon(s.completed ? "checkCircle" : "circle", 22)}</button>
    <div class="sr-main">
      <div class="sr-title">${esc(a?.title || "Removed assignment")}</div>
      <div class="sr-meta">${a ? subjectTag(a.subject) : ""}<span>${formatHours(s.hours)}</span>${showDate ? `<span>${esc(formatDate(s.date))}</span>` : ""}<span>Part ${s.part} of ${s.parts}</span>${s.moved ? `<span class="badge badge-outline">Moved</span>` : ""}</div>
      ${why ? `<div class="sr-why">${esc(why)}</div>` : ""}
    </div>
    ${actions && !s.completed ? `<a class="btn btn-sm btn-secondary" href="#/app/focus?a=${esc(s.assignmentId)}">${icon("timer", 15)} Focus</a>` : ""}
  </li>`;
}
