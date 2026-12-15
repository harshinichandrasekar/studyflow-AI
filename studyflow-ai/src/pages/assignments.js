import { icon } from "../components/icons.js";
import { emptyState, activateEmptyOwls, confirmDialog, toast } from "../components/ui.js";
import { openAssignmentForm, subjectsList } from "../components/assignmentForm.js";
import { esc, plural } from "../core/utils.js";
import { todayKey, formatHours, formatDate } from "../core/dates.js";
import { assignmentProgress, remainingHours } from "../core/workload.js";
import { dueBadge, subjectTag, diffMarkup } from "./shared.js";

const ui = { q: "", subject: "all", status: "all", sort: "due", view: "cards" };
const DW = { easy: 1, medium: 2, hard: 3 };

function filtered(state) {
  const q = ui.q.trim().toLowerCase();
  let list = state.assignments.filter((a) =>
    (ui.subject === "all" || a.subject === ui.subject) &&
    (ui.status === "all" || (ui.status === "open" ? !a.completed : a.completed)) &&
    (!q || `${a.title} ${a.subject} ${a.notes || ""}`.toLowerCase().includes(q)));
  const byDue = (x, y) => (x.dueDate < y.dueDate ? -1 : x.dueDate > y.dueDate ? 1 : 0);
  const sorters = {
    due: byDue,
    difficulty: (x, y) => DW[y.difficulty] - DW[x.difficulty] || byDue(x, y),
    status: (x, y) => Number(x.completed) - Number(y.completed) || byDue(x, y),
    title: (x, y) => x.title.localeCompare(y.title),
  };
  return list.sort(sorters[ui.sort] || byDue);
}

function card(a, sessions, today) {
  const p = Math.round(assignmentProgress(a, sessions) * 100);
  const left = remainingHours(a, sessions);
  return `<article class="as-card ${a.completed ? "is-done" : ""}" data-id="${a.id}">
    <div class="as-top">
      <button class="check-btn lg" type="button" data-complete="${a.id}" aria-pressed="${a.completed}" aria-label="${a.completed ? "Mark as not complete" : "Mark as complete"}: ${esc(a.title)}">${icon(a.completed ? "checkCircle" : "circle", 26)}</button>
      <div class="as-head"><h3>${esc(a.title)}</h3><div class="as-meta">${subjectTag(a.subject)}${dueBadge(a, today)}</div></div>
    </div>
    <dl class="as-facts">
      <div><dt>Due</dt><dd>${esc(formatDate(a.dueDate, { month: "short", day: "numeric" }))}</dd></div>
      <div><dt>Difficulty</dt><dd>${diffMarkup(a.difficulty)}</dd></div>
      <div><dt>Estimate</dt><dd>${formatHours(a.estimatedHours)}</dd></div>
      <div><dt>Left</dt><dd>${a.completed ? "0h" : formatHours(left)}</dd></div>
    </dl>
    ${a.notes ? `<p class="as-notes">${esc(a.notes)}</p>` : ""}
    <div class="as-progress"><div class="progress ${a.completed ? "pink" : ""}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress for ${esc(a.title)}"><span style="width:${p}%"></span></div><span>${p}%</span></div>
    <div class="as-actions">
      <button class="btn btn-sm btn-ghost" type="button" data-edit="${a.id}">${icon("edit", 15)} Edit</button>
      <button class="btn btn-sm btn-ghost danger" type="button" data-delete="${a.id}">${icon("trash", 15)} Delete</button>
      ${!a.completed ? `<a class="btn btn-sm btn-secondary" href="#/app/focus?a=${a.id}">${icon("timer", 15)} Focus</a>` : ""}
    </div>
  </article>`;
}

function row(a, sessions, today) {
  const p = Math.round(assignmentProgress(a, sessions) * 100);
  return `<tr class="${a.completed ? "is-done" : ""}" data-id="${a.id}">
    <td><button class="check-btn" type="button" data-complete="${a.id}" aria-pressed="${a.completed}" aria-label="${a.completed ? "Mark as not complete" : "Mark as complete"}: ${esc(a.title)}">${icon(a.completed ? "checkCircle" : "circle", 22)}</button></td>
    <td class="t-title"><strong>${esc(a.title)}</strong>${a.notes ? `<span class="muted">${esc(a.notes.slice(0, 70))}${a.notes.length > 70 ? "…" : ""}</span>` : ""}</td>
    <td>${subjectTag(a.subject)}</td>
    <td>${dueBadge(a, today)}</td>
    <td>${diffMarkup(a.difficulty)}</td>
    <td>${formatHours(a.estimatedHours)}</td>
    <td><div class="as-progress"><div class="progress ${a.completed ? "pink" : ""}"><span style="width:${p}%"></span></div><span>${p}%</span></div></td>
    <td class="t-actions"><button class="btn btn-sm btn-ghost btn-icon" type="button" data-edit="${a.id}" aria-label="Edit ${esc(a.title)}">${icon("edit", 16)}</button>
      <button class="btn btn-sm btn-ghost btn-icon danger" type="button" data-delete="${a.id}" aria-label="Delete ${esc(a.title)}">${icon("trash", 16)}</button></td>
  </tr>`;
}

export default {
  title: "Assignments",
  render(root, { store, navigate }) {
    const s = store.state;
    if (!s.assignments.length) {
      root.innerHTML = `<section class="card">${emptyState({
        title: "No assignments yet",
        text: "Your study journey starts here! Add an assignment with its due date, difficulty and estimated hours, or load sample data to explore.",
        actions: `<button class="btn btn-primary" type="button" data-add>${icon("plus", 18)} Add assignment</button><button class="btn btn-secondary" type="button" data-demo>${icon("database", 18)} Load demo data</button>`,
      })}</section>`;
      activateEmptyOwls(root);
      root.querySelector("[data-add]").onclick = () => openAssignmentForm();
      root.querySelector("[data-demo]").onclick = () => { const n = store.loadDemoData(); toast({ title: "Demo data loaded", text: `${plural(n, "sample assignment")} added.`, tone: "success" }); };
      return;
    }
    const subjects = subjectsList();
    if (ui.subject !== "all" && !subjects.includes(ui.subject)) ui.subject = "all";
    const done = s.assignments.filter((a) => a.completed).length;
    root.innerHTML = `
      <section class="page-intro">
        <div><h2>Your assignments</h2><p class="muted">${plural(s.assignments.length, "assignment")} · ${done} completed · ${s.assignments.length - done} open</p></div>
        <button class="btn btn-primary" type="button" data-add>${icon("plus", 18)} Add assignment</button>
      </section>
      <section class="toolbar card" aria-label="Search, filter and sort">
        <div class="input-icon grow">${icon("search", 18)}<label class="sr-only" for="as-search">Search assignments</label><input id="as-search" class="input" type="search" placeholder="Search by title, subject or notes" value="${esc(ui.q)}" /></div>
        <div class="tb-field"><label for="as-subject-filter">Subject</label><select id="as-subject-filter" class="select"><option value="all">All subjects</option>${subjects.map((x) => `<option ${ui.subject === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
        <div class="tb-field"><label for="as-status">Status</label><select id="as-status" class="select">${[["all", "All"], ["open", "Open"], ["done", "Completed"]].map(([v, l]) => `<option value="${v}" ${ui.status === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="tb-field"><label for="as-sort">Sort by</label><select id="as-sort" class="select">${[["due", "Due date"], ["difficulty", "Difficulty"], ["status", "Completion status"], ["title", "Title"]].map(([v, l]) => `<option value="${v}" ${ui.sort === v ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="segmented" role="group" aria-label="View">
          <button type="button" data-view="cards" aria-pressed="${ui.view === "cards"}" aria-label="Card view">${icon("grid", 17)}</button>
          <button type="button" data-view="list" aria-pressed="${ui.view === "list"}" aria-label="List view">${icon("list", 17)}</button>
        </div>
      </section>
      <div id="as-results" aria-live="polite"></div>`;

    const results = root.querySelector("#as-results");
    const draw = () => {
      const list = filtered(store.state);
      const sessions = store.state.plan?.sessions || [];
      const today = todayKey();
      if (!list.length) {
        results.innerHTML = `<div class="card">${emptyState({ title: "No matches", text: "Nothing matches your search or filters. Try clearing them.", actions: `<button class="btn btn-secondary" type="button" data-clear>Clear filters</button>`, owlState: "curious", size: 110 })}</div>`;
        activateEmptyOwls(results);
        results.querySelector("[data-clear]").onclick = () => { Object.assign(ui, { q: "", subject: "all", status: "all" }); this.render(root, { store, navigate }); };
        return;
      }
      results.innerHTML = `<p class="sr-only">${plural(list.length, "assignment")} shown</p>` + (ui.view === "cards"
        ? `<div class="as-grid">${list.map((a) => card(a, sessions, today)).join("")}</div>`
        : `<div class="card table-card"><table class="as-table"><thead><tr><th><span class="sr-only">Complete</span></th><th>Assignment</th><th>Subject</th><th>Due</th><th>Difficulty</th><th>Hours</th><th>Progress</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${list.map((a) => row(a, sessions, today)).join("")}</tbody></table></div>`);
    };
    draw();

    root.querySelector("[data-add]").onclick = () => openAssignmentForm();
    root.querySelector("#as-search").addEventListener("input", (e) => { ui.q = e.target.value; draw(); });
    root.querySelector("#as-subject-filter").onchange = (e) => { ui.subject = e.target.value; draw(); };
    root.querySelector("#as-status").onchange = (e) => { ui.status = e.target.value; draw(); };
    root.querySelector("#as-sort").onchange = (e) => { ui.sort = e.target.value; draw(); };
    root.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => { ui.view = b.dataset.view; root.querySelectorAll("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(); }));

    results.addEventListener("click", async (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      const find = (id) => store.state.assignments.find((a) => a.id === id);
      if (t.dataset.complete) {
        const a = find(t.dataset.complete);
        store.setAssignmentComplete(a.id, !a.completed);
        if (!a.completed) toast({ title: "Assignment completed!", text: a.title, tone: "success" });
      } else if (t.dataset.edit) {
        openAssignmentForm(find(t.dataset.edit));
      } else if (t.dataset.delete) {
        const a = find(t.dataset.delete);
        const ok = await confirmDialog({ title: "Delete assignment?", text: `“${a.title}” and its planned study sessions will be removed. Your past study activity stays in your streak. This can’t be undone.`, confirmLabel: "Delete", danger: true });
        if (ok) { store.deleteAssignment(a.id); toast({ title: "Assignment deleted", text: a.title, iconName: "trash" }); }
      }
    });
  },
};
