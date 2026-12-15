/** Add / edit assignment dialog with validation. */
import { openModal, toast } from "./ui.js";
import { store } from "../core/store.js";
import { esc } from "../core/utils.js";
import { todayKey, addDays, formatDate } from "../core/dates.js";
import { icon } from "./icons.js";

export function subjectsList() {
  return [...new Set(store.state.assignments.map((a) => a.subject).filter(Boolean))].sort();
}

export function openAssignmentForm(existing = null, { onSaved } = {}) {
  const a = existing || { title: "", subject: "", dueDate: addDays(todayKey(), 7), difficulty: "medium", estimatedHours: 3, notes: "" };
  const subjects = subjectsList();
  const { el, close } = openModal({
    title: existing ? "Edit assignment" : "New assignment",
    subtitle: existing ? "Update the details. Your study plan will flag it for a refresh." : "Add the details and StudyFlow will fit it into your plan.",
    body: `
      <form id="as-form" class="form-grid" novalidate>
        <div class="field full"><label for="as-title">Assignment title</label>
          <input id="as-title" name="title" class="input" maxlength="120" value="${esc(a.title)}" placeholder="e.g. Lab report: enzyme kinetics" autofocus required />
          <div class="error" data-err="title" hidden></div></div>
        <div class="field"><label for="as-subject">Subject</label>
          <input id="as-subject" name="subject" class="input" maxlength="60" list="as-subjects" value="${esc(a.subject)}" placeholder="e.g. Biology" required />
          <datalist id="as-subjects">${subjects.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist>
          <div class="error" data-err="subject" hidden></div></div>
        <div class="field"><label for="as-due">Due date</label>
          <input id="as-due" name="dueDate" type="date" class="input" value="${esc(a.dueDate)}" required />
          <div class="error" data-err="dueDate" hidden></div></div>
        <div class="field"><label for="as-diff">Difficulty</label>
          <select id="as-diff" name="difficulty" class="select">
            ${["easy", "medium", "hard"].map((d) => `<option value="${d}" ${a.difficulty === d ? "selected" : ""}>${d[0].toUpperCase() + d.slice(1)}</option>`).join("")}
          </select></div>
        <div class="field"><label for="as-hours">Estimated work hours</label>
          <input id="as-hours" name="estimatedHours" type="number" min="0.5" max="200" step="0.5" class="input" value="${esc(a.estimatedHours)}" required />
          <div class="error" data-err="estimatedHours" hidden></div></div>
        <div class="field full"><label for="as-notes">Notes <span class="muted" style="font-weight:500">(optional)</span></label>
          <textarea id="as-notes" name="notes" class="textarea" maxlength="1000" placeholder="Requirements, links, group members…">${esc(a.notes || "")}</textarea></div>
      </form>`,
    footer: `<button class="btn btn-secondary" type="button" data-close>Cancel</button>
      <button class="btn btn-primary" type="submit" form="as-form">${icon(existing ? "check" : "plus", 18)}${existing ? "Save changes" : "Add assignment"}</button>`,
  });
  const form = el.querySelector("#as-form");
  const showErr = (name, msg) => {
    const e = form.querySelector(`[data-err="${name}"]`);
    const input = form.elements[name];
    if (msg) { e.textContent = msg; e.hidden = false; input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", `err-${name}`); e.id = `err-${name}`; }
    else { e.hidden = true; input.removeAttribute("aria-invalid"); }
  };
  form.addEventListener("input", (e) => e.target.name && form.querySelector(`[data-err="${e.target.name}"]`) && showErr(e.target.name, ""));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    let bad = null;
    const check = (name, cond, msg) => { if (!cond) { showErr(name, msg); bad = bad || name; } };
    check("title", d.title.trim().length >= 2, "Give the assignment a title (at least 2 characters).");
    check("subject", d.subject.trim().length >= 1, "Add a subject so you can filter by it.");
    check("dueDate", /^\d{4}-\d{2}-\d{2}$/.test(d.dueDate), "Pick a due date.");
    const h = Number(d.estimatedHours);
    check("estimatedHours", h >= 0.5 && h <= 200, "Estimate between 0.5 and 200 hours.");
    if (bad) { form.elements[bad].focus(); return; }
    if (existing) {
      store.updateAssignment(existing.id, d);
      toast({ title: "Assignment updated", text: d.title.trim(), tone: "success" });
    } else {
      const created = store.addAssignment(d);
      toast({ title: "Assignment added", text: `${created.title} · due ${formatDate(created.dueDate)}`, tone: "success" });
    }
    close();
    onSaved?.();
  });
}
