import { icon } from "../components/icons.js";
import { owlMarkup, mountOwls } from "../components/owl.js";
import { emptyState, activateEmptyOwls, toast } from "../components/ui.js";
import { esc, sum, round1, plural } from "../core/utils.js";
import { todayKey, diffDays, formatHours, formatLong, formatDate } from "../core/dates.js";
import { recommendations } from "../core/recommend.js";
import { computeAlerts } from "../core/workload.js";
import { ring } from "../components/charts.js";
import { subjectTag, dueBadge, diffMarkup, sessionRow } from "./shared.js";
import { alertList, bindAlertActions } from "./alerts.js";
import { openAssignmentForm } from "../components/assignmentForm.js";

export default {
  title: "Today",
  render(root, { store, navigate }) {
    const s = store.state;
    const today = todayKey();
    const byId = Object.fromEntries(s.assignments.map((a) => [a.id, a]));
    const sessions = s.plan?.sessions || [];
    const todays = sessions.filter((x) => x.date === today && byId[x.assignmentId]);
    const carried = sessions.filter((x) => x.date < today && !x.completed && byId[x.assignmentId] && !byId[x.assignmentId].completed);
    const actsToday = s.activity.filter((a) => a.date === today);
    const studied = round1(sum(actsToday.filter((a) => a.type !== "assignment"), (a) => a.hours));
    const plannedToday = round1(sum(todays, (x) => x.hours));
    const limit = s.prefs.dailyHours;
    const remaining = Math.max(0, round1(limit - studied));
    const recs = recommendations(s, { limit: 5, today });
    const upcoming = s.assignments.filter((a) => !a.completed && diffDays(today, a.dueDate) >= 0 && diffDays(today, a.dueDate) <= 7).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
    const alerts = computeAlerts(s, today);
    const doneToday = [
      ...sessions.filter((x) => x.completed && x.completedAt && todayKey(new Date(x.completedAt)) === today).map((x) => ({ t: "Study session", title: byId[x.assignmentId]?.title || "Session", h: x.hours, at: x.completedAt })),
      ...s.focus.filter((f) => f.date === today).map((f) => ({ t: "Focus session", title: byId[f.assignmentId]?.title || "Free focus", h: f.minutes / 60, at: f.completedAt })),
      ...s.assignments.filter((a) => a.completed && a.completedAt && todayKey(new Date(a.completedAt)) === today).map((a) => ({ t: "Assignment completed", title: a.title, h: 0, at: a.completedAt })),
    ].sort((a, b) => (a.at < b.at ? 1 : -1));
    const studyDay = s.prefs.studyDays.includes(new Date().getDay());
    const top = recs[0];

    if (!s.assignments.length) {
      root.innerHTML = `<section class="card">${emptyState({ title: "Your study journey starts here!", text: "Once you add assignments, Today shows exactly what to work on next.", actions: `<button class="btn btn-primary" type="button" data-add>${icon("plus", 18)} Add assignment</button><a class="btn btn-secondary" href="#/app/settings">${icon("database", 18)} Load demo data in Settings</a>` })}</section>`;
      activateEmptyOwls(root);
      root.querySelector("[data-add]").onclick = () => openAssignmentForm();
      return;
    }

    root.innerHTML = `
      <section class="today-hero card card-dark">
        <div class="th-copy">
          <p class="eyebrow">${esc(formatLong(today))}${studyDay ? "" : " · rest day"}</p>
          <h2>${top ? "Start here" : "You’re all caught up"}</h2>
          ${top ? `<div class="start-here">
              <div><strong>${esc(top.assignment.title)}</strong><span>${esc(top.assignment.subject)}${top.session ? ` · ${formatHours(top.session.hours)} session` : ""}</span><p>${esc(top.why)}</p></div>
              <div class="sh-actions"><a class="btn btn-primary" href="#/app/focus?a=${top.assignment.id}">${icon("timer", 18)} Start focus</a>
              ${top.session ? `<button class="btn btn-ghost on-dark" type="button" data-done-session="${top.session.id}">${icon("check", 18)} Mark done</button>` : `<a class="btn btn-ghost on-dark" href="#/app/planner">Plan it</a>`}</div></div>`
            : `<p class="th-sub">Nothing is waiting on you right now. Add new work or enjoy a breather.</p>`}
        </div>
        <div class="th-stats">
          ${ring(limit ? Math.min(1, studied / limit) : 0, { label: formatHours(studied), sub: `of ${formatHours(limit)} today`, size: 124 })}
          <ul>
            <li><strong>${formatHours(remaining)}</strong><span>available study time left</span></li>
            <li><strong>${formatHours(plannedToday)}</strong><span>planned for today</span></li>
            <li><strong>${doneToday.length}</strong><span>completed today</span></li>
          </ul>
        </div>
      </section>

      <div class="today-grid">
        <div class="col">
          <section class="card">
            <div class="card-head"><div><h2>Today’s planned sessions</h2><div class="sub">${todays.length ? `${todays.filter((x) => x.completed).length} of ${todays.length} done` : s.plan ? "Nothing scheduled for today" : "No study plan yet"}</div></div><a class="btn btn-sm btn-ghost" href="#/app/planner">Study plan ${icon("arrowRight", 15)}</a></div>
            ${carried.length ? `<p class="carried">${icon("alert", 15)} ${plural(carried.length, "session")} from earlier days still open</p><ul class="session-list">${carried.map((x) => sessionRow(x, byId[x.assignmentId], { why: "Carried over" })).join("")}</ul>` : ""}
            ${todays.length ? `<ul class="session-list">${todays.map((x) => sessionRow(x, byId[x.assignmentId], { showDate: false })).join("")}</ul>` : !carried.length ? `<div class="mini-empty">${owlMarkup({ size: 70, bubble: false })}<p>${s.plan ? "No sessions today. Use the time to get ahead, or rest!" : "Generate a plan to get daily sessions."}</p>${s.plan ? "" : `<a class="btn btn-sm btn-primary" href="#/app/planner">${icon("sparkle", 15)} Generate plan</a>`}</div>` : ""}
          </section>

          <section class="card">
            <div class="card-head"><div><h2>Recommended next</h2><div class="sub">In priority order</div></div></div>
            ${recs.length ? `<ol class="rec-list">${recs.map((r, i) => `<li class="rec"><span class="rec-n">${i + 1}</span><div class="rec-main"><div class="rec-title">${esc(r.assignment.title)}</div><div class="rec-meta">${subjectTag(r.assignment.subject)}${r.session ? `<span>${formatHours(r.session.hours)} · ${esc(formatDate(r.session.date))}</span>` : ""}${diffMarkup(r.assignment.difficulty)}</div><div class="rec-why">${esc(r.why)}</div></div><a class="btn btn-sm btn-secondary" href="#/app/focus?a=${r.assignment.id}">${icon("timer", 15)} Focus</a></li>`).join("")}</ol>` : `<p class="muted">Nothing to recommend. You’re ahead of the game!</p>`}
          </section>

          <section class="card">
            <div class="card-head"><div><h2>Completed today</h2></div></div>
            ${doneToday.length ? `<ul class="done-list">${doneToday.map((d) => `<li>${icon("checkCircle", 18)}<div><strong>${esc(d.title)}</strong><span>${esc(d.t)}${d.h ? ` · ${formatHours(d.h)}` : ""} · ${esc(new Date(d.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))}</span></div></li>`).join("")}</ul>` : `<p class="muted">Nothing yet. Your first completed session will show up here and count toward your streak.</p>`}
          </section>
        </div>
        <div class="col">
          <section class="card">
            <div class="card-head"><div><h2>Upcoming deadlines</h2><div class="sub">Next 7 days</div></div></div>
            ${upcoming.length ? `<ul class="deadline-list">${upcoming.map((a) => `<li><div class="dl-main"><div class="dl-title">${esc(a.title)}</div><div class="dl-meta">${subjectTag(a.subject)} ${dueBadge(a, today)}</div></div></li>`).join("")}</ul>` : `<p class="muted">No deadlines this week.</p>`}
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Alerts</h2><div class="sub">Deadlines and workload</div></div>${alerts.length ? `<span class="badge badge-pink">${alerts.length}</span>` : ""}</div>
            ${alerts.length ? alertList(alerts) : `<p class="muted">All clear. Your workload looks balanced.</p>`}
          </section>
        </div>
      </div>`;

    mountOwls(root);
    bindAlertActions(root, alerts, navigate);
    root.querySelectorAll("[data-done-session]").forEach((b) => (b.onclick = () => { store.setSessionComplete(b.dataset.doneSession, true); toast({ title: "Session complete", tone: "success" }); }));
    root.querySelectorAll("[data-toggle-session]").forEach((b) => (b.onclick = () => {
      const x = sessions.find((y) => y.id === b.dataset.toggleSession);
      store.setSessionComplete(x.id, !x.completed);
      if (!x.completed) toast({ title: "Session complete", text: byId[x.assignmentId]?.title, tone: "success" });
    }));
  },
};
