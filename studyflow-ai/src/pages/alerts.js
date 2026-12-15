import { icon } from "../components/icons.js";
import { esc } from "../core/utils.js";
import { openAssignmentForm } from "../components/assignmentForm.js";
import { store } from "../core/store.js";

const ICON = { critical: "alert", warning: "alert", info: "info" };
const TAG = { overdue: "Overdue", urgent: "Urgent", "start-early": "Start earlier", overlap: "Overlapping deadlines", overload: "Overloaded day", unplanned: "Not planned" };

export function alertList(alerts) {
  return `<ul class="alert-list" role="list">${alerts.map((a, i) => `
    <li class="alert" data-level="${a.level}">
      <span class="alert-icon">${icon(ICON[a.level], 16)}</span>
      <div class="alert-body"><div class="alert-tag">${esc(TAG[a.kind] || "")}</div><div class="alert-title">${esc(a.title)}</div><div class="alert-text">${esc(a.text)}</div>
      ${a.action ? `<div class="alert-action"><button class="btn btn-sm btn-secondary" type="button" data-alert="${i}">${esc(a.action.label)} ${icon("arrowRight", 14)}</button></div>` : ""}</div>
    </li>`).join("")}</ul>`;
}

export function bindAlertActions(root, alerts, navigate) {
  root.querySelectorAll("[data-alert]").forEach((b) => (b.onclick = () => {
    const a = alerts[Number(b.dataset.alert)];
    if (!a?.action) return;
    if (a.action.edit) { const as = store.state.assignments.find((x) => x.id === a.action.edit); if (as) return openAssignmentForm(as); }
    let route = a.action.route;
    if (a.action.assignmentId) route += `?a=${a.action.assignmentId}`;
    if (a.action.date) route += `?d=${a.action.date}`;
    navigate(route);
  }));
}
