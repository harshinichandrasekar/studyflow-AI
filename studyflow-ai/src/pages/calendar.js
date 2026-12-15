import { icon } from "../components/icons.js";
import { toast } from "../components/ui.js";
import { esc, plural } from "../core/utils.js";
import { todayKey, addDays, addMonths, startOfMonth, startOfWeek, fromKey, formatMonth, formatLong, formatDate, formatHours, weekday, DAY_SHORT, rangeKeys } from "../core/dates.js";
import { dayLoads } from "../planner/index.js";
import { subjectTag, dueBadge, sessionRow } from "./shared.js";

const ui = { view: "month", cursor: null, selected: null };

export default {
  title: "Calendar",
  render(root, { store, navigate, params }) {
    const s = store.state;
    const today = todayKey();
    const jump = params?.get("d");
    if (jump && /^\d{4}-\d{2}-\d{2}$/.test(jump) && ui.jumped !== jump) { ui.selected = jump; ui.cursor = jump; ui.jumped = jump; }
    ui.cursor = ui.cursor || today;
    ui.selected = ui.selected || today;

    const sessions = s.plan?.sessions || [];
    const byId = Object.fromEntries(s.assignments.map((a) => [a.id, a]));
    const loads = dayLoads(sessions);
    const limit = s.prefs.dailyHours;
    const isOver = (k) => (loads[k] || 0) > limit + 1e-9;
    const dueOn = (k) => s.assignments.filter((a) => a.dueDate === k);
    const sesOn = (k) => sessions.filter((x) => x.date === k && byId[x.assignmentId]);

    let days, label;
    if (ui.view === "month") {
      const first = startOfMonth(ui.cursor);
      const start = startOfWeek(first);
      days = rangeKeys(start, addDays(start, 41));
      label = formatMonth(first);
    } else {
      const start = startOfWeek(ui.cursor);
      days = rangeKeys(start, addDays(start, 6));
      label = `${formatDate(days[0], { month: "short", day: "numeric" })} – ${formatDate(days[6], { month: "short", day: "numeric", year: "numeric" })}`;
    }
    const month = fromKey(ui.cursor).getMonth();
    const overCount = days.filter(isOver).length;

    root.innerHTML = `
      <section class="cal-toolbar card">
        <div class="cal-nav">
          <button class="btn btn-secondary btn-icon btn-sm" type="button" data-step="-1" aria-label="Previous ${ui.view}">${icon("chevronLeft", 18)}</button>
          <button class="btn btn-secondary btn-sm" type="button" data-today>Today</button>
          <button class="btn btn-secondary btn-icon btn-sm" type="button" data-step="1" aria-label="Next ${ui.view}">${icon("chevronRight", 18)}</button>
          <h2 class="cal-label" aria-live="polite">${esc(label)}</h2>
        </div>
        <div class="cal-legend" aria-label="Legend">
          <span><i class="lg-deadline"></i>Deadline</span><span><i class="lg-session"></i>Study session</span><span><i class="lg-over"></i>Overloaded day</span>
        </div>
        <div class="segmented" role="group" aria-label="Calendar view">
          <button type="button" data-view="month" aria-pressed="${ui.view === "month"}">Month</button>
          <button type="button" data-view="week" aria-pressed="${ui.view === "week"}">Week</button>
        </div>
      </section>
      ${!s.plan && s.assignments.length ? `<p class="cal-hint">${icon("info", 16)} Only deadlines are shown. <a href="#/app/planner" class="link-btn">Generate a study plan</a> to see study sessions here.</p>` : ""}
      ${overCount ? `<p class="cal-hint warn">${icon("alert", 16)} ${plural(overCount, "day")} in this view ${overCount === 1 ? "is" : "are"} over your ${formatHours(limit)} daily limit.</p>` : ""}
      <div class="cal-layout">
        <section class="card cal-card">
          ${ui.view === "month" ? monthGrid() : weekGrid()}
        </section>
        <aside class="card day-panel" aria-live="polite">${dayPanel(ui.selected)}</aside>
      </div>`;

    function monthGrid() {
      return `<div class="month" role="grid" aria-label="${esc(label)}">
        <div class="month-head" role="row">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<div role="columnheader"><abbr title="${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d]}">${DAY_SHORT[d]}</abbr></div>`).join("")}</div>
        <div class="month-body">${days.map((k) => {
          const due = dueOn(k), ses = sesOn(k), h = loads[k] || 0;
          const out = fromKey(k).getMonth() !== month;
          const desc = [due.length ? plural(due.length, "deadline") : "", ses.length ? `${plural(ses.length, "session")}, ${formatHours(h)}` : "", isOver(k) ? "overloaded" : ""].filter(Boolean).join(", ");
          return `<button type="button" role="gridcell" class="mday ${out ? "out" : ""} ${k === today ? "today" : ""} ${k === ui.selected ? "sel" : ""} ${isOver(k) ? "over" : ""}" data-day="${k}" aria-label="${esc(formatLong(k))}${desc ? ": " + esc(desc) : ""}" aria-selected="${k === ui.selected}">
            <span class="mnum">${fromKey(k).getDate()}</span>
            ${due.slice(0, 2).map((a) => `<span class="ev ev-deadline ${a.completed ? "done" : ""}">${esc(a.title)}</span>`).join("")}${due.length > 2 ? `<span class="ev-more">+${due.length - 2} due</span>` : ""}
            ${ses.length ? `<span class="ev ev-session">${icon("book", 11)} ${plural(ses.length, "session")} · ${formatHours(h)}</span>` : ""}
            <span class="dots-mobile" aria-hidden="true">${due.length ? `<i class="d-pink"></i>` : ""}${ses.length ? `<i class="d-dark"></i>` : ""}</span>
          </button>`; }).join("")}</div></div>`;
    }

    function weekGrid() {
      return `<div class="week">${days.map((k) => {
        const due = dueOn(k), ses = sesOn(k), h = loads[k] || 0;
        return `<div class="wday ${k === today ? "today" : ""} ${k === ui.selected ? "sel" : ""} ${isOver(k) ? "over" : ""}">
          <button type="button" class="wday-head" data-day="${k}" aria-pressed="${k === ui.selected}"><span>${DAY_SHORT[weekday(k)]}</span><strong>${fromKey(k).getDate()}</strong></button>
          <div class="wload" title="${formatHours(h)} of ${formatHours(limit)}"><span style="width:${Math.min(100, (h / limit) * 100)}%"></span></div>
          <div class="wload-label ${isOver(k) ? "over-text" : ""}">${formatHours(h)} / ${formatHours(limit)}${isOver(k) ? " · over" : ""}</div>
          ${due.map((a) => `<div class="wev wev-deadline ${a.completed ? "done" : ""}"><span class="lbl">${icon("alert", 12)} Due</span><strong>${esc(a.title)}</strong>${subjectTag(a.subject)}</div>`).join("")}
          ${ses.map((x) => `<button type="button" class="wev wev-session ${x.completed ? "done" : ""}" data-toggle="${x.id}" aria-pressed="${x.completed}" title="${x.completed ? "Mark not done" : "Mark complete"}"><span class="lbl">${icon(x.completed ? "checkCircle" : "circle", 13)} ${formatHours(x.hours)}</span><strong>${esc(byId[x.assignmentId].title)}</strong><span class="muted small">Part ${x.part}/${x.parts}</span></button>`).join("")}
          ${!due.length && !ses.length ? `<p class="wempty">Free</p>` : ""}
        </div>`; }).join("")}</div>`;
    }

    function dayPanel(k) {
      const due = dueOn(k), ses = sesOn(k), h = loads[k] || 0;
      return `<header><p class="eyebrow">${k === today ? "Today" : DAY_SHORT[weekday(k)]}</p><h3>${esc(formatLong(k))}</h3>
        <p class="muted small">${formatHours(h)} planned of ${formatHours(limit)}${s.prefs.studyDays.includes(weekday(k)) ? "" : " · not a preferred study day"}</p>
        ${isOver(k) ? `<p class="over-note">${icon("alert", 15)} Over your daily limit by ${formatHours(h - limit)}. Move a session from the Study Plan.</p>` : ""}</header>
        <h4>Deadlines</h4>
        ${due.length ? `<ul class="dp-list">${due.map((a) => `<li><strong>${esc(a.title)}</strong><div>${subjectTag(a.subject)} ${dueBadge(a, today)}</div></li>`).join("")}</ul>` : `<p class="muted small">No deadlines.</p>`}
        <h4>Study sessions</h4>
        ${ses.length ? `<ul class="session-list">${ses.map((x) => sessionRow(x, byId[x.assignmentId], { showDate: false })).join("")}</ul>` : `<p class="muted small">No sessions planned.</p>`}
        ${ses.some((x) => !x.completed) ? `<a class="btn btn-sm btn-secondary" href="#/app/planner">${icon("move", 15)} Move sessions in Study Plan</a>` : ""}`;
    }

    const rerender = () => this.render(root, { store, navigate, params: null });
    root.querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => {
      const n = Number(b.dataset.step);
      ui.cursor = ui.view === "month" ? addMonths(ui.cursor, n) : addDays(ui.cursor, 7 * n);
      rerender();
    }));
    root.querySelector("[data-today]").onclick = () => { ui.cursor = today; ui.selected = today; rerender(); };
    root.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => { ui.view = b.dataset.view; ui.cursor = ui.selected; rerender(); }));
    root.querySelectorAll("[data-day]").forEach((b) => (b.onclick = () => {
      ui.selected = b.dataset.day;
      if (ui.view === "month" && fromKey(ui.selected).getMonth() !== month) ui.cursor = ui.selected;
      rerender();
      root.querySelector(`[data-day="${ui.selected}"]`)?.focus();
    }));
    // Arrow-key navigation in month grid
    root.querySelector(".month-body")?.addEventListener("keydown", (e) => {
      const map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (!(e.key in map)) return;
      e.preventDefault();
      ui.selected = addDays(ui.selected, map[e.key]);
      if (fromKey(ui.selected).getMonth() !== month) ui.cursor = ui.selected;
      rerender();
      root.querySelector(`[data-day="${ui.selected}"]`)?.focus();
    });
    root.onclick = (e) => {
      const t = e.target.closest("[data-toggle], [data-toggle-session]");
      if (!t) return;
      const id = t.dataset.toggle || t.dataset.toggleSession;
      const x = sessions.find((y) => y.id === id);
      if (!x) return;
      store.setSessionComplete(id, !x.completed);
      if (!x.completed) toast({ title: "Session complete", text: byId[x.assignmentId]?.title, tone: "success" });
    };
    return () => { root.onclick = null; };
  },
};
